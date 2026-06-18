const { z } = require('zod');
const { apiErrorSchema } = require('./errors');
const { isoDateSchema, isoDateTimeSchema, moneySchema, uuidSchema } = require('./primitives');

const imageSourceSchema = z.string().trim().min(1);

const ORDER_STATUSES = Object.freeze({
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  PREPARING: 'preparing',
  OUT_FOR_DELIVERY: 'out_for_delivery',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
});

const COD_SETTLEMENT_STATUSES = Object.freeze({
  PENDING_COLLECTION: 'pending_collection',
  COLLECTED: 'collected',
  RECONCILED: 'reconciled',
});

const CART_CONFLICT_ERROR_CODES = Object.freeze({
  CART_KITCHEN_CONFLICT: 'CART_KITCHEN_CONFLICT',
  CART_VERSION_CONFLICT: 'CART_VERSION_CONFLICT',
});

const PRICING_MISMATCH_ERROR_CODES = Object.freeze({
  PRICING_MISMATCH: 'PRICING_MISMATCH',
});

const orderStatusSchema = z.enum(Object.values(ORDER_STATUSES));
const codSettlementStatusSchema = z.enum(Object.values(COD_SETTLEMENT_STATUSES));
const orderPaymentMethodSchema = z.enum(['cash_on_delivery']);

const orderItemSchema = z.strictObject({
  menuItemId: uuidSchema,
  itemName: z.string().min(1),
  unitPriceAmount: moneySchema,
  quantity: z.number().int().positive(),
  lineTotalAmount: moneySchema,
  note: z.string().trim().min(1).max(280).nullable().optional(),
  imageUrl: imageSourceSchema.nullable().optional(),
});

const chefOrderItemSchema = z.strictObject({
  id: uuidSchema,
  name: z.string().min(1),
  quantity: z.number().int().positive(),
  totalAmount: moneySchema,
  note: z.string().trim().min(1).max(280).nullable().optional(),
  imageUrl: imageSourceSchema.nullable().optional(),
});

const orderCreateRequestSchema = z.strictObject({
  kitchenId: uuidSchema,
  consumerAddressId: uuidSchema,
  cartVersion: z.number().int().positive(),
  deliveryDate: isoDateSchema,
  quoteHash: z.string().min(1),
  quoteExpiresAt: isoDateTimeSchema,
  paymentMethod: orderPaymentMethodSchema.optional(),
  notes: z.string().trim().min(1).max(500).optional(),
});

const orderResponseSchema = z.strictObject({
  id: uuidSchema,
  consumerUserId: uuidSchema,
  kitchenId: uuidSchema,
  consumerAddressId: uuidSchema,
  cartSnapshotId: uuidSchema.nullable().optional(),
  status: orderStatusSchema,
  codSettlementStatus: codSettlementStatusSchema,
  subtotalAmount: moneySchema,
  deliveryFeeAmount: moneySchema,
  platformFeeAmount: moneySchema,
  finalTotalAmount: moneySchema,
  currency: z.string().length(3),
  deliveryDate: isoDateSchema,
  quoteHash: z.string().min(1).nullable().optional(),
  placedAt: isoDateTimeSchema,
  deliveredAt: isoDateTimeSchema.nullable().optional(),
  cancelledAt: isoDateTimeSchema.nullable().optional(),
  cancellationReason: z.string().nullable().optional(),
  paymentMethod: orderPaymentMethodSchema.optional(),
  consumerName: z.string().min(1).optional(),
  consumerPhoneNumber: z.string().min(1).nullable().optional(),
  deliveryAddressLine1: z.string().min(1).optional(),
  deliveryDistanceKm: z.number().finite().nonnegative().nullable().optional(),
  deliveryAddress: z
    .strictObject({
      id: uuidSchema,
      label: z.string().min(1),
      recipientName: z.string().min(1),
      addressLine1: z.string().min(1),
      addressLine2: z.string().nullable().optional(),
      city: z.string().min(1),
      governorate: z.string().min(1),
      postalCode: z.string().nullable().optional(),
      deliveryNotes: z.string().nullable().optional(),
      coordinates: z
        .strictObject({
          latitude: z.number().finite(),
          longitude: z.number().finite(),
        })
        .optional(),
    })
    .optional(),
  items: z.array(z.union([orderItemSchema, chefOrderItemSchema])),
});

const orderSummarySchema = z.strictObject({
  id: uuidSchema,
  status: orderStatusSchema,
  deliveryDate: isoDateSchema,
  finalTotalAmount: moneySchema,
  currency: z.string().length(3),
  kitchenId: uuidSchema,
  kitchenName: z.string().min(1),
});

const orderListResponseSchema = z.strictObject({
  orders: z.array(orderSummarySchema),
});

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
        note: z.string().trim().min(1).max(280).nullable().optional(),
        imageUrl: imageSourceSchema.nullable().optional(),
      })
    )
    .optional(),
  note: z.string().nullable().optional(),
  totalAmount: moneySchema,
  deliveryDate: isoDateSchema,
});

const chefOrderListResponseSchema = z.strictObject({
  orders: z.array(chefOrderListItemSchema),
});

const orderStatusUpdateRequestSchema = z.strictObject({
  status: orderStatusSchema,
});

module.exports = {
  ORDER_STATUSES,
  orderStates: ORDER_STATUSES,
  COD_SETTLEMENT_STATUSES,
  codSettlementStates: COD_SETTLEMENT_STATUSES,
  CART_CONFLICT_ERROR_CODES,
  cartConflictErrorCodes: CART_CONFLICT_ERROR_CODES,
  PRICING_MISMATCH_ERROR_CODES,
  pricingMismatchErrorCodes: PRICING_MISMATCH_ERROR_CODES,
  orderStatusSchema,
  codSettlementStatusSchema,
  orderItemSchema,
  orderPaymentMethodSchema,
  orderCreateRequestSchema,
  orderResponseSchema,
  orderSummarySchema,
  orderListResponseSchema,
  chefOrderItemSchema,
  chefOrderListItemSchema,
  chefOrderListResponseSchema,
  orderStatusUpdateRequestSchema,
  apiErrorSchema,
};
