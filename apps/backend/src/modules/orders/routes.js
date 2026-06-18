const express = require('express');
const { z } = require('zod');
const {
  orderStatusUpdateRequestSchema,
} = require('@khalty/contracts/orders');
const { createRequireRole } = require('../auth/middleware');
const { parseWithSchema } = require('../../http/validation');
const { createOrdersService } = require('./service');
const { createQueueBackedNotificationsService } = require('../notifications/service');

const orderIdParamsSchema = z.strictObject({
  orderId: z.string().uuid(),
});

const orderCreateRequestSchema = z.strictObject({
  kitchenId: z.string().uuid(),
  consumerAddressId: z.string().uuid(),
  cartVersion: z.number().int().positive(),
  deliveryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  quoteHash: z.string().min(1),
  quoteExpiresAt: z.string().min(1),
  paymentMethod: z.enum(['cash_on_delivery']).optional(),
  notes: z.string().trim().min(1).max(500).optional(),
});

function createOrdersRouter({
  ordersService = createOrdersService({
    notificationsService: createQueueBackedNotificationsService(),
  }),
} = {}) {
  const router = express.Router();

  router.post('/orders', ...createRequireRole('consumer'), async (req, res, next) => {
    try {
      const payload = parseWithSchema(orderCreateRequestSchema, req.body);
      const order = await ordersService.createOrder({
        userId: req.auth.userId,
        payload,
        idempotencyKey: req.get('Idempotency-Key'),
      });
      res.status(201).json(order);
    } catch (error) {
      next(error);
    }
  });

  router.get('/orders', ...createRequireRole('consumer'), async (req, res, next) => {
    try {
      const result = await ordersService.listOrders({
        userId: req.auth.userId,
      });
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.get('/chef/orders', ...createRequireRole('chef'), async (req, res, next) => {
    try {
      const result = await ordersService.listChefOrders({
        userId: req.auth.userId,
      });
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.get('/orders/:orderId', ...createRequireRole('consumer'), async (req, res, next) => {
    try {
      const params = parseWithSchema(orderIdParamsSchema, req.params);
      const order = await ordersService.getOrderById({
        userId: req.auth.userId,
        orderId: params.orderId,
        actorRole: 'consumer',
      });
      res.status(200).json(order);
    } catch (error) {
      next(error);
    }
  });

  router.get('/chef/orders/:orderId', ...createRequireRole('chef'), async (req, res, next) => {
    try {
      const params = parseWithSchema(orderIdParamsSchema, req.params);
      const order = await ordersService.getOrderById({
        userId: req.auth.userId,
        orderId: params.orderId,
        actorRole: 'chef',
      });
      res.status(200).json(order);
    } catch (error) {
      next(error);
    }
  });

  router.patch('/orders/:orderId/status', ...createRequireRole('consumer'), async (req, res, next) => {
    try {
      const params = parseWithSchema(orderIdParamsSchema, req.params);
      const payload = parseWithSchema(orderStatusUpdateRequestSchema, req.body);
      const result = await ordersService.updateOrderStatus({
        userId: req.auth.userId,
        orderId: params.orderId,
        status: payload.status,
        actorRole: 'consumer',
      });
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.patch('/chef/orders/:orderId/status', ...createRequireRole('chef'), async (req, res, next) => {
    try {
      const params = parseWithSchema(orderIdParamsSchema, req.params);
      const payload = parseWithSchema(orderStatusUpdateRequestSchema, req.body);
      const result = await ordersService.updateOrderStatus({
        userId: req.auth.userId,
        orderId: params.orderId,
        status: payload.status,
        actorRole: 'chef',
      });
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  return router;
}

module.exports = {
  createOrdersRouter,
};
