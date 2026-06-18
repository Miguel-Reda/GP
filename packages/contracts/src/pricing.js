const { z } = require('zod');
const { cartItemInputSchema } = require('./cart');
const { isoDateSchema, isoDateTimeSchema, moneySchema, uuidSchema } = require('./primitives');

const pricingQuoteRequestSchema = z.strictObject({
  kitchenId: uuidSchema,
  consumerAddressId: uuidSchema,
  cartVersion: z.number().int().positive(),
  deliveryDate: isoDateSchema,
  items: z.array(cartItemInputSchema).min(1),
});

const pricingQuoteResponseSchema = z.strictObject({
  quoteHash: z.string().min(1),
  pricingVersion: z.number().int().positive(),
  orderWindowOpen: z.boolean(),
  canPlaceOrder: z.boolean(),
  subtotalAmount: moneySchema,
  deliveryFeeAmount: moneySchema,
  platformFeeAmount: moneySchema,
  finalTotalAmount: moneySchema,
  currency: z.string().length(3),
  distanceKm: z.number().finite().nonnegative(),
  estimatedDeliveryMinutes: z.number().int().nonnegative(),
  degraded: z.boolean(),
  calculatedAt: isoDateTimeSchema,
  expiresAt: isoDateTimeSchema,
  items: z.array(
    z.strictObject({
      menuItemId: uuidSchema,
      itemName: z.string().min(1),
      unitPriceAmount: moneySchema,
      requestedQuantity: z.number().int().positive(),
      availableQuantity: z.number().int().nonnegative(),
      isSoldOut: z.boolean(),
    })
  ),
});

module.exports = {
  pricingQuoteRequestSchema,
  pricingQuoteResponseSchema,
};
