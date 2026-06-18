const { z } = require('zod');
const { isoDateTimeSchema, uuidSchema } = require('./primitives');

const consumerProfileSchema = z.strictObject({
  userId: uuidSchema,
  displayName: z.string().trim().min(1).max(120),
  email: z.string().email(),
  phoneNumber: z.string().trim().min(7).max(20).optional(),
  emailVerifiedAt: isoDateTimeSchema.nullable().optional(),
});

const consumerProfileUpdateRequestSchema = z
  .strictObject({
    displayName: z.string().trim().min(2).max(120).optional(),
    email: z.string().email().optional(),
    phoneNumber: z.string().trim().min(7).max(20).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one profile field is required.',
  });

module.exports = {
  consumerProfileSchema,
  consumerProfileUpdateRequestSchema,
};
