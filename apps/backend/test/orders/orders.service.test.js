const { createOrdersService } = require('../../src/modules/orders/service');

describe('createOrdersService', () => {
  it('rejects expired checkout quotes before creating an order', async () => {
    const repository = {
      findIdempotencyKey: vi.fn().mockResolvedValue(null),
    };
    const pricingService = {
      quote: vi.fn(),
    };
    const service = createOrdersService({
      repository,
      pricingService,
      clock: () => new Date('2026-04-03T00:10:01.000Z'),
    });

    await expect(
      service.createOrder({
        userId: 'a5762ef3-4a45-4780-92aa-4d49f2d0d7c5',
        idempotencyKey: 'idem-123',
        payload: {
          kitchenId: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
          consumerAddressId: '8b75a0ff-1b20-41e7-8fc0-90589ca86045',
          cartVersion: 2,
          deliveryDate: '2026-04-04',
          quoteHash: 'quote-hash-123',
          quoteExpiresAt: '2026-04-03T00:10:00.000Z',
        },
      })
    ).rejects.toMatchObject({
      statusCode: 409,
      message: 'Checkout quote expired. Refresh quote.',
    });

    expect(repository.findIdempotencyKey).toHaveBeenCalledTimes(1);
    expect(pricingService.quote).not.toHaveBeenCalled();
  });

  it('does not decrement kitchen capacity when a cancellable order has no capacity day row', async () => {
    const trx = { name: 'orders-transaction' };
    const repository = {
      findConsumerOrderById: vi.fn().mockResolvedValue({
        id: '86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d',
        status: 'confirmed',
        kitchen_id: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
        delivery_date: '2026-04-04',
      }),
      withTransaction: vi.fn(async (work) => work(trx)),
      getCapacityDay: vi.fn().mockResolvedValue(null),
      findOrderItems: vi.fn().mockResolvedValue([]),
      upsertCapacityReservation: vi.fn(),
      updateOrder: vi.fn().mockResolvedValue({
        id: '86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d',
        status: 'cancelled',
        updated_at: '2026-04-03T00:05:00.000Z',
      }),
      insertOrderStatusEvent: vi.fn().mockResolvedValue({}),
    };
    const service = createOrdersService({
      repository,
      pricingService: {},
      clock: () => new Date('2026-04-03T00:05:00.000Z'),
    });

    const result = await service.updateOrderStatus({
      userId: 'a5762ef3-4a45-4780-92aa-4d49f2d0d7c5',
      orderId: '86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d',
      status: 'cancelled',
      actorRole: 'consumer',
    });

    expect(repository.withTransaction).toHaveBeenCalledTimes(1);
    expect(repository.getCapacityDay).toHaveBeenCalledWith(
      'a951d85f-55c0-490d-8464-58e4cdb8ea77',
      '2026-04-04',
      trx
    );
    expect(repository.upsertCapacityReservation).not.toHaveBeenCalled();
    expect(result).toEqual({
      id: '86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d',
      status: 'cancelled',
      updatedAt: '2026-04-03T00:05:00.000Z',
    });
  });

  it('enqueues an order-status notification after the status update commits', async () => {
    const trx = { name: 'orders-transaction' };
    const repository = {
      findChefOrderById: vi.fn().mockResolvedValue({
        id: '86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d',
        consumer_user_id: 'a5762ef3-4a45-4780-92aa-4d49f2d0d7c5',
        status: 'confirmed',
        kitchen_id: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
        delivery_date: '2026-04-04',
      }),
      withTransaction: vi.fn(async (work) => work(trx)),
      updateOrder: vi.fn().mockResolvedValue({
        id: '86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d',
        status: 'preparing',
        updated_at: '2026-04-03T00:05:00.000Z',
      }),
      insertOrderStatusEvent: vi.fn().mockResolvedValue({}),
    };
    const notificationsService = {
      enqueueOrderStatusChanged: vi.fn().mockResolvedValue(undefined),
    };
    const service = createOrdersService({
      repository,
      pricingService: {},
      notificationsService,
      clock: () => new Date('2026-04-03T00:05:00.000Z'),
    });

    const result = await service.updateOrderStatus({
      userId: '3923d332-2155-4aab-ac1b-43e7821ac489',
      orderId: '86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d',
      status: 'preparing',
      actorRole: 'chef',
    });

    expect(result).toEqual({
      id: '86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d',
      status: 'preparing',
      updatedAt: '2026-04-03T00:05:00.000Z',
    });
    expect(notificationsService.enqueueOrderStatusChanged).toHaveBeenCalledWith(
      expect.objectContaining({
        orderId: '86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d',
        consumerUserId: 'a5762ef3-4a45-4780-92aa-4d49f2d0d7c5',
        chefUserId: '3923d332-2155-4aab-ac1b-43e7821ac489',
        kitchenId: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
        status: 'preparing',
        actorRole: 'chef',
      })
    );
    expect(repository.insertOrderStatusEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'preparing',
        actor_role: 'chef',
        note: null,
      }),
      trx
    );
  });

  it('marks consumer order details as reviewed when a review exists', async () => {
    const repository = {
      findConsumerOrderById: vi.fn().mockResolvedValue({
        id: '86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d',
      }),
      getOrderWithItems: vi.fn().mockResolvedValue({
        id: '86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d',
        status: 'delivered',
        hasReview: true,
        items: [],
      }),
    };
    const service = createOrdersService({
      repository,
      pricingService: {},
    });

    const result = await service.getOrderById({
      userId: 'a5762ef3-4a45-4780-92aa-4d49f2d0d7c5',
      orderId: '86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d',
      actorRole: 'consumer',
    });

    expect(result.hasReview).toBe(true);
  });
});
