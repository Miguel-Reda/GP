const express = require('express');
const { z } = require('zod');
const { consumerProfileUpdateRequestSchema } = require('@khalty/contracts/consumer-profiles');
const { createRequireRole } = require('../auth/middleware');
const { parseWithSchema } = require('../../http/validation');
const { createConsumerProfilesService } = require('./service');

const consumerHomeQuerySchema = z.strictObject({
  latitude: z.coerce.number().finite().optional(),
  longitude: z.coerce.number().finite().optional(),
  radiusKm: z.coerce.number().finite().positive().default(10),
});

function createConsumerProfilesRouter({ consumerProfilesService = createConsumerProfilesService() } = {}) {
  const router = express.Router();

  router.get('/consumer/profile', ...createRequireRole('consumer'), async (req, res, next) => {
    try {
      const profile = await consumerProfilesService.getProfile({
        userId: req.auth.userId,
      });
      res.status(200).json(profile);
    } catch (error) {
      next(error);
    }
  });

  router.put('/consumer/profile', ...createRequireRole('consumer'), async (req, res, next) => {
    try {
      const payload = parseWithSchema(consumerProfileUpdateRequestSchema, req.body);
      const profile = await consumerProfilesService.updateProfile({
        userId: req.auth.userId,
        payload,
      });
      res.status(200).json(profile);
    } catch (error) {
      next(error);
    }
  });

  router.get('/consumer/home', ...createRequireRole('consumer'), async (req, res, next) => {
    try {
      const query = parseWithSchema(consumerHomeQuerySchema, req.query);
      const home = await consumerProfilesService.getHome({
        userId: req.auth.userId,
        ...query,
      });
      res.status(200).json(home);
    } catch (error) {
      next(error);
    }
  });

  return router;
}

module.exports = {
  createConsumerProfilesRouter,
};
