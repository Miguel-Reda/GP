const crypto = require('node:crypto');
const { buildDishImageUrl } = require('../consumer-profiles/presenter');
const { normalizePerDishLimits } = require('./per-dish-limits');
const { normalizeCapacityDate } = require('./date-utils');

function mapCapacityDay(record) {
  return {
    id: record.id,
    capacityDate: normalizeCapacityDate(record.capacity_date),
    maxOrders: Number(record.max_orders),
    reservedOrders: Number(record.reserved_orders),
    isClosed: Boolean(record.is_closed),
    orderCutoffTime: record.order_cutoff_time ? String(record.order_cutoff_time).slice(0, 5) : '23:00',
    perDishLimits: normalizePerDishLimits(record.per_dish_limits),
  };
}

function buildSyntheticDayId(kitchenId, capacityDate) {
  const hash = crypto.createHash('md5').update(`${kitchenId}:${capacityDate}`).digest('hex');
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-${hash.slice(12, 16)}-${hash.slice(16, 20)}-${hash.slice(20, 32)}`;
}

function buildMenuItemLimit({ item, capacityDate, placedByDateItem, dayOverrides, defaultLimits, hasDayOverrides }) {
  const placedCount = placedByDateItem.get(`${capacityDate}:${item.id}`) || 0;
  const limit = hasDayOverrides
    ? (dayOverrides.has(item.id) ? dayOverrides.get(item.id) : 99)
    : (defaultLimits.has(item.id) ? defaultLimits.get(item.id) : 99);

  return {
    menuItemId: item.id,
    name: item.name,
    imageUrl: item.image_url || buildDishImageUrl(item.id),
    limit,
    placedCount,
    isPaused: limit <= placedCount,
  };
}

module.exports = {
  buildMenuItemLimit,
  buildSyntheticDayId,
  mapCapacityDay,
};
