const { env } = require('./config/env');
const { createNotificationQueue } = require('./lib/queue');
const { createNotificationsService } = require('./modules/notifications/service');

function startWorker({
  redisUrl = env.redisUrl,
  queueKey = 'notifications',
  queue = createNotificationQueue({ redisUrl, queueKey }),
  notificationService,
  runtime = process,
  logger = console,
} = {}) {
  if (!notificationService) {
    throw new Error('notificationService is required');
  }

  let isShuttingDown = false;

  const shutdown = async () => {
    if (isShuttingDown) {
      return;
    }

    isShuttingDown = true;
    await queue.close();
    runtime.exitCode = 0;
  };

  const handleShutdownSignal = () => {
    shutdown().catch((error) => {
      logger.error(error);
      runtime.exitCode = 1;
    });
  };

  runtime.once('SIGINT', handleShutdownSignal);
  runtime.once('SIGTERM', handleShutdownSignal);

  const done = queue
    .consume(async (message) => {
      await notificationService.handleMessage(message);
    })
    .catch((error) => {
      if (isShuttingDown) {
        return;
      }

      throw error;
    })
    .finally(() => {
      runtime.removeListener('SIGINT', handleShutdownSignal);
      runtime.removeListener('SIGTERM', handleShutdownSignal);
    });

  return {
    queue,
    done,
    shutdown,
  };
}

if (require.main === module) {
  const worker = startWorker({
    notificationService: createNotificationsService({
      logger: console,
    }),
  });

  worker.done.catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}

module.exports = {
  startWorker,
  start: startWorker,
};
