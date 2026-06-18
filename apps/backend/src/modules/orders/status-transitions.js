const { ORDER_STATUSES } = require('@khalty/contracts/orders');

function validateChefTransition(currentStatus, nextStatus) {
  const allowed = {
    [ORDER_STATUSES.PENDING]: [ORDER_STATUSES.CONFIRMED, ORDER_STATUSES.CANCELLED],
    [ORDER_STATUSES.CONFIRMED]: [ORDER_STATUSES.PREPARING, ORDER_STATUSES.CANCELLED],
    [ORDER_STATUSES.PREPARING]: [ORDER_STATUSES.OUT_FOR_DELIVERY],
    [ORDER_STATUSES.OUT_FOR_DELIVERY]: [ORDER_STATUSES.DELIVERED],
  };

  return (allowed[currentStatus] || []).includes(nextStatus);
}

module.exports = {
  validateChefTransition,
};
