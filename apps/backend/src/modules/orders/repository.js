const { db: defaultDb } = require('../../db/connection');
const { buildDishImageUrl } = require('../consumer-profiles/presenter');

function mapOrder(record, items = []) {
  return {
    id: record.id,
    consumerUserId: record.consumer_user_id,
    kitchenId: record.kitchen_id,
    consumerAddressId: record.consumer_address_id,
    cartSnapshotId: record.cart_snapshot_id,
    status: record.status,
    codSettlementStatus: record.cod_settlement_status,
    subtotalAmount: Number(record.subtotal_amount),
    deliveryFeeAmount: Number(record.delivery_fee_amount),
    platformFeeAmount: Number(record.platform_fee_amount),
    finalTotalAmount: Number(record.final_total_amount),
    currency: record.currency,
    deliveryDate: record.delivery_date,
    quoteHash: record.quote_hash,
    placedAt: new Date(record.placed_at).toISOString(),
    deliveredAt: record.delivered_at ? new Date(record.delivered_at).toISOString() : null,
    cancelledAt: record.cancelled_at ? new Date(record.cancelled_at).toISOString() : null,
    cancellationReason: record.cancellation_reason || null,
    items: items.map((item) => ({
      menuItemId: item.menu_item_id,
      itemName: item.item_name,
      unitPriceAmount: Number(item.unit_price_amount),
      quantity: Number(item.quantity),
      lineTotalAmount: Number(item.line_total_amount),
      note: item.note || null,
      imageUrl: item.image_url || buildDishImageUrl(item.menu_item_id || item.item_name),
    })),
  };
}

function createOrdersRepository({ db = defaultDb } = {}) {
  async function withTransaction(work) {
    return db.transaction((trx) => work(trx));
  }

  async function getCartSnapshot(userId, trx = db) {
    return trx('cart_snapshots').where({ consumer_user_id: userId }).first();
  }

  async function countKitchens(trx = db) {
    const result = await trx('kitchens').count({ total: '*' }).first();
    return Number(result?.total || 0);
  }

  async function getAddressForUser(userId, addressId, trx = db) {
    return trx('consumer_addresses as ca')
      .join('consumer_profiles as cp', 'cp.id', 'ca.consumer_profile_id')
      .select('ca.*')
      .where('cp.user_id', userId)
      .andWhere('ca.id', addressId)
      .first();
  }

  async function findIdempotencyKey({ userId, endpointName, requestKey }, trx = db) {
    return trx('idempotency_keys')
      .where({
        consumer_user_id: userId,
        endpoint_name: endpointName,
        request_key: requestKey,
      })
      .first();
  }

  async function insertIdempotencyKey({ userId, endpointName, requestKey, orderId, expiresAt }, trx = db) {
    await trx('idempotency_keys').insert({
      consumer_user_id: userId,
      endpoint_name: endpointName,
      request_key: requestKey,
      order_id: orderId,
      expires_at: expiresAt,
      used_at: trx.fn.now(),
    });
  }

  async function getCapacityDay(kitchenId, deliveryDate, trx = db) {
    return trx('chef_capacity_days')
      .where({
        kitchen_id: kitchenId,
        capacity_date: deliveryDate,
      })
      .first();
  }

  async function getActiveCapacityDefault(kitchenId, deliveryDate, trx = db) {
    return trx('kitchen_capacity_defaults')
      .where({ kitchen_id: kitchenId })
      .andWhere('effective_start_date', '<=', deliveryDate)
      .orderBy('effective_start_date', 'desc')
      .first();
  }

  async function upsertCapacityReservation({ kitchenId, deliveryDate, incrementBy }, trx = db) {
    const existing = await getCapacityDay(kitchenId, deliveryDate, trx);

    if (existing) {
      const reservedOrders = Number(existing.reserved_orders) + incrementBy;
      await trx('chef_capacity_days')
        .where({ id: existing.id })
        .update({
          reserved_orders: reservedOrders,
          updated_at: trx.fn.now(),
        });
      return {
        ...existing,
        reserved_orders: reservedOrders,
      };
    }

    const [created] = await trx('chef_capacity_days')
      .insert({
        kitchen_id: kitchenId,
        capacity_date: deliveryDate,
        max_orders: 999,
        reserved_orders: incrementBy,
        is_closed: false,
        order_cutoff_time: '23:00:00',
        per_dish_limits: JSON.stringify([]),
      })
      .returning('*');

    return created;
  }

  async function insertOrder(orderData, trx = db) {
    const [order] = await trx('orders').insert(orderData).returning('*');
    return order;
  }

  async function insertOrderItems(items, trx = db) {
    if (items.length === 0) {
      return [];
    }

    return trx('order_items').insert(items).returning('*');
  }

  async function insertOrderStatusEvent(event, trx = db) {
    const [created] = await trx('order_status_events').insert(event).returning('*');
    return created;
  }

  async function deleteCartSnapshot(userId, trx = db) {
    await trx('cart_snapshots').where({ consumer_user_id: userId }).del();
  }

  async function findOrderItems(orderId, trx = db) {
    return trx('order_items as oi')
      .leftJoin('menu_items as mi', 'mi.id', 'oi.menu_item_id')
      .select('oi.*', 'mi.image_url')
      .where({ order_id: orderId })
      .orderBy('oi.created_at', 'asc');
  }

  async function findPlacedQuantitiesForDate(kitchenId, deliveryDate, trx = db) {
    return trx('orders as o')
      .join('order_items as oi', 'oi.order_id', 'o.id')
      .select('oi.menu_item_id')
      .sum({ placed_quantity: 'oi.quantity' })
      .where('o.kitchen_id', kitchenId)
      .andWhere('o.delivery_date', deliveryDate)
      .whereNot('o.status', 'cancelled')
      .groupBy('oi.menu_item_id');
  }

  async function findOrderStatusEvents(orderId, trx = db) {
    return trx('order_status_events').where({ order_id: orderId }).orderBy('occurred_at', 'asc');
  }

  async function findOrderById(orderId, trx = db) {
    return trx('orders').where({ id: orderId }).first();
  }

  async function findConsumerOrderById(userId, orderId, trx = db) {
    return trx('orders').where({ id: orderId, consumer_user_id: userId }).first();
  }

  async function findChefOrderById(userId, orderId, trx = db) {
    return trx('orders as o')
      .join('kitchens as k', 'k.id', 'o.kitchen_id')
      .join('chef_profiles as cp', 'cp.id', 'k.chef_profile_id')
      .select('o.*')
      .where('cp.user_id', userId)
      .andWhere('o.id', orderId)
      .first();
  }

  async function findKitchenChefUserId(kitchenId, trx = db) {
    const record = await trx('kitchens as k')
      .join('chef_profiles as cp', 'cp.id', 'k.chef_profile_id')
      .select('cp.user_id')
      .where('k.id', kitchenId)
      .first();

    return record ? record.user_id : null;
  }

  async function updateOrder(orderId, updates, trx = db) {
    const [order] = await trx('orders')
      .where({ id: orderId })
      .update(
        {
          ...updates,
          updated_at: trx.fn.now(),
        },
        ['*']
      );
    return order;
  }

  async function listConsumerOrders(userId, trx = db) {
    return trx('orders as o')
      .join('kitchens as k', 'k.id', 'o.kitchen_id')
      .join('chef_profiles as cp', 'cp.id', 'k.chef_profile_id')
      .leftJoin('order_items as oi', 'oi.order_id', 'o.id')
      .select(
        'o.id',
        'o.status',
        'o.delivery_date',
        'o.placed_at',
        'o.final_total_amount',
        'o.currency',
        'o.kitchen_id',
        'k.name as kitchen_name',
        'cp.display_name as chef_display_name',
        trx.raw('min(oi.item_name) as primary_item_name'),
        trx.raw('count(oi.id) as item_count')
      )
      .where('o.consumer_user_id', userId)
      .groupBy(
        'o.id',
        'o.status',
        'o.delivery_date',
        'o.placed_at',
        'o.final_total_amount',
        'o.currency',
        'o.kitchen_id',
        'k.name',
        'cp.display_name'
      )
      .orderBy('o.placed_at', 'desc');
  }

  async function listChefOrders(userId, trx = db) {
    return trx('orders as o')
      .join('kitchens as k', 'k.id', 'o.kitchen_id')
      .join('chef_profiles as owner_cp', 'owner_cp.id', 'k.chef_profile_id')
      .join('consumer_profiles as consumer_cp', 'consumer_cp.user_id', 'o.consumer_user_id')
      .join('users as consumer_user', 'consumer_user.id', 'o.consumer_user_id')
      .join('consumer_addresses as ca', 'ca.id', 'o.consumer_address_id')
      .select(
        'o.id',
        'o.status',
        'o.delivery_date',
        'o.placed_at',
        'o.final_total_amount',
        'o.currency',
        'o.consumer_user_id',
        'consumer_cp.display_name as consumer_display_name',
        'consumer_user.phone_number as consumer_phone_number',
        'ca.address_line_1',
        'ca.delivery_notes',
        trx.raw('ST_DistanceSphere(k.location_point, ca.location_point) / 1000.0 as delivery_distance_km')
      )
      .where('owner_cp.user_id', userId)
      .orderBy('o.placed_at', 'desc');
  }

  async function getOrderWithItems(orderId, trx = db) {
    const order = await trx('orders as o')
      .join('kitchens as k', 'k.id', 'o.kitchen_id')
      .join('chef_profiles as chef_cp', 'chef_cp.id', 'k.chef_profile_id')
      .join('users as chef_user', 'chef_user.id', 'chef_cp.user_id')
      .join('consumer_profiles as consumer_cp', 'consumer_cp.user_id', 'o.consumer_user_id')
      .join('users as consumer_user', 'consumer_user.id', 'o.consumer_user_id')
      .join('consumer_addresses as ca', 'ca.id', 'o.consumer_address_id')
      .leftJoin('reviews as r', 'r.order_id', 'o.id')
      .select(
        'o.*',
        'r.id as review_id',
        'k.name as kitchen_name',
        'chef_cp.display_name as chef_display_name',
        'chef_user.phone_number as chef_phone_number',
        'consumer_cp.display_name as consumer_display_name',
        'consumer_user.phone_number as consumer_phone_number',
        'ca.label as address_label',
        'ca.recipient_name as address_recipient_name',
        'ca.address_line_1',
        'ca.address_line_2',
        'ca.city',
        'ca.governorate',
        'ca.postal_code',
        'ca.delivery_notes',
        trx.raw('ST_Y(ca.location_point::geometry) as delivery_latitude'),
        trx.raw('ST_X(ca.location_point::geometry) as delivery_longitude'),
        trx.raw('ST_DistanceSphere(k.location_point, ca.location_point) / 1000.0 as delivery_distance_km')
      )
      .where('o.id', orderId)
      .first();

    if (!order) {
      return null;
    }

    const items = await findOrderItems(orderId, trx);
    const statusEvents = await findOrderStatusEvents(orderId, trx);

    return {
      ...mapOrder(order, items),
      consumerName: order.consumer_display_name,
      consumerPhoneNumber: order.consumer_phone_number || null,
      kitchenName: order.kitchen_name,
      chefDisplayName: order.chef_display_name,
      chefPhoneNumber: order.chef_phone_number || null,
      hasReview: Boolean(order.review_id),
      deliveryAddressLine1: order.address_line_1,
      deliveryDistanceKm:
        order.delivery_distance_km === undefined || order.delivery_distance_km === null
          ? null
          : Number(order.delivery_distance_km),
      paymentMethod: 'cash_on_delivery',
      deliveryAddress: {
        id: order.consumer_address_id,
        label: order.address_label,
        recipientName: order.address_recipient_name,
        addressLine1: order.address_line_1,
        addressLine2: order.address_line_2 || null,
        city: order.city,
        governorate: order.governorate,
        postalCode: order.postal_code || null,
        deliveryNotes: order.delivery_notes || null,
        coordinates:
          order.delivery_latitude === undefined ||
          order.delivery_latitude === null ||
          order.delivery_longitude === undefined ||
          order.delivery_longitude === null
            ? undefined
            : {
                latitude: Number(order.delivery_latitude),
                longitude: Number(order.delivery_longitude),
              },
      },
      statusEvents: statusEvents.map((event) => ({
        id: event.id,
        status: event.status,
        actorRole: event.actor_role || null,
        note: event.note || null,
        occurredAt: new Date(event.occurred_at).toISOString(),
      })),
    };
  }

  return {
    withTransaction,
    countKitchens,
    getCartSnapshot,
    getAddressForUser,
    findIdempotencyKey,
    insertIdempotencyKey,
    getCapacityDay,
    getActiveCapacityDefault,
    upsertCapacityReservation,
    insertOrder,
    insertOrderItems,
    insertOrderStatusEvent,
    deleteCartSnapshot,
    findOrderItems,
    findPlacedQuantitiesForDate,
    findOrderStatusEvents,
    findOrderById,
    findConsumerOrderById,
    findChefOrderById,
    findKitchenChefUserId,
    updateOrder,
    listConsumerOrders,
    listChefOrders,
    getOrderWithItems,
  };
}

module.exports = {
  createOrdersRepository,
  mapOrder,
};
