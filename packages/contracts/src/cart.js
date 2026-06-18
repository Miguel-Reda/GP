const { z } = require('zod');
const { moneySchema, uuidSchema } = require('./primitives');

const cartItemInputSchema = z.strictObject({
  menuItemId: uuidSchema,
  quantity: z.number().int().positive(),
  note: z.string().trim().min(1).max(280).optional(),
});

const cartItemSchema = cartItemInputSchema.extend({
  itemName: z.string().min(1),
  unitPriceAmount: moneySchema,
});

const cartReplacePayloadSchema = z.strictObject({
  operation: z.literal('replace'),
  kitchenId: uuidSchema,
  cartVersion: z.number().int().positive(),
  items: z.array(cartItemInputSchema).min(1),
});

const cartClearPayloadSchema = z.strictObject({
  operation: z.literal('clear'),
  cartVersion: z.number().int().positive(),
});

const cartUpdatePayloadSchema = z.union([cartReplacePayloadSchema, cartClearPayloadSchema]);

const cartSchema = z.strictObject({
  id: uuidSchema,
  consumerUserId: uuidSchema,
  kitchenId: uuidSchema.nullable().optional(),
  cartVersion: z.number().int().positive(),
  items: z.array(cartItemSchema),
  subtotalAmount: moneySchema,
  currency: z.string().length(3),
});

const cartEnvelopeSchema = z.strictObject({
  cart: cartSchema.nullable(),
});

module.exports = {
  cartItemInputSchema,
  cartItemSchema,
  cartReplacePayloadSchema,
  cartUpdatePayloadSchema,
  cartClearPayloadSchema,
  cartSchema,
  cartEnvelopeSchema,
};
