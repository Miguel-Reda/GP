const { db: defaultDb } = require('../../db/connection');
const { createKitchensRepository } = require('../kitchens/repository');
const { normalizePerDishLimits } = require('./per-dish-limits');
const { addDays, getDateKey, normalizeCapacityDate } = require('./date-utils');
const { buildMenuItemLimit, buildSyntheticDayId } = require('./presenter');

function createHttpError(statusCode, message, details) {
  const error = new Error(message);
  error.statusCode = statusCode;
  if (details) {
    error.details = details;
  }
  return error;
}

function buildLimitMap(value) {
  return new Map(
    normalizePerDishLimits(value)
      .filter((item) => item && typeof item.menuItemId === 'string')
      .map((item) => [item.menuItemId, Number(item.limit || 0)])
  );
}

function sumLimits(rows) {
  return rows.reduce((sum, row) => sum + row.limit, 0);
}

function resolvePlanningStartDate({ db, clock }) {
  const dbNow = db?.fn?.now?.();

  if (dbNow instanceof Date || typeof dbNow === 'string') {
    const dbDate = new Date(dbNow);
    if (!Number.isNaN(dbDate.getTime())) {
      return dbDate;
    }
  }

  return clock();
}

function createCapacityService({
  db = defaultDb,
  kitchensRepository = createKitchensRepository({ db }),
  clock = () => new Date(),
} = {}) {
  async function requireKitchen(userId) {
    const kitchen = await kitchensRepository.findChefKitchenByUserId(userId);

    if (!kitchen) {
      throw createHttpError(404, 'Kitchen was not found');
    }

    return kitchen;
  }

  async function listCapacityDays({ userId }) {
    const kitchen = await requireKitchen(userId);
    const planningStartDate = resolvePlanningStartDate({ db, clock });
    const planningDates = Array.from({ length: 30 }, (_, index) => getDateKey(addDays(planningStartDate, index)));
    const [storedDays, defaultProfiles, menuItems, placedRows] = await Promise.all([
      db('chef_capacity_days')
        .where({ kitchen_id: kitchen.id })
        .whereIn('capacity_date', planningDates)
        .orderBy('capacity_date', 'asc'),
      db('kitchen_capacity_defaults')
        .where({ kitchen_id: kitchen.id })
        .andWhere('effective_start_date', '<=', planningDates[planningDates.length - 1])
        .orderBy('effective_start_date', 'asc'),
      db('menu_items')
        .select('id', 'name', 'image_url')
        .where({ kitchen_id: kitchen.id })
        .orderBy('created_at', 'asc'),
      db('orders as o')
        .join('order_items as oi', 'oi.order_id', 'o.id')
        .select('o.delivery_date', 'oi.menu_item_id')
        .sum({ placed_count: 'oi.quantity' })
        .where('o.kitchen_id', kitchen.id)
        .whereIn('o.delivery_date', planningDates)
        .whereNot('o.status', 'cancelled')
        .groupBy('o.delivery_date', 'oi.menu_item_id'),
    ]);

    const storedByDate = new Map(storedDays.map((day) => [normalizeCapacityDate(day.capacity_date), day]));
    const placedByDateItem = new Map(
      placedRows.map((row) => [
        `${normalizeCapacityDate(row.delivery_date)}:${row.menu_item_id}`,
        Number(row.placed_count || 0),
      ])
    );

    const days = planningDates.map((capacityDate) => {
      const stored = storedByDate.get(capacityDate);
      const activeDefault =
        [...defaultProfiles].reverse().find((profile) => String(profile.effective_start_date) <= capacityDate) || null;
      const defaultLimits = buildLimitMap(activeDefault?.per_dish_limits);
      const dayOverrides = buildLimitMap(stored?.per_dish_limits);
      const hasDayOverrides = dayOverrides.size > 0;

      const perDishLimits = menuItems.map((item) =>
        buildMenuItemLimit({
          item,
          capacityDate,
          placedByDateItem,
          dayOverrides,
          defaultLimits,
          hasDayOverrides,
        })
      );

      const maxOrders = sumLimits(perDishLimits);
      const reservedOrders = perDishLimits.reduce((sum, row) => sum + row.placedCount, 0);
      const cutoffTime = hasDayOverrides
        ? (stored?.order_cutoff_time ? String(stored.order_cutoff_time).slice(0, 5) : '23:00')
        : activeDefault?.order_cutoff_time
          ? String(activeDefault.order_cutoff_time).slice(0, 5)
          : stored?.order_cutoff_time
            ? String(stored.order_cutoff_time).slice(0, 5)
            : '23:00';

      return {
        id: stored?.id || buildSyntheticDayId(kitchen.id, capacityDate),
        capacityDate,
        maxOrders,
        reservedOrders,
        isClosed: hasDayOverrides ? Boolean(stored?.is_closed) : maxOrders === 0,
        orderCutoffTime: cutoffTime,
        perDishLimits,
      };
    });

    return {
      kitchenId: kitchen.id,
      days,
    };
  }

  async function updateCapacityDay({ userId, capacityDate, payload }) {
    const kitchen = await requireKitchen(userId);
    const menuItems = await db('menu_items').select('id', 'name').where({ kitchen_id: kitchen.id }).orderBy('created_at', 'asc');
    const menuItemNameById = new Map(menuItems.map((item) => [item.id, item.name]));
    const perDishLimits = (payload.perDishLimits || []).map((row) => ({
      menuItemId: row.menuItemId,
      limit: Number(row.limit || 0),
    }));
    const maxOrders =
      perDishLimits.length > 0
        ? perDishLimits.reduce((sum, row) => sum + row.limit, 0)
        : Number(payload.maxOrders || 0);
    const serializedLimits = JSON.stringify(perDishLimits);

    if (payload.applyTo === 'selected_and_upcoming_days') {
      const placedRows = await db('orders as o')
        .join('order_items as oi', 'oi.order_id', 'o.id')
        .select('o.delivery_date', 'oi.menu_item_id')
        .sum({ placed_count: 'oi.quantity' })
        .where('o.kitchen_id', kitchen.id)
        .andWhere('o.delivery_date', '>=', capacityDate)
        .whereNot('o.status', 'cancelled')
        .groupBy('o.delivery_date', 'oi.menu_item_id');
      const perDishLimitMap = new Map(perDishLimits.map((row) => [row.menuItemId, row.limit]));

      for (const row of placedRows) {
        const limit = perDishLimitMap.has(row.menu_item_id) ? perDishLimitMap.get(row.menu_item_id) : 99;
        const placedCount = Number(row.placed_count || 0);
        if (limit < placedCount) {
          throw createHttpError(409, 'Dish limit cannot be set below already placed quantities', {
            capacityDate: normalizeCapacityDate(row.delivery_date),
            menuItemId: row.menu_item_id,
            menuItemName: menuItemNameById.get(row.menu_item_id) || 'This dish',
            placedCount,
          });
        }
      }

      await db('kitchen_capacity_defaults')
        .insert({
          kitchen_id: kitchen.id,
          effective_start_date: capacityDate,
          order_cutoff_time: `${payload.orderCutoffTime}:00`,
          per_dish_limits: serializedLimits,
        })
        .onConflict(['kitchen_id', 'effective_start_date'])
        .merge({
          order_cutoff_time: `${payload.orderCutoffTime}:00`,
          per_dish_limits: serializedLimits,
          updated_at: db.fn.now(),
        })
        .returning('*');

      await db('chef_capacity_days')
        .where({ kitchen_id: kitchen.id })
        .andWhere('capacity_date', '>=', capacityDate)
        .update({
          max_orders: maxOrders,
          is_closed: payload.isClosed || maxOrders === 0,
          order_cutoff_time: `${payload.orderCutoffTime}:00`,
          per_dish_limits: serializedLimits,
          updated_at: db.fn.now(),
        });

      const refreshed = await listCapacityDays({ userId });
      return refreshed.days.find((day) => day.capacityDate === capacityDate) || null;
    }

    const placedRows = await db('orders as o')
      .join('order_items as oi', 'oi.order_id', 'o.id')
      .select('oi.menu_item_id')
      .sum({ placed_count: 'oi.quantity' })
      .where('o.kitchen_id', kitchen.id)
      .andWhere('o.delivery_date', capacityDate)
      .whereNot('o.status', 'cancelled')
      .groupBy('oi.menu_item_id');
    const placedByItemId = new Map(
      placedRows.map((row) => [row.menu_item_id, Number(row.placed_count || 0)])
    );

    for (const row of perDishLimits) {
      const placedCount = placedByItemId.get(row.menuItemId) || 0;
      if (row.limit < placedCount) {
        throw createHttpError(409, 'Dish limit cannot be set below already placed quantities', {
          capacityDate,
          menuItemId: row.menuItemId,
          menuItemName: menuItemNameById.get(row.menuItemId) || 'This dish',
          placedCount,
        });
      }
    }

    const reservedOrders = Array.from(placedByItemId.values()).reduce((sum, value) => sum + value, 0);
    await db('chef_capacity_days')
      .insert({
        kitchen_id: kitchen.id,
        capacity_date: capacityDate,
        max_orders: maxOrders,
        reserved_orders: reservedOrders,
        is_closed: payload.isClosed || maxOrders === 0,
        order_cutoff_time: `${payload.orderCutoffTime}:00`,
        per_dish_limits: serializedLimits,
      })
      .onConflict(['kitchen_id', 'capacity_date'])
      .merge({
        max_orders: maxOrders,
        reserved_orders: reservedOrders,
        is_closed: payload.isClosed || maxOrders === 0,
        order_cutoff_time: `${payload.orderCutoffTime}:00`,
        per_dish_limits: serializedLimits,
        updated_at: db.fn.now(),
      })
      .returning('*');

    const refreshed = await listCapacityDays({ userId });
    return refreshed.days.find((day) => day.capacityDate === capacityDate) || null;
  }

  return {
    listCapacityDays,
    updateCapacityDay,
  };
}

module.exports = {
  createCapacityService,
};
