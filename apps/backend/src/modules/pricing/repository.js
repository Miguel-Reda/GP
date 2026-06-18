const { db: defaultDb } = require('../../db/connection');
const { roundMoney } = require('./money');

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function createPricingRepository({ db = defaultDb } = {}) {
  async function getCapacityDay(kitchenId, deliveryDate) {
    return db('chef_capacity_days')
      .where({
        kitchen_id: kitchenId,
        capacity_date: deliveryDate,
      })
      .first();
  }

  async function getCapacityDefault(kitchenId, deliveryDate) {
    return db('kitchen_capacity_defaults')
      .where({ kitchen_id: kitchenId })
      .andWhere('effective_start_date', '<=', deliveryDate)
      .orderBy('effective_start_date', 'desc')
      .first();
  }

  async function getPlacedQuantitiesForDate(kitchenId, deliveryDate) {
    return db('orders as o')
      .join('order_items as oi', 'oi.order_id', 'o.id')
      .select('oi.menu_item_id')
      .sum({ placed_quantity: 'oi.quantity' })
      .where('o.kitchen_id', kitchenId)
      .andWhere('o.delivery_date', deliveryDate)
      .whereNot('o.status', 'cancelled')
      .groupBy('oi.menu_item_id');
  }

  async function getPlacedOrderCountForDate(kitchenId, deliveryDate) {
    const row = await db('orders as o')
      .countDistinct({ placed_order_count: 'o.id' })
      .where('o.kitchen_id', kitchenId)
      .andWhere('o.delivery_date', deliveryDate)
      .whereNot('o.status', 'cancelled')
      .first();

    return Number(row?.placed_order_count || 0);
  }

  async function getAddressForUser(userId, addressId) {
    return db('consumer_addresses as ca')
      .join('consumer_profiles as cp', 'cp.id', 'ca.consumer_profile_id')
      .select(
        'ca.id',
        'ca.city',
        'ca.governorate',
        db.raw('ST_Y(ca.location_point::geometry) as latitude'),
        db.raw('ST_X(ca.location_point::geometry) as longitude')
      )
      .where('cp.user_id', userId)
      .andWhere('ca.id', addressId)
      .first();
  }

  async function getKitchen(kitchenId) {
    return db('kitchens')
      .select(
        'id',
        'delivery_radius_km',
        'base_delivery_fee_amount',
        db.raw('ST_Y(location_point::geometry) as latitude'),
        db.raw('ST_X(location_point::geometry) as longitude')
      )
      .where({ id: kitchenId })
      .first();
  }

  async function priceItems({ kitchenId, items }) {
    const menuItems = await db('menu_items')
      .select('id', 'name', 'price_amount')
      .where({ kitchen_id: kitchenId })
      .whereIn(
        'id',
        items.map((item) => item.menuItemId)
      );

    if (menuItems.length !== items.length) {
      throw createHttpError(400, 'One or more cart items are invalid');
    }

    const byId = new Map(menuItems.map((item) => [item.id, item]));
    const normalizedItems = items.map((item) => ({
      menuItemId: item.menuItemId,
      itemName: byId.get(item.menuItemId).name,
      unitPriceAmount: roundMoney(byId.get(item.menuItemId).price_amount),
      quantity: item.quantity,
    }));
    const subtotalAmount = normalizedItems.reduce(
      (sum, item) => sum + item.unitPriceAmount * item.quantity,
      0
    );

    return {
      items: normalizedItems,
      subtotalAmount: roundMoney(subtotalAmount),
    };
  }

  async function calculateDistanceKm({ kitchenId, addressId, userId }) {
    const [kitchen, address] = await Promise.all([
      getKitchen(kitchenId),
      getAddressForUser(userId, addressId),
    ]);

    if (!kitchen) {
      throw createHttpError(404, 'Kitchen was not found');
    }

    if (!address) {
      throw createHttpError(404, 'Address was not found');
    }

    const result = await db
      .select(
        db.raw(
          'ST_DistanceSphere(ST_SetSRID(ST_MakePoint(?, ?), 4326)::geometry, ST_SetSRID(ST_MakePoint(?, ?), 4326)::geometry) / 1000 as distance_km',
          [kitchen.longitude, kitchen.latitude, address.longitude, address.latitude]
        )
      )
      .first();

    return roundMoney(result.distance_km);
  }

  async function getDeliveryFeeAmount(distanceKm) {
    const tier = await db('delivery_fee_tiers')
      .where('is_active', true)
      .andWhere('min_distance_km', '<=', distanceKm)
      .andWhere((query) => {
        query.whereNull('max_distance_km').orWhere('max_distance_km', '>=', distanceKm);
      })
      .orderBy('sort_order', 'asc')
      .first();

    if (!tier) {
      throw createHttpError(400, 'Delivery is unavailable for this address');
    }

    return roundMoney(tier.fee_amount);
  }

  async function getPlatformFeeAmount() {
    const row = await db('platform_settings').first();
    return Number(row?.platform_fee_amount ?? 15);
  }

  return {
    getCapacityDay,
    getCapacityDefault,
    getPlacedQuantitiesForDate,
    getPlacedOrderCountForDate,
    getKitchen,
    priceItems,
    calculateDistanceKm,
    getDeliveryFeeAmount,
    getPlatformFeeAmount,
  };
}

module.exports = {
  createPricingRepository,
};
