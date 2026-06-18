const express = require('express');
const { z } = require('zod');
const {
  addressCreateRequestSchema,
  addressUpdateRequestSchema,
} = require('@khalty/contracts/addresses');
const { createRequireRole } = require('../auth/middleware');
const { parseWithSchema } = require('../../http/validation');
const { createAddressesService } = require('./service');

const addressIdParamsSchema = z.strictObject({
  addressId: z.string().uuid(),
});

function createAddressesRouter({ addressesService = createAddressesService() } = {}) {
  const router = express.Router();

  router.get('/consumer/addresses', ...createRequireRole('consumer'), async (req, res, next) => {
    try {
      const result = await addressesService.listAddresses({
        userId: req.auth.userId,
      });
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.post('/consumer/addresses', ...createRequireRole('consumer'), async (req, res, next) => {
    try {
      const payload = parseWithSchema(addressCreateRequestSchema, req.body);
      const address = await addressesService.createAddress({
        userId: req.auth.userId,
        payload,
      });
      res.status(201).json(address);
    } catch (error) {
      next(error);
    }
  });

  router.put('/consumer/addresses/:addressId', ...createRequireRole('consumer'), async (req, res, next) => {
    try {
      const params = parseWithSchema(addressIdParamsSchema, req.params);
      const payload = parseWithSchema(addressUpdateRequestSchema, req.body);
      const address = await addressesService.updateAddress({
        userId: req.auth.userId,
        addressId: params.addressId,
        payload,
      });
      res.status(200).json(address);
    } catch (error) {
      next(error);
    }
  });

  router.delete('/consumer/addresses/:addressId', ...createRequireRole('consumer'), async (req, res, next) => {
    try {
      const params = parseWithSchema(addressIdParamsSchema, req.params);
      const result = await addressesService.deleteAddress({
        userId: req.auth.userId,
        addressId: params.addressId,
      });
      res.status(200).json({
        ok: result.ok,
        addressId: result.addressId,
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}

module.exports = {
  createAddressesRouter,
};
