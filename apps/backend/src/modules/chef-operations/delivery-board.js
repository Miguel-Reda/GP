const { orderByShortestDeliveryPath } = require('./route-optimizer');

function buildItemsSummary(items) {
  return items
    .slice()
    .sort((left, right) => Number(right.quantity) - Number(left.quantity))
    .slice(0, 2)
    .map((item) => `${item.item_name} x${Number(item.quantity)}`);
}

function buildDeliveryBoard({ kitchen, orders }) {
  const visibleOrders = orders.filter((order) => order.status !== 'cancelled');
  const routeOrders = orderByShortestDeliveryPath(
    visibleOrders.filter((order) => ['confirmed', 'preparing', 'out_for_delivery'].includes(order.status)),
    kitchen
  );
  const deliveredOrders = visibleOrders
    .filter((order) => order.status === 'delivered')
    .sort((left, right) => new Date(right.delivered_at || 0) - new Date(left.delivered_at || 0));
  const visibleOrdersInRouteOrder = [...routeOrders, ...deliveredOrders];
  const nextStop = routeOrders[0] || null;

  return {
    nextStopName: nextStop?.consumer_display_name || null,
    nextStopDistanceKm: nextStop?.deliveryDistanceKm ?? null,
    readyCount: routeOrders.length,
    deliveredCount: deliveredOrders.length,
    orders: visibleOrdersInRouteOrder.map((order) => ({
      id: order.id,
      consumerName: order.consumer_display_name,
      status: order.status,
      deliveryAddressLine1: order.address_line_1,
      deliveryDistanceKm: order.deliveryDistanceKm,
      itemsSummary: buildItemsSummary(order.items),
      note: order.delivery_notes || null,
      totalAmount: order.finalTotalAmount,
      deliveryDate: order.delivery_date,
    })),
  };
}

module.exports = {
  buildDeliveryBoard,
};
