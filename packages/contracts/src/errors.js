const { z } = require('zod');

const errorCodeSchema = z.string().min(1);

const fieldErrorSchema = z.strictObject({
  field: z.string().min(1),
  message: z.string().min(1),
  code: z.string().min(1).optional(),
});

const apiErrorSchema = z.strictObject({
  code: errorCodeSchema,
  message: z.string().min(1),
  details: z.record(z.string(), z.unknown()).optional(),
});

const validationErrorSchema = apiErrorSchema.extend({
  code: z.literal('VALIDATION_ERROR'),
  details: z.strictObject({
    fieldErrors: z.array(fieldErrorSchema).min(1),
  }),
});

const conflictErrorSchema = apiErrorSchema.extend({
  code: z.union([z.literal('CART_KITCHEN_CONFLICT'), z.literal('CART_VERSION_CONFLICT'), z.literal('PRICING_MISMATCH')]),
});

module.exports = {
  errorCodeSchema,
  fieldErrorSchema,
  apiErrorSchema,
  validationErrorSchema,
  conflictErrorSchema,
};
