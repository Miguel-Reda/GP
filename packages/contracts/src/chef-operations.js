const { z } = require('zod');
const { isoDateSchema, moneySchema, uuidSchema } = require('./primitives');
const { orderStatusSchema } = require('./orders');

const imageSourceSchema = z.string().trim().min(1);

const earningsPeriodSchema = z.enum(['today', 'week', 'month']);

const chefOrderListItemSchema = z.strictObject({
  id: uuidSchema,
  consumerName: z.string().min(1),
  consumerPhoneNumber: z.string().min(1).nullable().optional(),
  status: orderStatusSchema,
  deliveryAddressLine1: z.string().min(1),
  deliveryDistanceKm: z.number().finite().nonnegative().nullable().optional(),
  itemsSummary: z.array(z.string().min(1)).default([]),
  items: z
    .array(
      z.strictObject({
        menuItemId: uuidSchema.nullable().optional(),
        name: z.string().min(1),
        quantity: z.number().int().nonnegative(),
        imageUrl: imageSourceSchema.nullable().optional(),
      })
    )
    .optional(),
  note: z.string().nullable().optional(),
  totalAmount: moneySchema,
  deliveryDate: isoDateSchema,
});

const chefOrdersListResponseSchema = z.strictObject({
  orders: z.array(chefOrderListItemSchema),
});

const deliveryBoardResponseSchema = z.strictObject({
  nextStopName: z.string().nullable().optional(),
  nextStopDistanceKm: z.number().finite().nonnegative().nullable().optional(),
  readyCount: z.number().int().nonnegative(),
  deliveredCount: z.number().int().nonnegative(),
  orders: z.array(chefOrderListItemSchema),
});

const earningsDishRowSchema = z.strictObject({
  menuItemId: uuidSchema,
  name: z.string().min(1),
  placedCount: z.number().int().nonnegative(),
  deliveredCount: z.number().int().nonnegative(),
  revenueAmount: moneySchema,
  imageUrl: imageSourceSchema.nullable().optional(),
});

const earningsSnapshotResponseSchema = z.strictObject({
  period: earningsPeriodSchema,
  netProfitAmount: moneySchema,
  grossSalesAmount: moneySchema,
  platformFeeAmount: moneySchema,
  deliverySupportAmount: moneySchema,
  ordersCount: z.number().int().nonnegative(),
  averageOrderAmount: moneySchema,
  currency: z.string().length(3),
  dishes: z.array(earningsDishRowSchema),
});

const prepPlanDishSchema = z.strictObject({
  menuItemId: uuidSchema,
  name: z.string().min(1),
  predictedCount: z.number().int().nonnegative(),
  placedCount: z.number().int().nonnegative(),
  imageUrl: imageSourceSchema.nullable().optional(),
});

const shoppingListItemSchema = z.strictObject({
  name: z.string().min(1),
  quantityLabel: z.string().min(1),
});

const prepPlanResponseSchema = z.strictObject({
  forecastDate: isoDateSchema,
  confidenceLabel: z.string().min(1),
  ordersForecast: z.number().int().nonnegative(),
  ordersPlaced: z.number().int().nonnegative(),
  portionsForecast: z.number().int().nonnegative(),
  portionsPlaced: z.number().int().nonnegative(),
  dishes: z.array(prepPlanDishSchema),
  shoppingList: z.array(shoppingListItemSchema),
  shoppingListError: z.string().min(1).optional(),
});

module.exports = {
  earningsPeriodSchema,
  chefOrderListItemSchema,
  chefOrdersListResponseSchema,
  deliveryBoardResponseSchema,
  earningsDishRowSchema,
  earningsSnapshotResponseSchema,
  prepPlanDishSchema,
  shoppingListItemSchema,
  prepPlanResponseSchema,
};
