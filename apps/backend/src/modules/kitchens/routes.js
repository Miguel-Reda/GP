const express = require('express');
const { z } = require('zod');
const {
  nearbyKitchensQuerySchema,
  kitchenSetupRequestSchema,
} = require('@khalty/contracts/kitchens');
const { createRequireRole } = require('../auth/middleware');
const { parseWithSchema } = require('../../http/validation');
const { createKitchensService } = require('./service');

const kitchenIdParamsSchema = z.strictObject({
  kitchenId: z.string().uuid(),
});

function createKitchensRouter({ kitchensService = createKitchensService() } = {}) {
  const router = express.Router();

  router.get('/kitchens/nearby', async (req, res, next) => {
    try {
      const query = parseWithSchema(nearbyKitchensQuerySchema, req.query);
      const result = await kitchensService.listNearby(query);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.get('/kitchens/:kitchenId', async (req, res, next) => {
    try {
      const params = parseWithSchema(kitchenIdParamsSchema, req.params);
      const kitchen = await kitchensService.getKitchenById(params);
      res.status(200).json(kitchen);
    } catch (error) {
      next(error);
    }
  });

  router.post('/chef/setup-kitchen', ...createRequireRole('chef'), async (req, res, next) => {
    try {
      const payload = parseWithSchema(kitchenSetupRequestSchema, req.body);
      const kitchen = await kitchensService.setupKitchen({
        userId: req.auth.userId,
        payload,
      });
      res.status(201).json(kitchen);
    } catch (error) {
      next(error);
    }
  });

  router.get('/chef/kitchen', ...createRequireRole('chef'), async (req, res, next) => {
    try {
      const kitchen = await kitchensService.getChefKitchen({
        userId: req.auth.userId,
      });
      res.status(200).json(kitchen);
    } catch (error) {
      next(error);
    }
  });

  return router;
}

module.exports = {
  createKitchensRouter,
};
