const { db: defaultDb } = require('../../db/connection');

function createProfileSelect(db) {
  return [
    'cp.user_id',
    'cp.display_name',
    'u.email',
    'u.phone_number',
    'u.email_verified_at',
    db.raw('u.role::text as role'),
  ];
}

function createConsumerProfilesRepository({ db = defaultDb } = {}) {
  async function findProfileByUserId(userId, executor = db) {
    return executor('consumer_profiles as cp')
      .join('users as u', 'u.id', 'cp.user_id')
      .select(createProfileSelect(executor))
      .where('cp.user_id', userId)
      .first();
  }

  async function findPrimaryAddressByUserId(userId) {
    return db('consumer_addresses as ca')
      .join('consumer_profiles as cp', 'cp.id', 'ca.consumer_profile_id')
      .select(
        'ca.id',
        'ca.label',
        'ca.city',
        'ca.governorate',
        'ca.address_line_1',
        db.raw('ST_Y(ca.location_point::geometry) as latitude'),
        db.raw('ST_X(ca.location_point::geometry) as longitude')
      )
      .where('cp.user_id', userId)
      .orderBy('ca.created_at', 'asc')
      .first();
  }

  async function listFeaturedMenuItems(kitchenIds) {
    if (!kitchenIds.length) {
      return [];
    }

    return db('menu_items as mi')
      .join('kitchens as k', 'k.id', 'mi.kitchen_id')
      .join('menu_categories as mc', 'mc.id', 'mi.menu_category_id')
      .select(
        'mi.id',
        'mi.kitchen_id',
        'mi.name',
        'mi.description',
        'mi.price_amount',
        'mi.currency',
        'mi.created_at',
        'k.name as kitchen_name',
        'mc.name as category_name',
        'mc.slug as category_slug'
      )
      .whereIn('mi.kitchen_id', kitchenIds)
      .where('mi.is_available', true)
      .orderBy([{ column: 'mi.kitchen_id', order: 'asc' }, { column: 'mi.created_at', order: 'asc' }]);
  }

  async function listHomeCategories(kitchenIds) {
    if (!kitchenIds.length) {
      return [];
    }

    return db('menu_items as mi')
      .join('menu_categories as mc', 'mc.id', 'mi.menu_category_id')
      .select('mc.name', 'mc.slug')
      .count({ item_count: 'mi.id' })
      .whereIn('mi.kitchen_id', kitchenIds)
      .where('mi.is_available', true)
      .groupBy('mc.id', 'mc.name', 'mc.slug', 'mc.sort_order')
      .orderBy([{ column: 'item_count', order: 'desc' }, { column: 'mc.sort_order', order: 'asc' }]);
  }

  async function updateProfileByUserId({ userId, payload }) {
    return db.transaction(async (trx) => {
      const userUpdates = {};
      const consumerProfileUpdates = {};

      if (payload.email !== undefined) {
        userUpdates.email = payload.email.toLowerCase();
      }

      if (payload.phoneNumber !== undefined) {
        userUpdates.phone_number = payload.phoneNumber;
      }

      if (payload.displayName !== undefined) {
        consumerProfileUpdates.display_name = payload.displayName;
      }

      if (Object.keys(userUpdates).length) {
        userUpdates.updated_at = trx.fn.now();
        await trx('users').where({ id: userId, role: 'consumer' }).update(userUpdates);
      }

      if (Object.keys(consumerProfileUpdates).length) {
        consumerProfileUpdates.updated_at = trx.fn.now();
        await trx('consumer_profiles').where({ user_id: userId }).update(consumerProfileUpdates);
      }

      return findProfileByUserId(userId, trx);
    });
  }

  async function getRecommendationSignals(userId) {
    if (!userId) {
      return { favoriteKitchenIds: [], orderedMenuItemIds: [], itemRatings: {} };
    }

    const [favorites, orders, ratings] = await Promise.all([
      db('favorites').select('kitchen_id').where('consumer_user_id', userId),
      db('order_items as oi')
        .join('orders as o', 'o.id', 'oi.order_id')
        .select('oi.menu_item_id')
        .where('o.consumer_user_id', userId)
        .distinct(),
      db('review_item_ratings')
        .select('menu_item_id')
        .avg('rating as avg_rating')
        .groupBy('menu_item_id'),
    ]);

    const itemRatingsMap = {};
    for (const r of ratings) {
      itemRatingsMap[r.menu_item_id] = Number(r.avg_rating);
    }

    return {
      favoriteKitchenIds: favorites.map((f) => f.kitchen_id),
      orderedMenuItemIds: orders.map((o) => o.menu_item_id),
      itemRatings: itemRatingsMap,
    };
  }

  return {
    findProfileByUserId,
    findPrimaryAddressByUserId,
    listFeaturedMenuItems,
    listHomeCategories,
    updateProfileByUserId,
    getRecommendationSignals,
  };
}

module.exports = {
  createConsumerProfilesRepository,
};
