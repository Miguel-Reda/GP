const EventEmitter = require('node:events');
const { createRedisClient } = require('../src/lib/queue');

class FakeSocket extends EventEmitter {
  constructor() {
    super();
    this.destroyed = false;
  }

  write() {
    return true;
  }

  end() {
    this.destroyed = true;
    this.emit('close');
  }

  destroy() {
    this.destroyed = true;
    this.emit('close');
  }
}

describe('createRedisClient', () => {
  it('rejects new commands after the socket has failed', async () => {
    const socket = new FakeSocket();
    const client = createRedisClient('redis://127.0.0.1:6380', {
      createSocket: () => socket,
    });

    const connectionError = new Error('redis unavailable');
    socket.emit('error', connectionError);
    socket.destroyed = true;
    socket.emit('close');

    await expect(client.command('PING')).rejects.toThrow('redis unavailable');
  });
});
