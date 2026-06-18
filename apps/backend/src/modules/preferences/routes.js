const express = require('express');
const {
  consumerPreferencesUpdateSchema,
} = require('@khalty/contracts/kitchens');
const { createRequireRole } = require('../auth/middleware');
const { parseWithSchema } = require('../../http/validation');
const { createPreferencesService } = require('./service');

function createPreferencesRouter({ preferencesService = createPreferencesService() } = {}) {
  const router = express.Router();

  router.get('/consumer/preferences', ...createRequireRole('consumer'), async (req, res, next) => {
    try {
      const preferences = await preferencesService.getPreferences({
        userId: req.auth.userId,
      });
      res.status(200).json(preferences);
    } catch (error) {
      next(error);
    }
  });

  router.put('/consumer/preferences', ...createRequireRole('consumer'), async (req, res, next) => {
    try {
      const payload = parseWithSchema(consumerPreferencesUpdateSchema, req.body);
      const preferences = await preferencesService.updatePreferences({
        userId: req.auth.userId,
        payload,
      });
      res.status(200).json(preferences);
    } catch (error) {
      next(error);
    }
  });

  return router;
}

module.exports = {
  createPreferencesRouter,
};
