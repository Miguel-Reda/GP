const express = require('express');
const { z } = require('zod');
const { favoriteCreatePayloadSchema } = require('@khalty/contracts/kitchens');
const { createRequireRole } = require('../auth/middleware');
const { parseWithSchema } = require('../../http/validation');
const { createFavoritesService } = require('./service');

const favoriteIdParamsSchema = z.strictObject({
  favoriteId: z.string().uuid(),
});

function createFavoritesRouter({ favoritesService = createFavoritesService() } = {}) {
  const router = express.Router();

  router.get('/favorites', ...createRequireRole('consumer'), async (req, res, next) => {
    try {
      const result = await favoritesService.listFavorites({
        userId: req.auth.userId,
      });
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.post('/favorites', ...createRequireRole('consumer'), async (req, res, next) => {
    try {
      const payload = parseWithSchema(favoriteCreatePayloadSchema, req.body);
      const favorite = await favoritesService.createFavorite({
        userId: req.auth.userId,
        payload,
      });
      res.status(201).json(favorite);
    } catch (error) {
      next(error);
    }
  });

  router.delete('/favorites/:favoriteId', ...createRequireRole('consumer'), async (req, res, next) => {
    try {
      const params = parseWithSchema(favoriteIdParamsSchema, req.params);
      const result = await favoritesService.deleteFavorite({
        userId: req.auth.userId,
        favoriteId: params.favoriteId,
      });
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  return router;
}

module.exports = {
  createFavoritesRouter,
};
