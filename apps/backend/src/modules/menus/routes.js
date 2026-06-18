const express = require('express');
const { z } = require('zod');
const {
  menuItemCreateRequestSchema,
  menuItemUpdateRequestSchema,
  menuAvailabilityUpdateRequestSchema,
} = require('@khalty/contracts/menus');
const { createRequireRole } = require('../auth/middleware');
const { parseWithSchema } = require('../../http/validation');
const { createMenusService } = require('./service');

const menuItemIdParamsSchema = z.strictObject({
  menuItemId: z.string().uuid(),
});
const publicKitchenIdParamsSchema = z.strictObject({
  kitchenId: z.string().uuid(),
});

function createMenusRouter({ menusService = createMenusService() } = {}) {
  const router = express.Router();

  router.get('/kitchens/:kitchenId/menu', async (req, res, next) => {
    try {
      const params = parseWithSchema(publicKitchenIdParamsSchema, req.params);
      const result = await menusService.listKitchenMenu(params);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.get('/menu-items/:menuItemId', async (req, res, next) => {
    try {
      const params = parseWithSchema(menuItemIdParamsSchema, req.params);
      const item = await menusService.getMenuItemById(params);
      res.status(200).json(item);
    } catch (error) {
      next(error);
    }
  });

  router.get('/chef/menu-items', ...createRequireRole('chef'), async (req, res, next) => {
    try {
      const result = await menusService.listChefMenuItems({
        userId: req.auth.userId,
      });
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.post('/chef/menu-items', ...createRequireRole('chef'), async (req, res, next) => {
    try {
      const payload = parseWithSchema(menuItemCreateRequestSchema, req.body);
      const item = await menusService.createMenuItem({
        userId: req.auth.userId,
        payload,
      });
      res.status(201).json(item);
    } catch (error) {
      next(error);
    }
  });

  router.put('/chef/menu-items/:menuItemId', ...createRequireRole('chef'), async (req, res, next) => {
    try {
      const params = parseWithSchema(menuItemIdParamsSchema, req.params);
      const payload = parseWithSchema(menuItemUpdateRequestSchema, req.body);
      const item = await menusService.updateMenuItem({
        userId: req.auth.userId,
        menuItemId: params.menuItemId,
        payload,
      });
      res.status(200).json(item);
    } catch (error) {
      next(error);
    }
  });

  router.patch('/chef/menu-items/:menuItemId/availability', ...createRequireRole('chef'), async (req, res, next) => {
    try {
      const params = parseWithSchema(menuItemIdParamsSchema, req.params);
      const payload = parseWithSchema(menuAvailabilityUpdateRequestSchema, req.body);
      const item = await menusService.updateMenuItemAvailability({
        userId: req.auth.userId,
        menuItemId: params.menuItemId,
        isAvailable: payload.isAvailable,
      });
      res.status(200).json(item);
    } catch (error) {
      next(error);
    }
  });

  router.delete('/chef/menu-items/:menuItemId', ...createRequireRole('chef'), async (req, res, next) => {
    try {
      const params = parseWithSchema(menuItemIdParamsSchema, req.params);
      await menusService.deleteMenuItem({
        userId: req.auth.userId,
        menuItemId: params.menuItemId,
      });
      res.sendStatus(204);
    } catch (error) {
      next(error);
    }
  });

  return router;
}

module.exports = {
  createMenusRouter,
};
