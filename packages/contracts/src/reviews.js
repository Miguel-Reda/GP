const { z } = require('zod');
const { uuidSchema } = require('./primitives');

const reviewRequestSchema = z.strictObject({
  orderId: uuidSchema,
  chefRating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(1).max(1000).optional(),
  feedbackTags: z.array(z.string().trim().min(1).max(80)).max(8).default([]),
  itemRatings: z
    .array(
      z.strictObject({
        menuItemId: uuidSchema,
        rating: z.number().int().min(1).max(5),
      })
    )
    .default([]),
});

const reviewResponseSchema = z.strictObject({
  id: uuidSchema,
  orderId: uuidSchema,
  consumerUserId: uuidSchema,
  kitchenId: uuidSchema,
  chefRating: z.number().int().min(1).max(5),
  comment: z.string().nullable().optional(),
  feedbackTags: z.array(z.string()),
  itemRatings: z.array(
    z.strictObject({
      menuItemId: uuidSchema,
      rating: z.number().int().min(1).max(5),
    })
  ),
});

module.exports = {
  reviewRequestSchema,
  reviewResponseSchema,
};
