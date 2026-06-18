const { createKitchensRepository } = require('./repository');

const {
  buildFallbackRating,
  buildKitchenImageUrl,
} = require('../consumer-profiles/presenter');

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function mapKitchenSummary(record) {
  return {
    id: record.id,
    kitchenId: record.id,
    name: record.name,
    kitchenName: record.name,
    slug: record.slug,
    description: record.description || null,
    deliveryRadiusKm: Number(record.delivery_radius_km),
    minimumOrderAmount: Number(record.minimum_order_amount),
    baseDeliveryFee:
      record.base_delivery_fee_amount === undefined || record.base_delivery_fee_amount === null
        ? Number(record.minimum_order_amount)
        : Number(record.base_delivery_fee_amount),
    addressLine1: record.address_line_1 || null,
    isActive: Boolean(record.is_active),
    isAcceptingOrders: Boolean(record.is_accepting_orders),
    chefDisplayName: record.chef_display_name,
    chefPhoneNumber: record.chef_phone_number || null,
    averageRating:
      record.average_rating === undefined || record.average_rating === null
        ? buildFallbackRating(record.id)
        : Math.round(Number(record.average_rating) * 10) / 10,
    reviewCount: Number(record.review_count || 0),
    imageUrl: buildKitchenImageUrl(record.id),
    ...(record.distance_km !== undefined ? { distanceKm: Number(record.distance_km) } : {}),
  };
}

function mapKitchenDetail(record) {
  return {
    ...mapKitchenSummary(record),
    chef: {
      displayName: record.chef_display_name,
      bio: record.chef_bio || null,
      phoneNumber: record.chef_phone_number || null,
    },
    latitude: Number(record.latitude),
    longitude: Number(record.longitude),
  };
}

function createKitchensService({ repository = createKitchensRepository() } = {}) {
  async function listNearby({ latitude, longitude, radiusKm, search }) {
    const kitchens = await repository.findNearbyKitchens({
      latitude,
      longitude,
      radiusKm,
      search,
    });

    return {
      kitchens: kitchens.map(mapKitchenSummary),
    };
  }

  async function getKitchenById({ kitchenId }) {
    const kitchen = await repository.findKitchenById(kitchenId);

    if (!kitchen) {
      throw createHttpError(404, 'Kitchen was not found');
    }

    return mapKitchenDetail(kitchen);
  }

  async function setupKitchen({ userId, payload }) {
    const kitchen = await repository.upsertKitchenForChef({
      userId,
      payload,
    });

    if (!kitchen) {
      throw createHttpError(404, 'Chef profile was not found');
    }

    return mapKitchenDetail(kitchen);
  }

  async function getChefKitchen({ userId }) {
    const kitchen = await repository.findChefKitchenByUserId(userId);

    if (!kitchen) {
      throw createHttpError(404, 'Kitchen was not found');
    }

    return mapKitchenDetail(kitchen);
  }

  return {
    listNearby,
    getKitchenById,
    setupKitchen,
    getChefKitchen,
  };
}

module.exports = {
  createKitchensService,
};
