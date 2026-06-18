const EventEmitter = require('node:events');
const { startWorker } = require('../src/worker');

class FakeRuntime extends EventEmitter {
  constructor() {
    super();
    this.exitCode = undefined;
  }
}

describe('startWorker', () => {
  it('requires a notification service instead of silently consuming messages', async () => {
    expect(() =>
      startWorker({
        queue: {
          consume: vi.fn(),
          close: vi.fn(),
        },
        runtime: new FakeRuntime(),
      })
    ).toThrow('notificationService is required');
  });

  it('hands consumed messages to the notification service', async () => {
    const queue = {
      consume: vi.fn(async (handler) => {
        await handler({
          type: 'order.status_changed',
          payload: {
            orderId: '86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d',
          },
        });
      }),
      close: vi.fn(async () => {}),
    };
    const notificationService = {
      handleMessage: vi.fn().mockResolvedValue(undefined),
    };

    const worker = startWorker({
      queue,
      notificationService,
      runtime: new FakeRuntime(),
      logger: {
        log: vi.fn(),
        error: vi.fn(),
      },
    });

    await worker.done;

    expect(notificationService.handleMessage).toHaveBeenCalledWith({
      type: 'order.status_changed',
      payload: {
        orderId: '86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d',
      },
    });
  });

  it('closes the queue when the runtime receives SIGTERM', async () => {
    const runtime = new FakeRuntime();
    let resolveConsume;
    const queue = {
      consume: vi.fn(
        () =>
          new Promise((resolve) => {
            resolveConsume = resolve;
          })
      ),
      close: vi.fn(async () => {
        resolveConsume();
      }),
    };

    const worker = startWorker({
      queue,
      notificationService: {
        handleMessage: vi.fn().mockResolvedValue(undefined),
      },
      runtime,
      logger: {
        log: vi.fn(),
        error: vi.fn(),
      },
    });

    runtime.emit('SIGTERM');

    await worker.done;

    expect(queue.close).toHaveBeenCalledTimes(1);
    expect(runtime.exitCode).toBe(0);
  });
});
