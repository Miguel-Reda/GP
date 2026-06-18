const { buildKitchenImageUrl } = require('../consumer-profiles/presenter');
const { db: defaultDb } = require('../../db/connection');

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function mapFavorite(record) {
  return {
    id: record.id,
    kitchenId: record.kitchen_id,
    kitchenName: record.kitchen_name,
    chefDisplayName: record.chef_display_name,
    description: record.kitchen_description || 'Homemade dishes for repeat orders.',
    imageUrl: buildKitchenImageUrl(record.kitchen_id),
    isFavorite: true,
    createdAt: new Date(record.created_at).toISOString(),
  };
}

function createFavoritesService({ db = defaultDb, findKitchenById } = {}) {
  const loadKitchenById =
    findKitchenById ||
    (async (kitchenId) => {
      return db('kitchens').select('id').where({ id: kitchenId }).first();
    });

  async function listFavorites({ userId }) {
    const favorites = await db('favorites as f')
      .join('kitchens as k', 'k.id', 'f.kitchen_id')
      .join('chef_profiles as cp', 'cp.id', 'k.chef_profile_id')
      .select(
        'f.id',
        'f.kitchen_id',
        'f.created_at',
        'k.name as kitchen_name',
        'k.description as kitchen_description',
        'cp.display_name as chef_display_name'
      )
      .where('f.consumer_user_id', userId)
      .orderBy('f.created_at', 'desc');

    return {
      favorites: favorites.map(mapFavorite),
    };
  }

  async function createFavorite({ userId, payload }) {
    const kitchen = await loadKitchenById(payload.kitchenId);

    if (!kitchen) {
      throw createHttpError(404, 'Kitchen was not found');
    }

    const existing = await db('favorites')
      .where({
        consumer_user_id: userId,
        kitchen_id: payload.kitchenId,
      })
      .first();

    if (!existing) {
      await db('favorites').insert({
        consumer_user_id: userId,
        kitchen_id: payload.kitchenId,
      });
    }

    const favorite = await db('favorites as f')
      .join('kitchens as k', 'k.id', 'f.kitchen_id')
      .join('chef_profiles as cp', 'cp.id', 'k.chef_profile_id')
      .select(
        'f.id',
        'f.kitchen_id',
        'f.created_at',
        'k.name as kitchen_name',
        'k.description as kitchen_description',
        'cp.display_name as chef_display_name'
      )
      .where('f.consumer_user_id', userId)
      .andWhere('f.kitchen_id', payload.kitchenId)
      .first();

    return mapFavorite(favorite);
  }

  async function deleteFavorite({ userId, favoriteId }) {
    const deleted = await db('favorites')
      .where({
        id: favoriteId,
        consumer_user_id: userId,
      })
      .del();

    if (!deleted) {
      throw createHttpError(404, 'Favorite was not found');
    }

    return {
      ok: true,
      favoriteId,
    };
  }

  return {
    listFavorites,
    createFavorite,
    deleteFavorite,
  };
}

module.exports = {
  createFavoritesService,
};
