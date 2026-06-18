const { buildDishImageUrl } = require('../consumer-profiles/presenter');
const { addDays, getDateKey, getDayOfWeek } = require('./date-utils');
const { forecastVolumeWithDecomposition, sumOrderPortions } = require('./demand-forecast');

async function buildPrepPlan({ kitchen, orders, clock, suggestShoppingList }) {
  const targetDate = getDateKey(addDays(clock(), 1));
  const tomorrowOrders = orders.filter((order) => order.delivery_date === targetDate && order.status !== 'cancelled');
  const historicalOrders = orders.filter((order) => order.delivery_date < targetDate && order.status !== 'cancelled');

  const ordersPlaced = tomorrowOrders.length;
  const portionsPlaced = tomorrowOrders.reduce((sum, order) => sum + sumOrderPortions(order), 0);
  const groupedPlaced = new Map();

  for (const order of tomorrowOrders) {
    for (const item of order.items) {
      if (!item.menu_item_id) {
        continue;
      }

      if (!groupedPlaced.has(item.menu_item_id)) {
        groupedPlaced.set(item.menu_item_id, {
          menuItemId: item.menu_item_id,
          name: item.item_name,
          placedCount: 0,
          predictedCount: 0,
          imageUrl: buildDishImageUrl(item.menu_item_id),
        });
      }

      groupedPlaced.get(item.menu_item_id).placedCount += Number(item.quantity);
    }
  }

  const historicalDailyVolumes = new Map();
  const historicalDishVolumes = new Map();
  for (const order of historicalOrders) {
    if (!historicalDailyVolumes.has(order.delivery_date)) {
      historicalDailyVolumes.set(order.delivery_date, {
        dateKey: order.delivery_date,
        ordersCount: 0,
        portionsCount: 0,
      });
    }

    const day = historicalDailyVolumes.get(order.delivery_date);
    day.ordersCount += 1;
    day.portionsCount += sumOrderPortions(order);

    for (const item of order.items) {
      if (!item.menu_item_id) {
        continue;
      }

      if (!historicalDishVolumes.has(item.menu_item_id)) {
        historicalDishVolumes.set(item.menu_item_id, {
          menuItemId: item.menu_item_id,
          name: item.item_name,
          sameWeekdayQuantity: 0,
          totalQuantity: 0,
          imageUrl: buildDishImageUrl(item.menu_item_id),
        });
      }

      const dish = historicalDishVolumes.get(item.menu_item_id);
      const quantity = Number(item.quantity);
      dish.totalQuantity += quantity;

      if (getDayOfWeek(order.delivery_date) === getDayOfWeek(targetDate)) {
        dish.sameWeekdayQuantity += quantity;
      }
    }
  }

  const historicalDays = Array.from(historicalDailyVolumes.values()).sort((left, right) =>
    left.dateKey.localeCompare(right.dateKey)
  );
  const ordersForecast = Math.max(
    ordersPlaced,
    forecastVolumeWithDecomposition(historicalDays, targetDate, 'ordersCount')
  );
  const portionsForecast = Math.max(
    portionsPlaced,
    forecastVolumeWithDecomposition(historicalDays, targetDate, 'portionsCount')
  );
  const sameWeekdayTotal = Array.from(historicalDishVolumes.values()).reduce(
    (sum, dish) => sum + dish.sameWeekdayQuantity,
    0
  );
  const overallTotal = Array.from(historicalDishVolumes.values()).reduce((sum, dish) => sum + dish.totalQuantity, 0);
  const dishForecast = Array.from(new Map([...historicalDishVolumes.entries(), ...groupedPlaced.entries()]).values()).map(
    (dish) => {
      const historicalDish = historicalDishVolumes.get(dish.menuItemId);
      const basisQuantity =
        sameWeekdayTotal > 0 ? historicalDish?.sameWeekdayQuantity || 0 : historicalDish?.totalQuantity || 0;
      const basisTotal = sameWeekdayTotal > 0 ? sameWeekdayTotal : overallTotal;
      const placedCount = groupedPlaced.get(dish.menuItemId)?.placedCount || 0;
      const predictedCount = basisTotal > 0 ? Math.round((basisQuantity / basisTotal) * portionsForecast) : placedCount;

      return {
        ...dish,
        placedCount,
        predictedCount: Math.max(placedCount, predictedCount),
      };
    }
  );

  let shoppingList = [];
  let shoppingListError;

  try {
    shoppingList = await suggestShoppingList({
      kitchenName: kitchen.name,
      dishes: dishForecast.map((dish) => ({
        name: dish.name,
        quantity: Math.max(dish.predictedCount, dish.placedCount),
      })),
    });
  } catch (error) {
    shoppingListError = error?.message || 'AI shopping list generation failed';
  }

  return {
    forecastDate: targetDate,
    confidenceLabel: historicalDays.length >= 3 ? 'high' : historicalDays.length >= 1 ? 'medium' : 'low',
    ordersForecast,
    ordersPlaced,
    portionsForecast,
    portionsPlaced,
    dishes: dishForecast.sort((left, right) => right.predictedCount - left.predictedCount),
    shoppingList,
    ...(shoppingListError ? { shoppingListError } : {}),
  };
}

module.exports = {
  buildPrepPlan,
};
