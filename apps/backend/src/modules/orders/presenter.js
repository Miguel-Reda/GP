const {
  buildKitchenImageUrl,
  buildDishImageUrl,
  buildOrderSummary,
  buildStatusTone,
} = require('../consumer-profiles/presenter');

function buildChefItemsSummary(items) {
  return items.slice(0, 2).map((item) => {
    const base = `${Number(item.quantity)}x ${item.item_name}`;
    return item.note ? `${base} · ${item.note}` : base;
  });
}

function mapConsumerOrder(order) {
  return {
    id: order.id,
    status: order.status,
    statusTone: buildStatusTone(order.status),
    deliveryDate: order.delivery_date,
    placedAt: new Date(order.placed_at).toISOString(),
    finalTotalAmount: Number(order.final_total_amount),
    currency: order.currency,
    kitchenId: order.kitchen_id,
    kitchenName: order.kitchen_name,
    chefDisplayName: order.chef_display_name,
    summary: buildOrderSummary(order.primary_item_name, Number(order.item_count || 0)),
    imageUrl: buildKitchenImageUrl(order.kitchen_id, 1),
  };
}

function mapChefOrder(order, items) {
  return {
    items: items.map((item) => ({
      menuItemId: item.menu_item_id,
      name: item.item_name,
      quantity: Number(item.quantity),
      note: item.note || null,
      imageUrl: item.image_url || buildDishImageUrl(item.menu_item_id),
    })),
    id: order.id,
    consumerName: order.consumer_display_name,
    consumerPhoneNumber: order.consumer_phone_number || null,
    status: order.status,
    deliveryDate:
      typeof order.delivery_date === 'string'
        ? order.delivery_date.slice(0, 10)
        : new Date(order.delivery_date).toISOString().slice(0, 10),
    deliveryAddressLine1: order.address_line_1,
    deliveryDistanceKm:
      order.delivery_distance_km === undefined || order.delivery_distance_km === null
        ? null
        : Number(order.delivery_distance_km),
    itemsSummary: buildChefItemsSummary(items),
    note: order.delivery_notes || null,
    totalAmount: Number(order.final_total_amount),
  };
}

function mapChefOrderDetail(detail) {
  return {
    ...detail,
    items: detail.items.map((item) => ({
      id: item.menuItemId,
      name: item.itemName,
      quantity: item.quantity,
      totalAmount: item.lineTotalAmount,
      note: item.note || null,
      imageUrl: item.imageUrl || null,
    })),
  };
}

module.exports = {
  mapChefOrder,
  mapChefOrderDetail,
  mapConsumerOrder,
};
