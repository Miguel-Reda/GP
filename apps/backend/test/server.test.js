const { db } = require('../src/db/connection');
const EventEmitter = require('node:events');
const { startServer, stopServer, runServer } = require('../src/server');

class FakeRuntime extends EventEmitter {
  constructor() {
    super();
    this.exitCode = undefined;
  }
}

describe('startServer', () => {
  it('starts listening without blocking on a database readiness ping', async () => {
    const rawSpy = vi.spyOn(db, 'raw');

    let started;

    try {
      started = await startServer({ port: 0 });

      expect(started.server.listening).toBe(true);
      expect(rawSpy).not.toHaveBeenCalled();
    } finally {
      rawSpy.mockRestore();

      if (started) {
        await stopServer(started);
      }
    }
  });

  it('closes socket.io and the http server together', async () => {
    const started = await startServer({ port: 0 });
    const ioCloseSpy = vi.spyOn(started.io, 'close');

    await stopServer(started);

    expect(ioCloseSpy).toHaveBeenCalledTimes(1);
    expect(started.server.listening).toBe(false);
  });

  it('stops the server after startup resolves when SIGTERM arrives early', async () => {
    const runtime = new FakeRuntime();
    const logger = {
      error: vi.fn(),
    };
    const started = {
      app: {},
      server: {},
      io: {},
    };
    const stop = vi.fn().mockResolvedValue(undefined);
    let resolveStart;
    const start = vi.fn(
      () =>
        new Promise((resolve) => {
          resolveStart = () => resolve(started);
        })
    );

    const runner = runServer({
      runtime,
      logger,
      start,
      stop,
      port: 0,
    });

    runtime.emit('SIGTERM');
    resolveStart();

    await runner.ready;

    expect(stop).toHaveBeenCalledTimes(1);
    expect(stop).toHaveBeenCalledWith(started);
    expect(runtime.exitCode).toBe(0);
    expect(logger.error).not.toHaveBeenCalled();
  });
});
