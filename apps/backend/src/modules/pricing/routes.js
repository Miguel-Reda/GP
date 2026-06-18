const express = require('express');
const { z } = require('zod');
const { createRequireRole } = require('../auth/middleware');
const { parseWithSchema } = require('../../http/validation');
const { createPricingService } = require('./service');

const pricingQuoteRequestSchema = z.strictObject({
  kitchenId: z.string().uuid(),
  consumerAddressId: z.string().uuid(),
  cartVersion: z.number().int().positive(),
  deliveryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  items: z.array(z.strictObject({
    menuItemId: z.string().uuid(),
    quantity: z.number().int().positive(),
  })).min(1),
});

function createPricingRouter({ pricingService = createPricingService() } = {}) {
  const router = express.Router();

  router.post('/pricing/quote', ...createRequireRole('consumer'), async (req, res, next) => {
    try {
      const payload = parseWithSchema(pricingQuoteRequestSchema, req.body);
      const quote = await pricingService.quote({
        userId: req.auth.userId,
        payload,
      });
      res.status(200).json(quote);
    } catch (error) {
      next(error);
    }
  });

  return router;
}

module.exports = {
  createPricingRouter,
};
