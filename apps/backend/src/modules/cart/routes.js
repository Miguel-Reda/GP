const express = require('express');
const { cartUpdatePayloadSchema } = require('@khalty/contracts/cart');
const { createRequireRole } = require('../auth/middleware');
const { parseWithSchema } = require('../../http/validation');
const { createCartService } = require('./service');

function createCartRouter({ cartService = createCartService() } = {}) {
  const router = express.Router();

  router.get('/cart', ...createRequireRole('consumer'), async (req, res, next) => {
    try {
      const result = await cartService.getCart({
        userId: req.auth.userId,
      });
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.put('/cart', ...createRequireRole('consumer'), async (req, res, next) => {
    try {
      const payload = parseWithSchema(cartUpdatePayloadSchema, req.body);
      const result = await cartService.updateCart({
        userId: req.auth.userId,
        payload,
      });
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  return router;
}

module.exports = {
  createCartRouter,
};
