function toFiniteNumber(value) {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : null;
}

function coordinatesFromRecord(record, latitudeKeys, longitudeKeys) {
  for (const latitudeKey of latitudeKeys) {
    const latitude = toFiniteNumber(record?.[latitudeKey]);
    if (latitude === null) {
      continue;
    }

    for (const longitudeKey of longitudeKeys) {
      const longitude = toFiniteNumber(record?.[longitudeKey]);
      if (longitude !== null) {
        return { latitude, longitude };
      }
    }
  }

  return null;
}

function distanceBetweenCoordinates(left, right) {
  const latitudeKm = (right.latitude - left.latitude) * 110.574;
  const longitudeKm =
    (right.longitude - left.longitude) *
    111.32 *
    Math.cos((((left.latitude + right.latitude) / 2) * Math.PI) / 180);

  return Math.hypot(latitudeKm, longitudeKm);
}

module.exports = {
  coordinatesFromRecord,
  distanceBetweenCoordinates,
  toFiniteNumber,
};
