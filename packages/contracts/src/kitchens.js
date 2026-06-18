const { z } = require('zod');
const { isoDateTimeSchema, moneySchema, uuidSchema } = require('./primitives');

const consumerPreferencesSchema = z.strictObject({
  preferredCuisineTags: z.array(z.string().trim().min(1)).default([]),
  dietaryTags: z.array(z.string().trim().min(1)).default([]),
});

const consumerPreferencesUpdateSchema = consumerPreferencesSchema;
const coordinateQuerySchema = z.coerce.number().finite();
const nearbyKitchensQuerySchema = z.strictObject({
  latitude: coordinateQuerySchema,
  longitude: coordinateQuerySchema,
  radiusKm: z.coerce.number().finite().positive().default(10),
  search: z.string().trim().min(1).max(120).optional(),
});

const kitchenSummarySchema = z.strictObject({
  id: uuidSchema,
  kitchenId: uuidSchema.optional(),
  name: z.string().min(1),
  kitchenName: z.string().min(1).optional(),
  slug: z.string().min(1),
  description: z.string().nullable().optional(),
  addressLine1: z.string().nullable().optional(),
  deliveryRadiusKm: z.number().finite().nonnegative(),
  minimumOrderAmount: moneySchema,
  baseDeliveryFee: moneySchema.optional(),
  isActive: z.boolean(),
  isAcceptingOrders: z.boolean(),
  chefPhoneNumber: z.string().nullable().optional(),
});
const kitchenListItemSchema = kitchenSummarySchema.extend({
  distanceKm: z.number().finite().nonnegative().optional(),
});
const kitchenListResponseSchema = z.strictObject({
  kitchens: z.array(kitchenListItemSchema),
});
const kitchenDetailSchema = kitchenListItemSchema.extend({
  chef: z.strictObject({
    displayName: z.string().min(1),
    bio: z.string().nullable().optional(),
    phoneNumber: z.string().nullable().optional(),
  }),
  latitude: z.number().finite(),
  longitude: z.number().finite(),
});
const consumerHomeResponseSchema = z.strictObject({
  consumerUserId: uuidSchema,
  preferences: consumerPreferencesSchema,
  nearbyKitchens: z.array(kitchenListItemSchema),
});
const chefProfileSchema = z.strictObject({
  userId: uuidSchema,
  displayName: z.string().min(1),
  email: z.string().email().optional(),
  phoneNumber: z.string().nullable().optional(),
  bio: z.string().nullable().optional(),
  specialtyTags: z.array(z.string().trim().min(1)).default([]),
  isAcceptingOrders: z.boolean(),
});
const chefProfileUpdateRequestSchema = z
  .strictObject({
    displayName: z.string().trim().min(1).max(120).optional(),
    phoneNumber: z.string().trim().min(8).max(32).optional(),
    bio: z.string().trim().min(1).max(500).optional(),
    specialtyTags: z.array(z.string().trim().min(1)).optional(),
    isAcceptingOrders: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one chef profile field is required.',
  });
const kitchenSetupRequestSchema = z.strictObject({
  name: z.string().trim().min(1).max(160),
  slug: z.string().trim().min(1).max(160),
  description: z.string().trim().min(1).max(500).optional(),
  addressLine1: z.string().trim().min(1).max(160).optional(),
  latitude: coordinateQuerySchema,
  longitude: coordinateQuerySchema,
  deliveryRadiusKm: z.number().finite().positive(),
  minimumOrderAmount: moneySchema.optional(),
  baseDeliveryFeeAmount: moneySchema.optional(),
}).refine((value) => value.minimumOrderAmount !== undefined || value.baseDeliveryFeeAmount !== undefined, {
  message: 'At least one kitchen pricing field is required.',
});
const chefCapacityDishLimitSchema = z.strictObject({
  menuItemId: uuidSchema,
  name: z.string().trim().min(1).max(120),
  imageUrl: z.string().trim().min(1).nullable().optional(),
  limit: z.number().int().nonnegative(),
  placedCount: z.number().int().nonnegative(),
  isPaused: z.boolean(),
});
const chefCapacityDaySchema = z.strictObject({
  id: uuidSchema,
  capacityDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  maxOrders: z.number().int().nonnegative(),
  reservedOrders: z.number().int().nonnegative(),
  isClosed: z.boolean(),
  orderCutoffTime: z.string().regex(/^\d{2}:\d{2}$/),
  perDishLimits: z.array(chefCapacityDishLimitSchema).default([]),
});
const chefCapacityUpdateRequestSchema = z.strictObject({
  maxOrders: z.number().int().nonnegative().optional(),
  isClosed: z.boolean(),
  orderCutoffTime: z.string().regex(/^\d{2}:\d{2}$/),
  applyTo: z.enum(['selected_day_only', 'selected_and_upcoming_days']).default('selected_day_only'),
  perDishLimits: z
    .array(
      z.strictObject({
        menuItemId: uuidSchema,
        limit: z.number().int().nonnegative(),
      })
    )
    .default([]),
});
const chefCapacityListResponseSchema = z.strictObject({
  kitchenId: uuidSchema,
  days: z.array(chefCapacityDaySchema),
});

const favoriteCreatePayloadSchema = z.strictObject({
  kitchenId: uuidSchema,
});

const favoritePayloadSchema = z.strictObject({
  id: uuidSchema,
  kitchenId: uuidSchema,
  kitchenName: z.string().min(1),
  chefDisplayName: z.string().min(1),
  isFavorite: z.literal(true),
  createdAt: isoDateTimeSchema,
});

const favoritesListResponseSchema = z.strictObject({
  favorites: z.array(favoritePayloadSchema),
});

const dashboardSummarySchema = z.strictObject({
  kitchenId: uuidSchema,
  kitchenName: z.string().min(1),
  pendingOrdersCount: z.number().int().nonnegative(),
  confirmedOrdersCount: z.number().int().nonnegative(),
  preparingOrdersCount: z.number().int().nonnegative(),
  outForDeliveryOrdersCount: z.number().int().nonnegative(),
  deliveredOrdersCount: z.number().int().nonnegative(),
  cancelledOrdersCount: z.number().int().nonnegative(),
  reviewCount: z.number().int().nonnegative(),
  averageRating: z.number().min(0).max(5),
  todayRevenueAmount: moneySchema,
  weekRevenueAmount: moneySchema,
  pendingCodAmount: moneySchema,
  currency: z.string().length(3),
  generatedAt: isoDateTimeSchema,
});

module.exports = {
  consumerPreferencesSchema,
  consumerPreferencesUpdateSchema,
  nearbyKitchensQuerySchema,
  kitchenSummarySchema,
  kitchenListItemSchema,
  kitchenListResponseSchema,
  kitchenDetailSchema,
  consumerHomeResponseSchema,
  chefProfileSchema,
  chefProfileUpdateRequestSchema,
  kitchenSetupRequestSchema,
  chefCapacityDishLimitSchema,
  chefCapacityDaySchema,
  chefCapacityUpdateRequestSchema,
  chefCapacityListResponseSchema,
  favoriteCreatePayloadSchema,
  favoritePayloadSchema,
  favoritesListResponseSchema,
  dashboardSummarySchema,
};
