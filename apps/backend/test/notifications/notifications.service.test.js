const {
  createNotificationsService,
  createQueueBackedNotificationsService,
  ORDER_STATUS_CHANGED_TYPE,
  ORDER_STATUS_CHANGED_EVENT,
} = require('../../src/modules/notifications/service');

describe('createQueueBackedNotificationsService', () => {
  it('creates the queue lazily on the first enqueue', async () => {
    const enqueue = vi.fn().mockResolvedValue(undefined);
    const createQueue = vi.fn(() => ({
      enqueue,
    }));
    const service = createQueueBackedNotificationsService({
      createQueue,
      clock: () => new Date('2026-04-03T00:05:00.000Z'),
    });

    expect(createQueue).not.toHaveBeenCalled();

    await service.enqueueOrderStatusChanged({
      orderId: '86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d',
      status: 'preparing',
    });

    expect(createQueue).toHaveBeenCalledTimes(1);
    expect(enqueue).toHaveBeenCalledWith({
      type: ORDER_STATUS_CHANGED_TYPE,
      payload: {
        orderId: '86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d',
        status: 'preparing',
      },
      enqueuedAt: '2026-04-03T00:05:00.000Z',
    });
  });

  it('emits order updates only to recipient user rooms', async () => {
    const emit = vi.fn();
    const io = {
      to: vi.fn((room) => ({
        emit: (event, payload) => emit(room, event, payload),
      })),
    };
    const service = createNotificationsService({ io });

    await service.handleMessage({
      type: ORDER_STATUS_CHANGED_TYPE,
      payload: {
        orderId: '86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d',
        consumerUserId: 'a5762ef3-4a45-4780-92aa-4d49f2d0d7c5',
        chefUserId: '3923d332-2155-4aab-ac1b-43e7821ac489',
        status: 'preparing',
      },
    });

    expect(io.to).toHaveBeenCalledTimes(2);
    expect(emit).toHaveBeenNthCalledWith(
      1,
      'user:a5762ef3-4a45-4780-92aa-4d49f2d0d7c5',
      ORDER_STATUS_CHANGED_EVENT,
      expect.objectContaining({
        orderId: '86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d',
      })
    );
    expect(emit).toHaveBeenNthCalledWith(
      2,
      'user:3923d332-2155-4aab-ac1b-43e7821ac489',
      ORDER_STATUS_CHANGED_EVENT,
      expect.objectContaining({
        orderId: '86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d',
      })
    );
  });
});
