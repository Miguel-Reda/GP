const { createOrdersRepository } = require('./repository');
const { createPricingService } = require('../pricing/service');
const { ORDER_STATUSES } = require('@khalty/contracts/orders');
const {
  assertCapacityAvailable,
  releaseCapacityReservationForCancellation,
} = require('./capacity-reservations');
const { mapChefOrder, mapChefOrderDetail, mapConsumerOrder } = require('./presenter');
const { validateChefTransition } = require('./status-transitions');

function createHttpError(statusCode, message, code, details) {
  const error = new Error(message);
  error.statusCode = statusCode;
  if (code) {
    error.code = code;
  }
  if (details) {
    error.details = details;
  }
  return error;
}

function createOrdersService({
  repository = createOrdersRepository(),
  pricingService = createPricingService(),
  notificationsService = {
    enqueueOrderStatusChanged: async () => undefined,
  },
  logger = console,
  clock = () => new Date(),
} = {}) {
  async function createOrder({ userId, payload, idempotencyKey }) {
    if (!idempotencyKey) {
      throw createHttpError(400, 'Idempotency-Key header is required');
    }

    const existingKey = await repository.findIdempotencyKey({
      userId,
      endpointName: 'POST /orders',
      requestKey: idempotencyKey,
    });

    if (existingKey && existingKey.order_id) {
      return repository.getOrderWithItems(existingKey.order_id);
    }

    if (new Date(payload.quoteExpiresAt).getTime() <= clock().getTime()) {
      throw createHttpError(409, 'Checkout quote expired. Refresh quote.', 'PRICING_MISMATCH');
    }

    const snapshot = await repository.getCartSnapshot(userId);

    if (!snapshot) {
      throw createHttpError(409, 'Cart version changed. Refresh cart.', 'CART_VERSION_CONFLICT');
    }

    if (payload.cartVersion !== Number(snapshot.cart_version)) {
      throw createHttpError(409, 'Cart version changed. Refresh cart.', 'CART_VERSION_CONFLICT');
    }

    if (payload.kitchenId !== snapshot.kitchen_id) {
      throw createHttpError(
        409,
        'Clear current cart before adding items from another kitchen.',
        'CART_KITCHEN_CONFLICT',
        { currentKitchenId: snapshot.kitchen_id }
      );
    }

    const quote = await pricingService.quote({
      userId,
      payload: {
        kitchenId: payload.kitchenId,
        consumerAddressId: payload.consumerAddressId,
        cartVersion: payload.cartVersion,
        deliveryDate: payload.deliveryDate,
        items: snapshot.items,
      },
    });

    if (quote.quoteHash !== payload.quoteHash) {
      throw createHttpError(409, 'Checkout price changed. Refresh quote.', 'PRICING_MISMATCH', {
        quoteHash: quote.quoteHash,
      });
    }

    return repository.withTransaction(async (trx) => {
      const { requestedPortions } = await assertCapacityAvailable({
        repository,
        kitchenId: payload.kitchenId,
        deliveryDate: payload.deliveryDate,
        items: snapshot.items,
        trx,
      });

      await repository.upsertCapacityReservation(
        {
          kitchenId: payload.kitchenId,
          deliveryDate: payload.deliveryDate,
          incrementBy: requestedPortions,
        },
        trx
      );

      const order = await repository.insertOrder(
        {
          consumer_user_id: userId,
          kitchen_id: payload.kitchenId,
          consumer_address_id: payload.consumerAddressId,
          cart_snapshot_id: snapshot.id,
          status: ORDER_STATUSES.PENDING,
          cod_settlement_status: 'pending_collection',
          subtotal_amount: quote.subtotalAmount,
          delivery_fee_amount: quote.deliveryFeeAmount,
          platform_fee_amount: quote.platformFeeAmount,
          final_total_amount: quote.finalTotalAmount,
          currency: quote.currency,
          delivery_date: payload.deliveryDate,
          quote_hash: quote.quoteHash,
          placed_at: clock(),
        },
        trx
      );

      await repository.insertOrderItems(
        snapshot.items.map((item) => ({
          order_id: order.id,
          menu_item_id: item.menuItemId,
          item_name: item.itemName,
          unit_price_amount: item.unitPriceAmount,
          quantity: item.quantity,
          line_total_amount: item.unitPriceAmount * item.quantity,
          note: item.note || null,
        })),
        trx
      );

      await repository.insertOrderStatusEvent(
        {
          order_id: order.id,
          status: ORDER_STATUSES.PENDING,
          actor_user_id: userId,
          actor_role: 'consumer',
          note: 'Order placed',
          occurred_at: clock(),
        },
        trx
      );

      await repository.insertIdempotencyKey(
        {
          userId,
          endpointName: 'POST /orders',
          requestKey: idempotencyKey,
          orderId: order.id,
          expiresAt: new Date(clock().getTime() + 24 * 60 * 60 * 1000),
        },
        trx
      );

      await repository.deleteCartSnapshot(userId, trx);

      return repository.getOrderWithItems(order.id, trx);
    });
  }

  async function listOrders({ userId }) {
    const orders = await repository.listConsumerOrders(userId);

    return {
      orders:
        orders.length > 0
          ? orders.map(mapConsumerOrder)
          : [],
    };
  }

  async function listChefOrders({ userId }) {
    const orders = await repository.listChefOrders(userId);
    const itemsByOrder = new Map(
      await Promise.all(
        orders.map(async (order) => [order.id, await repository.findOrderItems(order.id)])
      )
    );

    return {
      orders: orders.map((order) => mapChefOrder(order, itemsByOrder.get(order.id) || [])),
    };
  }

  async function getOrderById({ userId, orderId, actorRole = 'consumer' }) {
    const order =
      actorRole === 'chef'
        ? await repository.findChefOrderById(userId, orderId)
        : await repository.findConsumerOrderById(userId, orderId);

    if (!order) {
      throw createHttpError(404, 'Order was not found');
    }

    const detail = await repository.getOrderWithItems(order.id);

    if (actorRole !== 'chef' || !detail) {
      return detail;
    }

    return mapChefOrderDetail(detail);
  }

  async function updateOrderStatus({ userId, orderId, status, actorRole }) {
    const order =
      actorRole === 'chef'
        ? await repository.findChefOrderById(userId, orderId)
        : await repository.findConsumerOrderById(userId, orderId);

    if (!order) {
      throw createHttpError(404, 'Order was not found');
    }

    if (actorRole === 'consumer') {
      if (status !== ORDER_STATUSES.CANCELLED) {
        throw createHttpError(403, 'Consumers may only cancel orders');
      }

      if (![ORDER_STATUSES.PENDING, ORDER_STATUSES.CONFIRMED].includes(order.status)) {
        throw createHttpError(409, 'Order can no longer be cancelled');
      }
    } else if (!validateChefTransition(order.status, status)) {
      throw createHttpError(409, 'Invalid order status transition');
    }

    const result = await repository.withTransaction(async (trx) => {
      if (status === ORDER_STATUSES.CANCELLED && [ORDER_STATUSES.PENDING, ORDER_STATUSES.CONFIRMED].includes(order.status)) {
        await releaseCapacityReservationForCancellation({ repository, order, trx });
      }

      const updates = {
        status,
      };

      if (status === ORDER_STATUSES.CANCELLED) {
        updates.cancelled_at = clock();
        updates.cancellation_reason = actorRole === 'consumer' ? 'consumer_cancelled' : 'chef_cancelled';
      }

      if (status === ORDER_STATUSES.DELIVERED) {
        updates.delivered_at = clock();
      }

      const updated = await repository.updateOrder(orderId, updates, trx);

      await repository.insertOrderStatusEvent(
        {
          order_id: orderId,
          status,
          actor_user_id: userId,
          actor_role: actorRole,
          note: actorRole === 'consumer' ? 'Order cancelled by consumer' : null,
          occurred_at: clock(),
        },
        trx
      );

      return {
        id: updated.id,
        status: updated.status,
        updatedAt: new Date(updated.updated_at).toISOString(),
      };
    });

    const chefUserId =
      actorRole === 'chef'
        ? userId
        : repository.findKitchenChefUserId
          ? await repository.findKitchenChefUserId(order.kitchen_id)
          : undefined;

    Promise.resolve(
      notificationsService.enqueueOrderStatusChanged({
        orderId,
        consumerUserId: order.consumer_user_id,
        chefUserId,
        kitchenId: order.kitchen_id,
        status,
        actorRole,
        deliveryDate: order.delivery_date,
        updatedAt: result.updatedAt,
      })
    ).catch((error) => {
      logger.error(error);
    });

    return result;
  }

  return {
    createOrder,
    listOrders,
    listChefOrders,
    getOrderById,
    updateOrderStatus,
  };
}

module.exports = {
  createOrdersService,
};
