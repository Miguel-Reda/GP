const { buildDishImageUrl } = require('../consumer-profiles/presenter');
const { addDaysToDateKey, getDateKey, roundMoney } = require('./date-utils');

function buildEarnings({ orders, period, clock }) {
  const now = clock();
  const latestDateKey = [...orders]
    .map((order) => order.delivery_date)
    .sort()
    .at(-1);

  const buildIncludedOrders = (anchorTodayKey) => {
    const monthPrefix = anchorTodayKey.slice(0, 7);
    const weekKeys = new Set(
      Array.from({ length: 7 }, (_, index) => addDaysToDateKey(anchorTodayKey, -index))
    );

    return orders.filter((order) => {
      if (order.status === 'cancelled') {
        return false;
      }

      if (period === 'today') {
        return order.delivery_date === anchorTodayKey;
      }

      if (period === 'week') {
        return weekKeys.has(order.delivery_date);
      }

      return order.delivery_date.startsWith(monthPrefix);
    });
  };

  let includedOrders = buildIncludedOrders(getDateKey(now));
  if (includedOrders.length === 0 && latestDateKey) {
    includedOrders = buildIncludedOrders(latestDateKey);
  }

  const deliveredOrders = includedOrders.filter((order) => order.status === 'delivered');
  const effectiveDeliveredOrders =
    deliveredOrders.length > 0
      ? deliveredOrders
      : latestDateKey
        ? buildIncludedOrders(latestDateKey).filter((order) => order.status === 'delivered')
        : [];
  const deliveredOrderIds = new Set(effectiveDeliveredOrders.map((order) => order.id));
  const grossSalesAmount = roundMoney(effectiveDeliveredOrders.reduce((sum, order) => sum + order.finalTotalAmount, 0));
  const platformFeeAmount = roundMoney(
    effectiveDeliveredOrders.reduce((sum, order) => sum + order.platformFeeAmount, 0)
  );
  const deliverySupportAmount = roundMoney(
    effectiveDeliveredOrders.reduce((sum, order) => sum + order.deliveryFeeAmount, 0)
  );
  const netProfitAmount = roundMoney(grossSalesAmount - platformFeeAmount - deliverySupportAmount);

  const dishesByMenuItemId = new Map();
  for (const order of includedOrders) {
    if (order.status === 'cancelled') {
      continue;
    }

    for (const item of order.items) {
      if (!item.menu_item_id) {
        continue;
      }

      if (!dishesByMenuItemId.has(item.menu_item_id)) {
        dishesByMenuItemId.set(item.menu_item_id, {
          menuItemId: item.menu_item_id,
          name: item.item_name,
          placedCount: 0,
          deliveredCount: 0,
          revenueAmount: 0,
          imageUrl: buildDishImageUrl(item.menu_item_id),
        });
      }

      const row = dishesByMenuItemId.get(item.menu_item_id);
      row.placedCount += Number(item.quantity);

      if (deliveredOrderIds.has(order.id)) {
        row.deliveredCount += Number(item.quantity);
        row.revenueAmount = roundMoney(row.revenueAmount + Number(item.line_total_amount));
      }
    }
  }

  return {
    period,
    netProfitAmount,
    grossSalesAmount,
    platformFeeAmount,
    deliverySupportAmount,
    ordersCount: effectiveDeliveredOrders.length,
    averageOrderAmount:
      effectiveDeliveredOrders.length > 0 ? roundMoney(grossSalesAmount / effectiveDeliveredOrders.length) : 0,
    currency: 'EGP',
    dishes: Array.from(dishesByMenuItemId.values()).sort((left, right) => right.revenueAmount - left.revenueAmount),
  };
}

module.exports = {
  buildEarnings,
};
