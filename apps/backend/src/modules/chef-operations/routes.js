const express = require('express');
const { earningsPeriodSchema } = require('@khalty/contracts/chef-operations');
const { createRequireRole } = require('../auth/middleware');
const { createChefOperationsService } = require('./service');

function createChefOperationsRouter({
  chefOperationsService = createChefOperationsService(),
} = {}) {
  const router = express.Router();

  router.get('/chef/delivery', ...createRequireRole('chef'), async (req, res, next) => {
    try {
      const board = await chefOperationsService.getDeliveryBoard({
        userId: req.auth.userId,
      });
      res.status(200).json(board);
    } catch (error) {
      next(error);
    }
  });

  router.get('/chef/prep-plan', ...createRequireRole('chef'), async (req, res, next) => {
    try {
      const plan = await chefOperationsService.getPrepPlan({
        userId: req.auth.userId,
      });
      res.status(200).json(plan);
    } catch (error) {
      next(error);
    }
  });

  router.get('/chef/earnings', ...createRequireRole('chef'), async (req, res, next) => {
    try {
      const parsedPeriod = earningsPeriodSchema.safeParse(req.query.period || 'today');

      if (!parsedPeriod.success) {
        const error = new Error('Invalid earnings period');
        error.statusCode = 400;
        throw error;
      }

      const snapshot = await chefOperationsService.getEarnings({
        userId: req.auth.userId,
        period: parsedPeriod.data,
      });
      res.status(200).json(snapshot);
    } catch (error) {
      next(error);
    }
  });

  return router;
}

module.exports = {
  createChefOperationsRouter,
};
