const { z } = require('zod');

const uuidSchema = z.string().uuid();
const moneySchema = z.number().finite().nonnegative();
const isoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const isoDateTimeSchema = z.string().datetime();

module.exports = {
  uuidSchema,
  moneySchema,
  isoDateSchema,
  isoDateTimeSchema,
};
