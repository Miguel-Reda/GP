const { normalizePerDishLimits } = require('../capacity/per-dish-limits');

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function assertCapacityAvailable({ repository, kitchenId, deliveryDate, items, trx }) {
  const [capacity, capacityDefault] = await Promise.all([
    repository.getCapacityDay(kitchenId, deliveryDate, trx),
    repository.getActiveCapacityDefault(kitchenId, deliveryDate, trx),
  ]);
  const dayLimits = normalizePerDishLimits(capacity?.per_dish_limits);
  const defaultLimits = normalizePerDishLimits(capacityDefault?.per_dish_limits);
  const hasDayOverrides = dayLimits.length > 0;
  const effectiveLimits = hasDayOverrides ? dayLimits : defaultLimits;
  const effectiveMaxOrders = hasDayOverrides
    ? Number(capacity?.max_orders || 0)
    : effectiveLimits.length > 0
      ? effectiveLimits.reduce((sum, item) => sum + Number(item.limit || 0), 0)
      : capacity
        ? Number(capacity.max_orders || 0)
        : null;
  const effectiveIsClosed = hasDayOverrides
    ? Boolean(capacity?.is_closed)
    : effectiveLimits.length > 0
      ? effectiveMaxOrders === 0
      : Boolean(capacity?.is_closed);
  const reservedPortions = Number(capacity?.reserved_orders || 0);
  const requestedPortions = items.reduce((sum, item) => sum + Number(item.quantity), 0);

  if (effectiveIsClosed || (effectiveMaxOrders !== null && reservedPortions + requestedPortions > effectiveMaxOrders)) {
    throw createHttpError(409, 'Kitchen capacity is full for the selected delivery date');
  }

  if (effectiveLimits.length > 0) {
    const overrides = new Map(
      effectiveLimits
        .filter((item) => item && typeof item.menuItemId === 'string')
        .map((item) => [item.menuItemId, Number(item.limit || 0)])
    );
    const placedItems = await repository.findPlacedQuantitiesForDate(kitchenId, deliveryDate, trx);
    const placedByItemId = new Map(
      placedItems.map((item) => [item.menu_item_id, Number(item.placed_quantity || 0)])
    );

    for (const item of items) {
      const limit = overrides.has(item.menuItemId) ? overrides.get(item.menuItemId) : 99;
      const placedCount = placedByItemId.get(item.menuItemId) || 0;

      if (placedCount + Number(item.quantity) > limit) {
        throw createHttpError(409, `${item.itemName} is sold out for the selected day`);
      }
    }
  }

  return { requestedPortions };
}

async function releaseCapacityReservationForCancellation({ repository, order, trx }) {
  const capacity = await repository.getCapacityDay(order.kitchen_id, order.delivery_date, trx);
  const orderItems = await repository.findOrderItems(order.id, trx);
  const reservedPortionsDelta = orderItems.reduce(
    (sum, item) => sum + Number(item.quantity || 0),
    0
  );

  if (capacity && Number(capacity.reserved_orders) > 0) {
    await repository.upsertCapacityReservation(
      {
        kitchenId: order.kitchen_id,
        deliveryDate: order.delivery_date,
        incrementBy: -reservedPortionsDelta,
      },
      trx
    );
  }
}

module.exports = {
  assertCapacityAvailable,
  releaseCapacityReservationForCancellation,
};
