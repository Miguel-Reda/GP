const express = require('express');
const { z } = require('zod');
const { chefCapacityUpdateRequestSchema } = require('@khalty/contracts/kitchens');
const { createRequireRole } = require('../auth/middleware');
const { parseWithSchema } = require('../../http/validation');
const { createCapacityService } = require('./service');

const capacityDateParamsSchema = z.strictObject({
  capacityDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

function normalizeCapacityUpdatePayload(payload) {
  if (payload.applyTo !== 'selected_day_only') {
    return payload;
  }

  const { applyTo: _applyTo, ...normalized } = payload;
  return normalized;
}

function createCapacityRouter({ capacityService = createCapacityService() } = {}) {
  const router = express.Router();

  router.get('/chef/capacity', ...createRequireRole('chef'), async (req, res, next) => {
    try {
      const result = await capacityService.listCapacityDays({
        userId: req.auth.userId,
      });
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.put('/chef/capacity/:capacityDate', ...createRequireRole('chef'), async (req, res, next) => {
    try {
      const params = parseWithSchema(capacityDateParamsSchema, req.params);
      const payload = normalizeCapacityUpdatePayload(parseWithSchema(chefCapacityUpdateRequestSchema, req.body));
      const day = await capacityService.updateCapacityDay({
        userId: req.auth.userId,
        capacityDate: params.capacityDate,
        payload,
      });
      res.status(200).json(day);
    } catch (error) {
      next(error);
    }
  });

  return router;
}

module.exports = {
  createCapacityRouter,
};
