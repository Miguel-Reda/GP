const { env } = require('../../config/env');
const { db: defaultDb } = require('../../db/connection');
const { normalizePerDishLimits } = require('../capacity/per-dish-limits');
const { getCairoDateTimeParts, getPreviousDateKey } = require('./date-utils');
const { roundMoney, sumQuoteItems } = require('./money');
const { buildQuoteHash } = require('./quote-hash');
const { createPricingRepository } = require('./repository');
const { calculateSmartDeliveryFeeAmount } = require('./smart-delivery-fees');

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function createPricingService({
  db = defaultDb,
  repository = createPricingRepository({ db }),
  quoteTtlSeconds = env.pricingQuoteTtlSeconds,
  clock = () => new Date(),
  priceItems: priceItemsOverride,
  getKitchen: getKitchenOverride,
  calculateDistanceKm: calculateDistanceKmOverride,
  getDeliveryFeeAmount: getDeliveryFeeAmountOverride,
  getPlatformFeeAmount: getPlatformFeeAmountOverride,
} = {}) {
  async function quote({ userId, payload }) {
    const priced = await (priceItemsOverride || repository.priceItems)({
      kitchenId: payload.kitchenId,
      items: payload.items,
    });
    const kitchen = await (getKitchenOverride || repository.getKitchen)(payload.kitchenId);
    const [capacity, capacityDefault] = await Promise.all([
      repository.getCapacityDay(payload.kitchenId, payload.deliveryDate),
      repository.getCapacityDefault(payload.kitchenId, payload.deliveryDate),
    ]);

    if (!kitchen) {
      throw createHttpError(404, 'Kitchen was not found');
    }

    const dayLimits = normalizePerDishLimits(capacity?.per_dish_limits);
    const defaultLimits = normalizePerDishLimits(capacityDefault?.per_dish_limits);
    const hasDayOverrides = dayLimits.length > 0;
    const effectiveLimits = hasDayOverrides ? dayLimits : defaultLimits;
    const effectiveOrderCapacity = Number(capacity?.max_orders ?? capacityDefault?.max_orders ?? 0) || null;
    const effectiveItemCapacity =
      effectiveLimits.length > 0
        ? effectiveLimits.reduce((sum, item) => sum + Number(item.limit || 0), 0)
        : effectiveOrderCapacity;
    const effectiveIsClosed = hasDayOverrides
      ? Boolean(capacity?.is_closed)
      : effectiveItemCapacity !== null
        ? effectiveItemCapacity === 0
        : Boolean(capacity?.is_closed);

    if (effectiveIsClosed) {
      throw createHttpError(409, 'This kitchen is not accepting orders for the selected day');
    }

    let quoteItems = priced.items.map((item) => ({
      menuItemId: item.menuItemId,
      itemName: item.itemName,
      unitPriceAmount: item.unitPriceAmount,
      requestedQuantity: Number(item.quantity),
      availableQuantity: Number(item.quantity),
      isSoldOut: false,
    }));

    if (capacity || capacityDefault) {
      const { dateKey, timeKey } = getCairoDateTimeParts(clock());
      const cutoffDateKey = getPreviousDateKey(payload.deliveryDate);
      const cutoffSource = hasDayOverrides
        ? capacity?.order_cutoff_time
        : capacityDefault?.order_cutoff_time || capacity?.order_cutoff_time || '23:00:00';
      const cutoffTime = String(cutoffSource || '23:00:00').slice(0, 5);

      if (dateKey > cutoffDateKey || (dateKey === cutoffDateKey && timeKey > cutoffTime)) {
        throw createHttpError(409, 'Orders for this day are closed');
      }

      const overrides = new Map(
        effectiveLimits
          .filter((item) => item && typeof item.menuItemId === 'string')
          .map((item) => [item.menuItemId, Number(item.limit || 0)])
      );
      const placedRows = await repository.getPlacedQuantitiesForDate(payload.kitchenId, payload.deliveryDate);
      const placedByItemId = new Map(
        placedRows.map((row) => [row.menu_item_id, Number(row.placed_quantity || 0)])
      );

      quoteItems = quoteItems.map((item) => {
        const limit = overrides.has(item.menuItemId) ? overrides.get(item.menuItemId) : 99;
        const placedCount = placedByItemId.get(item.menuItemId) || 0;
        const isSoldOut = placedCount + Number(item.requestedQuantity) > limit;
        return {
          ...item,
          availableQuantity: isSoldOut ? 0 : item.requestedQuantity,
          isSoldOut,
        };
      });
    }

    const availableItems = quoteItems.filter((item) => item.availableQuantity > 0);
    const availableSubtotalAmount = sumQuoteItems(quoteItems);
    const canPlaceOrder = availableItems.length > 0;

    const distanceKm = await (calculateDistanceKmOverride || repository.calculateDistanceKm)({
      userId,
      kitchenId: payload.kitchenId,
      addressId: payload.consumerAddressId,
    });

    if (Number(kitchen.deliveryRadiusKm ?? kitchen.delivery_radius_km) < distanceKm) {
      throw createHttpError(400, 'Delivery is unavailable for this address');
    }

    let deliveryFeeAmount = 0;

    if (canPlaceOrder) {
      const baseDeliveryFeeAmount = Number(kitchen.baseDeliveryFeeAmount ?? kitchen.base_delivery_fee_amount ?? 0);
      if (baseDeliveryFeeAmount > 0) {
        const placedOrderCount = await repository.getPlacedOrderCountForDate(payload.kitchenId, payload.deliveryDate);
        deliveryFeeAmount = calculateSmartDeliveryFeeAmount({
          baseDeliveryFeeAmount,
          deliveryRadiusKm: Number(kitchen.deliveryRadiusKm ?? kitchen.delivery_radius_km),
          distanceKm,
          demandOrderCount: placedOrderCount,
          demandCapacity: effectiveOrderCapacity || 20,
        });
      } else {
        deliveryFeeAmount = await (getDeliveryFeeAmountOverride || repository.getDeliveryFeeAmount)(distanceKm);
      }
    }
    const platformFeeAmount = canPlaceOrder ? await (getPlatformFeeAmountOverride || repository.getPlatformFeeAmount)() : 0;
    const platformFee = canPlaceOrder ? roundMoney(platformFeeAmount) : 0;
    const finalTotalAmount = roundMoney(availableSubtotalAmount + deliveryFeeAmount + platformFee);
    const calculatedAt = clock();
    const expiresAt = new Date(calculatedAt.getTime() + quoteTtlSeconds * 1000);

    return {
      quoteHash: buildQuoteHash({
        kitchenId: payload.kitchenId,
        addressId: payload.consumerAddressId,
        cartVersion: payload.cartVersion,
        deliveryDate: payload.deliveryDate,
        subtotalAmount: availableSubtotalAmount,
        deliveryFeeAmount,
        platformFee,
      }),
      pricingVersion: 1,
      orderWindowOpen: true,
      canPlaceOrder,
      subtotalAmount: availableSubtotalAmount,
      deliveryFeeAmount,
      platformFeeAmount: platformFee,
      finalTotalAmount,
      currency: 'EGP',
      distanceKm,
      estimatedDeliveryMinutes: Math.max(30, Math.round(distanceKm * 8 + 20)),
      degraded: false,
      calculatedAt: calculatedAt.toISOString(),
      expiresAt: expiresAt.toISOString(),
      items: quoteItems,
    };
  }

  return {
    quote,
    buildQuoteHash,
    priceItems: repository.priceItems,
    calculateDistanceKm: repository.calculateDistanceKm,
    getDeliveryFeeAmount: repository.getDeliveryFeeAmount,
    getPlatformFeeAmount: repository.getPlatformFeeAmount,
  };
}

module.exports = {
  createPricingService,
  createPricingRepository,
  calculateSmartDeliveryFeeAmount,
  roundMoney,
};
