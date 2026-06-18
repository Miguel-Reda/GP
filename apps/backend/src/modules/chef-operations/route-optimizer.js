const { coordinatesFromRecord, distanceBetweenCoordinates } = require('./location-utils');

function fallbackDistanceSort(orders) {
  return orders
    .map((order, index) => ({ order, index }))
    .sort((left, right) => {
      const distanceDiff =
        (left.order.deliveryDistanceKm ?? Number.POSITIVE_INFINITY) -
        (right.order.deliveryDistanceKm ?? Number.POSITIVE_INFINITY);
      return distanceDiff || left.index - right.index;
    })
    .map((entry) => entry.order);
}

function buildDistanceMatrix(start, orders) {
  const coordinates = [
    start,
    ...orders.map((order) =>
      coordinatesFromRecord(
        order,
        ['deliveryLatitude', 'delivery_latitude'],
        ['deliveryLongitude', 'delivery_longitude']
      )
    ),
  ];

  if (coordinates.some((coordinate) => coordinate === null)) {
    return null;
  }

  return coordinates.map((left) =>
    coordinates.map((right) => distanceBetweenCoordinates(left, right))
  );
}

function exactShortestPath(orders, matrix) {
  const count = orders.length;
  const distances = new Map();
  const parents = new Map();
  const keyFor = (mask, lastIndex) => `${mask}:${lastIndex}`;

  for (let index = 0; index < count; index += 1) {
    distances.set(keyFor(1 << index, index), matrix[0][index + 1]);
  }

  for (let mask = 1; mask < 1 << count; mask += 1) {
    for (let lastIndex = 0; lastIndex < count; lastIndex += 1) {
      if ((mask & (1 << lastIndex)) === 0) {
        continue;
      }

      const currentKey = keyFor(mask, lastIndex);
      const currentDistance = distances.get(currentKey);
      if (currentDistance === undefined) {
        continue;
      }

      for (let nextIndex = 0; nextIndex < count; nextIndex += 1) {
        if ((mask & (1 << nextIndex)) !== 0) {
          continue;
        }

        const nextMask = mask | (1 << nextIndex);
        const nextKey = keyFor(nextMask, nextIndex);
        const nextDistance = currentDistance + matrix[lastIndex + 1][nextIndex + 1];
        const previousDistance = distances.get(nextKey);

        if (previousDistance === undefined || nextDistance < previousDistance) {
          distances.set(nextKey, nextDistance);
          parents.set(nextKey, lastIndex);
        }
      }
    }
  }

  const fullMask = (1 << count) - 1;
  let bestLastIndex = 0;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (let index = 0; index < count; index += 1) {
    const distance = distances.get(keyFor(fullMask, index));
    if (distance !== undefined && distance < bestDistance) {
      bestDistance = distance;
      bestLastIndex = index;
    }
  }

  const route = [];
  let mask = fullMask;
  let lastIndex = bestLastIndex;
  while (mask > 0) {
    route.push(lastIndex);
    const parentIndex = parents.get(keyFor(mask, lastIndex));
    mask &= ~(1 << lastIndex);
    lastIndex = parentIndex;
  }

  return route.reverse().map((index) => orders[index]);
}

function routeDistance(route, matrix) {
  return route.reduce((total, orderIndex, routeIndex) => {
    const previousMatrixIndex = routeIndex === 0 ? 0 : route[routeIndex - 1] + 1;
    return total + matrix[previousMatrixIndex][orderIndex + 1];
  }, 0);
}

function nearestNeighborPath(orders, matrix) {
  const remaining = orders.map((_, index) => index);
  const route = [];
  let currentMatrixIndex = 0;

  while (remaining.length > 0) {
    let bestRemainingIndex = 0;
    let bestDistance = Number.POSITIVE_INFINITY;

    for (let index = 0; index < remaining.length; index += 1) {
      const orderIndex = remaining[index];
      const distance = matrix[currentMatrixIndex][orderIndex + 1];
      if (distance < bestDistance) {
        bestDistance = distance;
        bestRemainingIndex = index;
      }
    }

    const [nextOrderIndex] = remaining.splice(bestRemainingIndex, 1);
    route.push(nextOrderIndex);
    currentMatrixIndex = nextOrderIndex + 1;
  }

  return route;
}

function twoOptOpenPath(route, matrix) {
  let bestRoute = route;
  let bestDistance = routeDistance(bestRoute, matrix);
  let improved = true;

  while (improved) {
    improved = false;

    for (let start = 0; start < bestRoute.length - 1; start += 1) {
      for (let end = start + 1; end < bestRoute.length; end += 1) {
        const candidateRoute = [
          ...bestRoute.slice(0, start),
          ...bestRoute.slice(start, end + 1).reverse(),
          ...bestRoute.slice(end + 1),
        ];
        const candidateDistance = routeDistance(candidateRoute, matrix);

        if (candidateDistance < bestDistance) {
          bestRoute = candidateRoute;
          bestDistance = candidateDistance;
          improved = true;
        }
      }
    }
  }

  return bestRoute;
}

function optimizedShortestPathFallback(orders, matrix) {
  return twoOptOpenPath(nearestNeighborPath(orders, matrix), matrix).map((index) => orders[index]);
}

function orderByShortestDeliveryPath(orders, kitchen) {
  const exactRouteLimit = 16;

  if (orders.length <= 1) {
    return orders;
  }

  const start = coordinatesFromRecord(kitchen, ['latitude'], ['longitude']);
  if (!start) {
    return fallbackDistanceSort(orders);
  }

  const matrix = buildDistanceMatrix(start, orders);
  if (!matrix) {
    return fallbackDistanceSort(orders);
  }

  return orders.length <= exactRouteLimit
    ? exactShortestPath(orders, matrix)
    : optimizedShortestPathFallback(orders, matrix);
}

module.exports = {
  orderByShortestDeliveryPath,
};
