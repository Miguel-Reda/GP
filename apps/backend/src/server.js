const http = require('node:http');
const { Server } = require('socket.io');
const { createApp } = require('./app');
const { env } = require('./config/env');

function createHttpServer() {
  const app = createApp();
  const server = http.createServer(app);
  const io = new Server(server, {
    cors: {
      origin: '*',
    },
  });

  return { app, server, io };
}

async function startServer({ port = env.port } = {}) {
  const { app, server, io } = createHttpServer();

  await new Promise((resolve, reject) => {
    const listener = server.listen(port, resolve);
    listener.on('error', reject);
  });

  return { app, server, io };
}

async function stopServer({ server, io }) {
  await new Promise((resolve) => {
    io.close(resolve);
  });

  if (!server.listening) {
    return;
  }

  await new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });
}

function runServer({
  port = env.port,
  runtime = process,
  logger = console,
  start = startServer,
  stop = stopServer,
} = {}) {
  let startedServer = null;
  let shutdownRequested = false;
  let shuttingDown = false;

  const cleanup = () => {
    runtime.removeListener('SIGINT', handleShutdownSignal);
    runtime.removeListener('SIGTERM', handleShutdownSignal);
  };

  const shutdown = async () => {
    if (shuttingDown) {
      return;
    }

    if (!startedServer) {
      shutdownRequested = true;
      return;
    }

    shuttingDown = true;
    await stop(startedServer);
    runtime.exitCode = 0;
    cleanup();
  };

  const handleShutdownSignal = () => {
    shutdown().catch((error) => {
      logger.error(error);
      runtime.exitCode = 1;
      cleanup();
    });
  };

  runtime.once('SIGINT', handleShutdownSignal);
  runtime.once('SIGTERM', handleShutdownSignal);

  const ready = start({ port })
    .then(async (serverState) => {
      startedServer = serverState;

      if (shutdownRequested) {
        await shutdown();
      }

      return serverState;
    })
    .catch((error) => {
      cleanup();
      throw error;
    });

  return {
    ready,
    shutdown,
  };
}

if (require.main === module) {
  const runtime = runServer();

  runtime.ready.catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}

module.exports = {
  createHttpServer,
  runServer,
  startServer,
  stopServer,
  start: startServer,
};
