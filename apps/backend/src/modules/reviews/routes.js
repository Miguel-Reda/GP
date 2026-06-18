const express = require('express');
const { z } = require('zod');
const { reviewRequestSchema } = require('@khalty/contracts/reviews');
const { createRequireRole } = require('../auth/middleware');
const { parseWithSchema } = require('../../http/validation');
const { createReviewsService } = require('./service');

const orderIdParamsSchema = z.strictObject({
  orderId: z.string().uuid(),
});

function createReviewsRouter({ reviewsService = createReviewsService() } = {}) {
  const router = express.Router();

  router.post('/orders/:orderId/review', ...createRequireRole('consumer'), async (req, res, next) => {
    try {
      const params = parseWithSchema(orderIdParamsSchema, req.params);
      const payload = parseWithSchema(reviewRequestSchema, req.body);
      const review = await reviewsService.createReview({
        userId: req.auth.userId,
        orderId: params.orderId,
        payload,
      });
      res.status(201).json(review);
    } catch (error) {
      next(error);
    }
  });

  return router;
}

module.exports = {
  createReviewsRouter,
};
