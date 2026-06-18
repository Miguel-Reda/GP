const express = require('express');
const { chefProfileUpdateRequestSchema } = require('@khalty/contracts/kitchens');
const { createRequireRole } = require('../auth/middleware');
const { parseWithSchema } = require('../../http/validation');
const { createChefProfilesService } = require('./service');

function createChefProfilesRouter({ chefProfilesService = createChefProfilesService() } = {}) {
  const router = express.Router();

  router.get('/chef/profile', ...createRequireRole('chef'), async (req, res, next) => {
    try {
      const profile = await chefProfilesService.getProfile({
        userId: req.auth.userId,
      });
      res.status(200).json(profile);
    } catch (error) {
      next(error);
    }
  });

  router.put('/chef/profile', ...createRequireRole('chef'), async (req, res, next) => {
    try {
      const payload = parseWithSchema(chefProfileUpdateRequestSchema, req.body);
      const profile = await chefProfilesService.updateProfile({
        userId: req.auth.userId,
        payload,
      });
      res.status(200).json(profile);
    } catch (error) {
      next(error);
    }
  });

  return router;
}

module.exports = {
  createChefProfilesRouter,
};
