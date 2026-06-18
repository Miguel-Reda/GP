const { createCapacityService } = require('../../src/modules/capacity/service');

function createQueryBuilder(rows) {
  return {
    where() {
      return this;
    },
    whereIn() {
      return this;
    },
    orderBy() {
      return Promise.resolve(rows);
    },
    select() {
      return this;
    },
    join() {
      return this;
    },
    sum() {
      return this;
    },
    andWhere() {
      return this;
    },
    whereNot() {
      return this;
    },
    groupBy() {
      return Promise.resolve(rows);
    },
  };
}

function normalizeCapacityDateForTest(value) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(value));
}

describe('createCapacityService', () => {
  it('returns saved per-dish limits after updating a capacity day', async () => {
    const storedDays = [];
    const db = vi.fn((tableName) => {
      if (tableName === 'orders as o') {
        return createQueryBuilder([]);
      }

      if (tableName === 'menu_items') {
        return createQueryBuilder([
          {
            id: 'menu-1',
            name: 'Molokhia',
            image_url: 'https://example.com/molokhia.png',
          },
        ]);
      }

      if (tableName === 'chef_capacity_days') {
        return {
          where() {
            return this;
          },
          whereIn() {
            return this;
          },
          orderBy() {
            return Promise.resolve(storedDays);
          },
          insert(payload) {
            storedDays.splice(0, storedDays.length, {
              id: 'capacity-1',
              kitchen_id: payload.kitchen_id,
              capacity_date: '2026-04-27T21:00:00.000Z',
              max_orders: payload.max_orders,
              reserved_orders: payload.reserved_orders,
              is_closed: payload.is_closed,
              order_cutoff_time: payload.order_cutoff_time,
              per_dish_limits: payload.per_dish_limits,
            });

            return {
              onConflict() {
                return this;
              },
              merge() {
                return this;
              },
              returning() {
                return Promise.resolve(storedDays);
              },
            };
          },
        };
      }

      if (tableName === 'kitchen_capacity_defaults') {
        return {
          where() {
            return this;
          },
          andWhere() {
            return this;
          },
          orderBy() {
            return Promise.resolve([]);
          },
        };
      }

      throw new Error(`Unexpected table ${tableName}`);
    });
    db.fn = { now: vi.fn(() => '2026-04-27T00:00:00.000Z') };

    const service = createCapacityService({
      db,
      kitchensRepository: {
        findChefKitchenByUserId: vi.fn().mockResolvedValue({
          id: 'kitchen-1',
        }),
      },
    });

    const day = await service.updateCapacityDay({
      userId: 'chef-1',
      capacityDate: '2026-04-28',
      payload: {
        isClosed: false,
        orderCutoffTime: '23:00',
        perDishLimits: [{ menuItemId: 'menu-1', limit: 12 }],
      },
    });

    expect(day.perDishLimits).toEqual([
      {
        menuItemId: 'menu-1',
        name: 'Molokhia',
        imageUrl: 'https://example.com/molokhia.png',
        limit: 12,
        placedCount: 0,
        isPaused: false,
      },
    ]);
    expect(day.capacityDate).toBe('2026-04-28');
  });

  it('normalizes placed order dates when listing capacity days', async () => {
    const db = vi.fn((tableName) => {
      if (tableName === 'orders as o') {
        return createQueryBuilder([
          {
            delivery_date: '2026-04-28T21:00:00.000Z',
            menu_item_id: 'menu-1',
            placed_count: 1,
          },
        ]);
      }

      if (tableName === 'menu_items') {
        return createQueryBuilder([
          {
            id: 'menu-1',
            name: 'Molokhia',
            image_url: 'https://example.com/molokhia.png',
          },
        ]);
      }

      if (tableName === 'chef_capacity_days') {
        return {
          where() {
            return this;
          },
          whereIn() {
            return this;
          },
          orderBy() {
            return Promise.resolve([]);
          },
        };
      }

      if (tableName === 'kitchen_capacity_defaults') {
        return {
          where() {
            return this;
          },
          andWhere() {
            return this;
          },
          orderBy() {
            return Promise.resolve([]);
          },
        };
      }

      throw new Error(`Unexpected table ${tableName}`);
    });
    db.fn = { now: vi.fn(() => '2026-04-28T00:00:00.000Z') };

    const service = createCapacityService({
      db,
      kitchensRepository: {
        findChefKitchenByUserId: vi.fn().mockResolvedValue({
          id: 'kitchen-1',
        }),
      },
    });

    const response = await service.listCapacityDays({ userId: 'chef-1' });
    const tomorrow = response.days.find((day) => day.capacityDate === '2026-04-29');

    expect(tomorrow?.perDishLimits[0]).toMatchObject({
      menuItemId: 'menu-1',
      placedCount: 1,
      isPaused: false,
    });
  });

  it('stores selected and upcoming changes as default capacity effective on the selected date', async () => {
    const storedDays = [
      {
        id: 'future-day-1',
        kitchen_id: 'kitchen-1',
        capacity_date: '2026-04-28T21:00:00.000Z',
        max_orders: 40,
        reserved_orders: 0,
        is_closed: false,
        order_cutoff_time: '21:00:00',
        per_dish_limits: JSON.stringify([{ menuItemId: 'menu-1', limit: 40 }]),
      },
    ];
    const storedDefaults = [];
    const db = vi.fn((tableName) => {
      if (tableName === 'orders as o') {
        return createQueryBuilder([]);
      }

      if (tableName === 'menu_items') {
        return createQueryBuilder([
          {
            id: 'menu-1',
            name: 'Molokhia',
            image_url: 'https://example.com/molokhia.png',
          },
        ]);
      }

      if (tableName === 'chef_capacity_days') {
        return {
          where(value, operator, compared) {
            this.filters = this.filters || [];
            if (typeof value === 'object') {
              this.filters.push((row) => Object.entries(value).every(([key, expected]) => row[key] === expected));
            } else if (operator === '>=') {
              this.filters.push((row) => normalizeCapacityDateForTest(row[value]) >= compared);
            }
            return this;
          },
          whereIn() {
            return this;
          },
          andWhere(value, operator, compared) {
            return this.where(value, operator, compared);
          },
          orderBy() {
            const filters = this.filters || [];
            return Promise.resolve(storedDays.filter((row) => filters.every((filter) => filter(row))));
          },
          update(payload) {
            const filters = this.filters || [];
            for (const row of storedDays) {
              if (filters.every((filter) => filter(row))) {
                Object.assign(row, payload);
              }
            }
            return Promise.resolve(1);
          },
          insert() {
            throw new Error('Unexpected insert into chef_capacity_days for default update');
          },
        };
      }

      if (tableName === 'kitchen_capacity_defaults') {
        return {
          where(value, operator, compared) {
            this.filters = this.filters || [];
            if (typeof value === 'object') {
              this.filters.push((row) => Object.entries(value).every(([key, expected]) => row[key] === expected));
            } else if (operator === '<=') {
              this.filters.push((row) => String(row[value]) <= compared);
            }
            return this;
          },
          andWhere(value, operator, compared) {
            return this.where(value, operator, compared);
          },
          orderBy(_column, direction) {
            const filters = this.filters || [];
            const rows = storedDefaults.filter((row) => filters.every((filter) => filter(row)));
            rows.sort((left, right) =>
              direction === 'desc'
                ? String(right.effective_start_date).localeCompare(String(left.effective_start_date))
                : String(left.effective_start_date).localeCompare(String(right.effective_start_date))
            );
            return Promise.resolve(rows);
          },
          insert(payload) {
            storedDefaults.splice(0, storedDefaults.length, {
              id: 'default-1',
              kitchen_id: payload.kitchen_id,
              effective_start_date: payload.effective_start_date,
              order_cutoff_time: payload.order_cutoff_time,
              per_dish_limits: payload.per_dish_limits,
            });

            return {
              onConflict() {
                return this;
              },
              merge() {
                return this;
              },
              returning() {
                return Promise.resolve(storedDefaults);
              },
            };
          },
        };
      }

      throw new Error(`Unexpected table ${tableName}`);
    });
    db.fn = { now: vi.fn(() => '2026-04-28T00:00:00.000Z') };

    const service = createCapacityService({
      db,
      kitchensRepository: {
        findChefKitchenByUserId: vi.fn().mockResolvedValue({
          id: 'kitchen-1',
        }),
      },
    });

    await service.updateCapacityDay({
      userId: 'chef-1',
      capacityDate: '2026-04-29',
      payload: {
        isClosed: false,
        orderCutoffTime: '20:30',
        perDishLimits: [{ menuItemId: 'menu-1', limit: 17 }],
        applyTo: 'selected_and_upcoming_days',
      },
    });

    const response = await service.listCapacityDays({ userId: 'chef-1' });
    const selectedDay = response.days.find((day) => day.capacityDate === '2026-04-29');
    const upcomingDay = response.days.find((day) => day.capacityDate === '2026-04-30');

    expect(storedDefaults).toHaveLength(1);
    expect(storedDefaults[0]).toMatchObject({
      effective_start_date: '2026-04-29',
      order_cutoff_time: '20:30:00',
    });
    expect(selectedDay?.perDishLimits[0]?.limit).toBe(17);
    expect(selectedDay?.orderCutoffTime).toBe('20:30');
    expect(upcomingDay?.perDishLimits[0]?.limit).toBe(17);
    expect(upcomingDay?.orderCutoffTime).toBe('20:30');
  });

  it('reports which future dish/day blocks a selected and upcoming save', async () => {
    const db = vi.fn((tableName) => {
      if (tableName === 'orders as o') {
        return createQueryBuilder([
          {
            delivery_date: '2026-04-30',
            menu_item_id: 'menu-1',
            placed_count: 3,
          },
        ]);
      }

      if (tableName === 'menu_items') {
        return createQueryBuilder([
          {
            id: 'menu-1',
            name: 'Molokhia',
            image_url: 'https://example.com/molokhia.png',
          },
        ]);
      }

      if (tableName === 'chef_capacity_days') {
        return {
          where() {
            return this;
          },
          andWhere() {
            return this;
          },
          update() {
            return Promise.resolve(0);
          },
        };
      }

      if (tableName === 'kitchen_capacity_defaults') {
        return {
          insert() {
            return {
              onConflict() {
                return this;
              },
              merge() {
                return this;
              },
              returning() {
                return Promise.resolve([]);
              },
            };
          },
        };
      }

      throw new Error(`Unexpected table ${tableName}`);
    });
    db.fn = { now: vi.fn(() => '2026-04-28T00:00:00.000Z') };

    const service = createCapacityService({
      db,
      kitchensRepository: {
        findChefKitchenByUserId: vi.fn().mockResolvedValue({
          id: 'kitchen-1',
        }),
      },
    });

    await expect(
      service.updateCapacityDay({
        userId: 'chef-1',
        capacityDate: '2026-04-29',
        payload: {
          isClosed: false,
          orderCutoffTime: '20:30',
          perDishLimits: [{ menuItemId: 'menu-1', limit: 0 }],
          applyTo: 'selected_and_upcoming_days',
        },
      })
    ).rejects.toMatchObject({
      statusCode: 409,
      message: 'Dish limit cannot be set below already placed quantities',
      details: {
        capacityDate: '2026-04-30',
        menuItemId: 'menu-1',
        menuItemName: 'Molokhia',
        placedCount: 3,
      },
    });
  });
});
