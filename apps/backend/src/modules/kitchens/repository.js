const { db: defaultDb } = require('../../db/connection');

function buildPointRaw(db, { latitude, longitude }) {
  return db.raw('ST_SetSRID(ST_MakePoint(?, ?), 4326)', [longitude, latitude]);
}

function createKitchensRepository({ db = defaultDb } = {}) {
  async function findChefProfileByUserId(userId, trx = db) {
    return trx('chef_profiles').where({ user_id: userId }).first();
  }

  async function findChefKitchenByUserId(userId, trx = db) {
    return trx('kitchens as k')
      .join('chef_profiles as cp', 'cp.id', 'k.chef_profile_id')
      .join('users as u', 'u.id', 'cp.user_id')
      .select(
        'k.id',
        'k.chef_profile_id',
        'k.name',
        'k.slug',
        'k.description',
        'k.address_line_1',
        'k.base_delivery_fee_amount',
        'k.delivery_radius_km',
        'k.minimum_order_amount',
        'k.is_active',
        'cp.user_id as chef_user_id',
        'cp.display_name as chef_display_name',
        'cp.bio as chef_bio',
        'u.phone_number as chef_phone_number',
        'cp.is_accepting_orders'
      )
      .select(
        trx.raw('ST_Y(k.location_point::geometry) as latitude'),
        trx.raw('ST_X(k.location_point::geometry) as longitude')
      )
      .where('cp.user_id', userId)
      .first();
  }

  async function upsertKitchenForChef({ userId, payload }) {
    return db.transaction(async (trx) => {
      const chefProfile = await findChefProfileByUserId(userId, trx);

      if (!chefProfile) {
        return null;
      }

      const existing = await trx('kitchens').where({ chef_profile_id: chefProfile.id }).first();
      const kitchenData = {
        name: payload.name,
        slug: payload.slug,
        description: payload.description || null,
        address_line_1:
          payload.addressLine1 !== undefined
            ? payload.addressLine1 || null
            : existing?.address_line_1 || null,
        location_point: buildPointRaw(trx, payload),
        delivery_radius_km: payload.deliveryRadiusKm,
        minimum_order_amount: payload.minimumOrderAmount ?? existing?.minimum_order_amount ?? 0,
        base_delivery_fee_amount:
          payload.baseDeliveryFeeAmount ?? existing?.base_delivery_fee_amount ?? payload.minimumOrderAmount ?? 0,
        is_active: true,
        updated_at: trx.fn.now(),
      };

      let kitchenId = existing ? existing.id : null;

      if (existing) {
        await trx('kitchens').where({ id: existing.id }).update(kitchenData);
      } else {
        const [created] = await trx('kitchens')
          .insert({
            ...kitchenData,
            chef_profile_id: chefProfile.id,
          })
          .returning(['id']);
        kitchenId = created.id;
      }

      return trx('kitchens as k')
        .join('chef_profiles as cp', 'cp.id', 'k.chef_profile_id')
        .join('users as u', 'u.id', 'cp.user_id')
        .select(
          'k.id',
          'k.chef_profile_id',
          'k.name',
          'k.slug',
          'k.description',
          'k.address_line_1',
          'k.base_delivery_fee_amount',
          'k.delivery_radius_km',
          'k.minimum_order_amount',
          'k.is_active',
          'cp.user_id as chef_user_id',
          'cp.display_name as chef_display_name',
          'cp.bio as chef_bio',
          'u.phone_number as chef_phone_number',
          'cp.is_accepting_orders'
        )
        .select(
          trx.raw('ST_Y(k.location_point::geometry) as latitude'),
          trx.raw('ST_X(k.location_point::geometry) as longitude')
        )
        .where('k.id', kitchenId)
        .first();
    });
  }

  async function findNearbyKitchens({ latitude, longitude, radiusKm, search }) {
    const reviewSummary = db('reviews')
      .select('kitchen_id')
      .avg({ average_rating: 'chef_rating' })
      .count({ review_count: '*' })
      .groupBy('kitchen_id')
      .as('review_summary');
    const trimmedSearch = search?.trim();
    const query = db('kitchens as k')
      .join('chef_profiles as cp', 'cp.id', 'k.chef_profile_id')
      .join('users as u', 'u.id', 'cp.user_id')
      .leftJoin(reviewSummary, 'review_summary.kitchen_id', 'k.id')
      .select(
        'k.id',
        'k.name',
        'k.slug',
        'k.description',
        'k.address_line_1',
        'k.base_delivery_fee_amount',
        'k.delivery_radius_km',
        'k.minimum_order_amount',
        'k.is_active',
        'cp.is_accepting_orders',
        'cp.display_name as chef_display_name',
        'u.phone_number as chef_phone_number',
        'review_summary.average_rating',
        'review_summary.review_count'
      )
      .select(
        db.raw(
          'ST_DistanceSphere(k.location_point::geometry, ST_SetSRID(ST_MakePoint(?, ?), 4326)::geometry) / 1000 as distance_km',
          [longitude, latitude]
        )
      )
      .where('k.is_active', true)
      .where('cp.is_accepting_orders', true)
      .whereRaw(
        'ST_DWithin(k.location_point::geography, ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography, ?)',
        [longitude, latitude, radiusKm * 1000]
      )
      .whereRaw(
        'ST_DWithin(k.location_point::geography, ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography, k.delivery_radius_km * 1000)',
        [longitude, latitude]
      );

    if (trimmedSearch) {
      const pattern = `%${trimmedSearch}%`;
      query.andWhere((builder) => {
        builder
          .whereILike('k.name', pattern)
          .orWhereILike('k.description', pattern)
          .orWhereILike('cp.display_name', pattern);
      });
    }

    return query.orderBy('distance_km', 'asc');
  }

  async function findKitchenById(kitchenId) {
    const reviewSummary = db('reviews')
      .select('kitchen_id')
      .avg({ average_rating: 'chef_rating' })
      .count({ review_count: '*' })
      .groupBy('kitchen_id')
      .as('review_summary');

    return db('kitchens as k')
      .join('chef_profiles as cp', 'cp.id', 'k.chef_profile_id')
      .join('users as u', 'u.id', 'cp.user_id')
      .leftJoin(reviewSummary, 'review_summary.kitchen_id', 'k.id')
      .select(
        'k.id',
        'k.name',
        'k.slug',
        'k.description',
        'k.address_line_1',
        'k.base_delivery_fee_amount',
        'k.delivery_radius_km',
        'k.minimum_order_amount',
        'k.is_active',
        'cp.is_accepting_orders',
        'cp.display_name as chef_display_name',
        'cp.bio as chef_bio',
        'u.phone_number as chef_phone_number',
        'review_summary.average_rating',
        'review_summary.review_count'
      )
      .select(
        db.raw('ST_Y(k.location_point::geometry) as latitude'),
        db.raw('ST_X(k.location_point::geometry) as longitude')
      )
      .where('k.id', kitchenId)
      .first();
  }

  return {
    findChefProfileByUserId,
    findChefKitchenByUserId,
    upsertKitchenForChef,
    findNearbyKitchens,
    findKitchenById,
  };
}

module.exports = {
  buildPointRaw,
  createKitchensRepository,
};
