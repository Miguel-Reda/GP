const { z } = require('zod');
const { isoDateTimeSchema, uuidSchema } = require('./primitives');

const coordinateSchema = z.number().finite();

const addressCoordinatesSchema = z.strictObject({
  latitude: coordinateSchema,
  longitude: coordinateSchema,
});

const addressBaseSchema = z.strictObject({
  label: z.string().trim().min(1).max(120),
  recipientName: z.string().trim().min(1).max(120),
  addressLine1: z.string().trim().min(1).max(255),
  addressLine2: z.string().trim().min(1).max(255).optional(),
  city: z.string().trim().min(1).max(120),
  governorate: z.string().trim().min(1).max(120),
  postalCode: z.string().trim().min(1).max(20).optional(),
  deliveryNotes: z.string().trim().min(1).max(500).optional(),
  coordinates: addressCoordinatesSchema,
});

const addressCreateRequestSchema = addressBaseSchema;

const addressUpdateRequestSchema = addressBaseSchema.partial().refine((value) => Object.keys(value).length > 0, {
  message: 'At least one address field is required.',
});

const addressResponseSchema = z.strictObject({
  id: uuidSchema,
  consumerProfileId: uuidSchema,
  ...addressBaseSchema.shape,
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
});

const addressListResponseSchema = z.strictObject({
  addresses: z.array(addressResponseSchema),
});

module.exports = {
  addressCoordinatesSchema,
  addressBaseSchema,
  addressCreateRequestSchema,
  addressUpdateRequestSchema,
  addressResponseSchema,
  addressListResponseSchema,
};
