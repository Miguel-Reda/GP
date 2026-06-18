const { db: defaultDb } = require('../../db/connection');

function createChefOperationsRepository({ db = defaultDb } = {}) {
  return {
    async findKitchenByChefUserId(userId) {
      return db('kitchens as k')
        .join('chef_profiles as cp', 'cp.id', 'k.chef_profile_id')
        .select(
          'k.id',
          'k.name',
          db.raw('ST_Y(k.location_point::geometry) as latitude'),
          db.raw('ST_X(k.location_point::geometry) as longitude')
        )
        .where('cp.user_id', userId)
        .first();
    },

    async listChefOrders(kitchenId) {
      return db('orders as o')
        .join('consumer_profiles as consumer_cp', 'consumer_cp.user_id', 'o.consumer_user_id')
        .join('consumer_addresses as ca', 'ca.id', 'o.consumer_address_id')
        .join('kitchens as k', 'k.id', 'o.kitchen_id')
        .select(
          'o.id',
          'o.status',
          'o.delivery_date',
          'o.placed_at',
          'o.delivered_at',
          'o.final_total_amount',
          'o.subtotal_amount',
          'o.delivery_fee_amount',
          'o.platform_fee_amount',
          'o.currency',
          'o.consumer_user_id',
          'consumer_cp.display_name as consumer_display_name',
          'ca.address_line_1',
          'ca.delivery_notes',
          db.raw('ST_Y(ca.location_point::geometry) as delivery_latitude'),
          db.raw('ST_X(ca.location_point::geometry) as delivery_longitude'),
          db.raw('ST_DistanceSphere(k.location_point, ca.location_point) / 1000.0 as delivery_distance_km')
        )
        .where('o.kitchen_id', kitchenId)
        .orderBy([{ column: 'o.delivery_date', order: 'asc' }, { column: 'o.placed_at', order: 'desc' }]);
    },

    async listOrderItems(orderIds) {
      if (orderIds.length === 0) {
        return [];
      }

      return db('order_items')
        .select('order_id', 'menu_item_id', 'item_name', 'quantity', 'line_total_amount')
        .whereIn('order_id', orderIds)
        .orderBy('created_at', 'asc');
    },
  };
}

module.exports = {
  createChefOperationsRepository,
};
