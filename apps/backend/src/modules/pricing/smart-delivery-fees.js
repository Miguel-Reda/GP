const { roundMoney } = require('./money');

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function calculateSmartDeliveryFeeAmount({
  baseDeliveryFeeAmount,
  deliveryRadiusKm,
  distanceKm,
  demandOrderCount,
  demandCapacity,
}) {
  const baseFee = roundMoney(baseDeliveryFeeAmount);
  const radius = Number(deliveryRadiusKm || 0);
  const distanceRatio = radius > 0 ? Number(distanceKm || 0) / radius : 1;
  const distancePressure = clamp((distanceRatio - 0.85) / 0.15, 0, 1);
  const capacity = Number(demandCapacity || 20);
  const demandPressure = capacity > 0 ? clamp(Number(demandOrderCount || 0) / capacity, 0, 1) : 0;
  const multiplier = 1 + distancePressure * 0.25 + demandPressure * 0.3;

  return roundMoney(baseFee * multiplier);
}

module.exports = {
  calculateSmartDeliveryFeeAmount,
};
