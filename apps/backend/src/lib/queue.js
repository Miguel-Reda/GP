const net = require('node:net');

function encodeCommand(args) {
  const parts = [`*${args.length}\r\n`];

  for (const arg of args) {
    const value = Buffer.from(String(arg));
    parts.push(`$${value.length}\r\n`);
    parts.push(value);
    parts.push('\r\n');
  }

  return Buffer.concat(
    parts.map((part) => (Buffer.isBuffer(part) ? part : Buffer.from(part)))
  );
}

function parseValue(buffer, start = 0) {
  if (start >= buffer.length) {
    return null;
  }

  const type = String.fromCharCode(buffer[start]);
  const lineEnd = buffer.indexOf('\r\n', start);

  if (lineEnd === -1) {
    return null;
  }

  const line = buffer.toString('utf8', start + 1, lineEnd);
  let cursor = lineEnd + 2;

  if (type === '+') {
    return { value: line, cursor };
  }

  if (type === '-') {
    const error = new Error(line);
    error.redis = true;
    return { value: error, cursor };
  }

  if (type === ':') {
    return { value: Number(line), cursor };
  }

  if (type === '$') {
    const length = Number(line);

    if (length === -1) {
      return { value: null, cursor };
    }

    if (buffer.length < cursor + length + 2) {
      return null;
    }

    const value = buffer.toString('utf8', cursor, cursor + length);
    return { value, cursor: cursor + length + 2 };
  }

  if (type === '*') {
    const count = Number(line);
    const values = [];

    for (let index = 0; index < count; index += 1) {
      const nested = parseValue(buffer, cursor);

      if (!nested) {
        return null;
      }

      values.push(nested.value);
      cursor = nested.cursor;
    }

    return { value: values, cursor };
  }

  throw new Error(`Unsupported Redis response type: ${type}`);
}

function defaultCreateSocket(url) {
  return net.createConnection({
    host: url.hostname,
    port: Number(url.port || 6379),
  });
}

function createRedisClient(redisUrl, { createSocket = defaultCreateSocket } = {}) {
  const url = new URL(redisUrl);
  const socket = createSocket(url);

  let buffer = Buffer.alloc(0);
  const pending = [];
  let closed = false;
  let connectionError = null;

  function rejectPending(error) {
    while (pending.length > 0) {
      pending.shift().reject(error);
    }
  }

  socket.on('data', (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);

    while (pending.length > 0) {
      const parsed = parseValue(buffer);

      if (!parsed) {
        return;
      }

      const current = pending.shift();

      if (parsed.value instanceof Error) {
        current.reject(parsed.value);
      } else {
        current.resolve(parsed.value);
      }

      buffer = buffer.slice(parsed.cursor);
    }
  });

  socket.on('error', (error) => {
    connectionError = error;

    if (!closed) {
      rejectPending(error);
    }
  });

  socket.on('close', () => {
    connectionError = connectionError || new Error('Redis connection closed');

    if (!closed) {
      closed = true;
      rejectPending(connectionError);
    }
  });

  function command(...args) {
    if (closed || socket.destroyed || connectionError) {
      return Promise.reject(connectionError || new Error('Redis connection closed'));
    }

    return new Promise((resolve, reject) => {
      pending.push({ resolve, reject });
      socket.write(encodeCommand(args));
    });
  }

  return {
    socket,
    command,
    async close() {
      if (closed) {
        return;
      }

      closed = true;
      connectionError = connectionError || new Error('Redis connection closed');
      rejectPending(connectionError);
      socket.end();
      socket.destroy();
    },
  };
}

function delay(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function createNotificationQueue({ redisUrl, queueKey = 'notifications', pollIntervalMs = 250 }) {
  if (!redisUrl) {
    throw new Error('redisUrl is required for the notification queue');
  }

  const client = createRedisClient(redisUrl);
  let stopped = false;

  return {
    client,
    async enqueue(message) {
      await client.command('LPUSH', queueKey, JSON.stringify(message));
    },
    async consume(handler) {
      while (!stopped) {
        let payload;

        try {
          payload = await client.command('RPOP', queueKey);
        } catch (error) {
          if (stopped) {
            return;
          }

          throw error;
        }

        if (!payload) {
          await delay(pollIntervalMs);
          continue;
        }

        await handler(JSON.parse(payload));
      }
    },
    async close() {
      stopped = true;
      await client.close();
    },
  };
}

module.exports = {
  createNotificationQueue,
  createRedisClient,
};
