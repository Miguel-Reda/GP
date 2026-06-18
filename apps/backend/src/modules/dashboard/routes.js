const express = require('express');
const { createRequireRole } = require('../auth/middleware');
const { createDashboardService } = require('./service');

function createDashboardRouter({ dashboardService = createDashboardService() } = {}) {
  const router = express.Router();

  router.get('/chef/dashboard', ...createRequireRole('chef'), async (req, res, next) => {
    try {
      const summary = await dashboardService.getChefDashboard({
        userId: req.auth.userId,
      });
      res.status(200).json(summary);
    } catch (error) {
      next(error);
    }
  });

  return router;
}

module.exports = {
  createDashboardRouter,
};
