const { env } = require('../../config/env');
const { createNotificationQueue } = require('../../lib/queue');

const ORDER_STATUS_CHANGED_TYPE = 'order.status_changed';
const ORDER_STATUS_CHANGED_EVENT = 'orders:status-changed';

function getRecipientRooms(payload) {
  return [...new Set([payload.consumerUserId, payload.chefUserId].filter(Boolean))].map(
    (userId) => `user:${userId}`
  );
}

function createNotificationsService({
  queue,
  io,
  clock = () => new Date(),
  logger = console,
  socketEvent = ORDER_STATUS_CHANGED_EVENT,
} = {}) {
  async function enqueueOrderStatusChanged(payload) {
    if (!queue) {
      throw new Error('queue is required to enqueue notifications');
    }

    await queue.enqueue({
      type: ORDER_STATUS_CHANGED_TYPE,
      payload,
      enqueuedAt: clock().toISOString(),
    });
  }

  async function handleMessage(message) {
    if (message.type === ORDER_STATUS_CHANGED_TYPE && io) {
      for (const room of getRecipientRooms(message.payload)) {
        io.to(room).emit(socketEvent, message.payload);
      }
      return;
    }

    logger.log('notification', message);
  }

  return {
    enqueueOrderStatusChanged,
    handleMessage,
  };
}

function createQueueBackedNotificationsService({
  redisUrl = env.redisUrl,
  queueKey = 'notifications',
  createQueue = () => createNotificationQueue({ redisUrl, queueKey }),
  clock,
  logger,
} = {}) {
  let queue;

  return createNotificationsService({
    queue: {
      enqueue(message) {
        queue ||= createQueue();
        return queue.enqueue(message);
      },
    },
    clock,
    logger,
  });
}

module.exports = {
  ORDER_STATUS_CHANGED_TYPE,
  ORDER_STATUS_CHANGED_EVENT,
  createNotificationsService,
  createQueueBackedNotificationsService,
  getRecipientRooms,
};
