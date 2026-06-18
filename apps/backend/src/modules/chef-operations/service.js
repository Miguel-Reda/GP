const { env } = require('../../config/env');
const { getDateKey } = require('./date-utils');
const { buildDeliveryBoard } = require('./delivery-board');
const { buildEarnings } = require('./earnings');
const { toFiniteNumber } = require('./location-utils');
const { buildPrepPlan } = require('./prep-plan');
const { createChefOperationsRepository } = require('./repository');
const { createShoppingListSuggester } = require('./shopping-list');

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function createChefOperationsService({
  repository = createChefOperationsRepository(),
  clock = () => new Date(),
  fetchImpl = globalThis.fetch?.bind(globalThis),
  openAiApiKey = env.openAiApiKey,
  shoppingListModel = env.openAiShoppingListModel,
} = {}) {
  const suggestShoppingList = createShoppingListSuggester({
    fetchImpl,
    openAiApiKey,
    shoppingListModel,
  });

  async function requireKitchen(userId) {
    const kitchen = await repository.findKitchenByChefUserId(userId);

    if (!kitchen) {
      throw createHttpError(404, 'Kitchen was not found');
    }

    return kitchen;
  }

  async function listOperationalOrders(userId) {
    const kitchen = await requireKitchen(userId);
    const orders = await repository.listChefOrders(kitchen.id);
    const items = await repository.listOrderItems(orders.map((order) => order.id));
    const itemsByOrder = new Map();

    for (const item of items) {
      if (!itemsByOrder.has(item.order_id)) {
        itemsByOrder.set(item.order_id, []);
      }

      itemsByOrder.get(item.order_id).push(item);
    }

    return {
      kitchen,
      orders: orders.map((order) => ({
        ...order,
        delivery_date:
          typeof order.delivery_date === 'string'
            ? order.delivery_date
            : getDateKey(new Date(order.delivery_date), 'UTC'),
        deliveryDistanceKm:
          order.delivery_distance_km === undefined || order.delivery_distance_km === null
            ? null
            : Number(order.delivery_distance_km),
        deliveryLatitude: toFiniteNumber(order.deliveryLatitude ?? order.delivery_latitude),
        deliveryLongitude: toFiniteNumber(order.deliveryLongitude ?? order.delivery_longitude),
        finalTotalAmount: Number(order.final_total_amount),
        subtotalAmount: Number(order.subtotal_amount),
        deliveryFeeAmount: Number(order.delivery_fee_amount),
        platformFeeAmount: Number(order.platform_fee_amount),
        items: itemsByOrder.get(order.id) || [],
      })),
    };
  }

  async function getDeliveryBoard({ userId }) {
    const { kitchen, orders } = await listOperationalOrders(userId);
    return buildDeliveryBoard({ kitchen, orders });
  }

  async function getEarnings({ userId, period }) {
    const { orders } = await listOperationalOrders(userId);
    return buildEarnings({ orders, period, clock });
  }

  async function getPrepPlan({ userId }) {
    const { kitchen, orders } = await listOperationalOrders(userId);
    return buildPrepPlan({ kitchen, orders, clock, suggestShoppingList });
  }

  return {
    getDeliveryBoard,
    getEarnings,
    getPrepPlan,
  };
}

module.exports = {
  createChefOperationsRepository,
  createChefOperationsService,
};
