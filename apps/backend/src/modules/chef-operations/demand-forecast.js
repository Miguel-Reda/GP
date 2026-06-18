const { getDayOfWeek } = require('./date-utils');

function getUtcDayIndex(dateKey) {
  return Math.floor(new Date(`${dateKey}T12:00:00.000Z`).getTime() / (24 * 60 * 60 * 1000));
}

function sumOrderPortions(order) {
  return order.items.reduce((itemSum, item) => itemSum + Number(item.quantity), 0);
}

function leastSquaresTrend(points) {
  if (points.length === 1) {
    return { intercept: points[0].value, slope: 0 };
  }

  const xMean = points.reduce((sum, point) => sum + point.x, 0) / points.length;
  const yMean = points.reduce((sum, point) => sum + point.value, 0) / points.length;
  const variance = points.reduce((sum, point) => sum + (point.x - xMean) ** 2, 0);

  if (variance === 0) {
    return { intercept: yMean, slope: 0 };
  }

  const covariance = points.reduce((sum, point) => sum + (point.x - xMean) * (point.value - yMean), 0);
  const slope = covariance / variance;
  return {
    intercept: yMean - slope * xMean,
    slope,
  };
}

function forecastVolumeWithDecomposition(dailyVolumes, targetDate, metricKey) {
  const targetDayIndex = getUtcDayIndex(targetDate);
  const points = dailyVolumes
    .map((day) => ({
      dateKey: day.dateKey,
      dayOfWeek: getDayOfWeek(day.dateKey),
      x: getUtcDayIndex(day.dateKey),
      value: Number(day[metricKey] || 0),
    }))
    .filter((point) => point.dateKey < targetDate);

  if (points.length === 0) {
    return 0;
  }

  const trend = leastSquaresTrend(points);
  const trendValue = (point) => trend.intercept + trend.slope * point.x;
  const detrendedByWeekday = new Map();

  for (const point of points) {
    if (!detrendedByWeekday.has(point.dayOfWeek)) {
      detrendedByWeekday.set(point.dayOfWeek, []);
    }

    detrendedByWeekday.get(point.dayOfWeek).push(point.value - trendValue(point));
  }

  const seasonalComponents = new Map(
    Array.from(detrendedByWeekday.entries()).map(([dayOfWeek, values]) => [
      dayOfWeek,
      values.reduce((sum, value) => sum + value, 0) / values.length,
    ])
  );
  const seasonalBaseline =
    Array.from(seasonalComponents.values()).reduce((sum, value) => sum + value, 0) /
    Math.max(seasonalComponents.size, 1);
  const targetSeasonality = (seasonalComponents.get(getDayOfWeek(targetDate)) || 0) - seasonalBaseline;
  const recentResiduals = points
    .slice(-7)
    .map((point) => point.value - (trendValue(point) + ((seasonalComponents.get(point.dayOfWeek) || 0) - seasonalBaseline)));
  const residualAdjustment =
    recentResiduals.length > 0
      ? recentResiduals.reduce((sum, residual, index) => sum + residual * (index + 1), 0) /
        recentResiduals.reduce((sum, _residual, index) => sum + index + 1, 0)
      : 0;
  const forecast = trend.intercept + trend.slope * targetDayIndex + targetSeasonality + residualAdjustment;

  return Math.max(0, Math.round(forecast));
}

module.exports = {
  forecastVolumeWithDecomposition,
  sumOrderPortions,
};
