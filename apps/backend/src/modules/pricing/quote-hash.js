const crypto = require('node:crypto');

function buildQuoteHash({
  kitchenId,
  addressId,
  cartVersion,
  deliveryDate,
  subtotalAmount,
  deliveryFeeAmount,
  platformFee,
}) {
  return crypto
    .createHash('sha256')
    .update(
      JSON.stringify({
        kitchenId,
        addressId,
        cartVersion,
        deliveryDate,
        subtotalAmount,
        deliveryFeeAmount,
        platformFee,
      })
    )
    .digest('hex');
}

module.exports = {
  buildQuoteHash,
};
