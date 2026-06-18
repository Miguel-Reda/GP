const { createPricingService } = require('../../src/modules/pricing/service');

describe('createPricingService', () => {
  function createPricingDbMock({ capacityDefault = null, placedRows = [], placedOrderCount = 0 } = {}) {
    return vi.fn((tableName) => {
      if (tableName === 'chef_capacity_days') {
        return {
          where: vi.fn().mockReturnValue({
            first: vi.fn().mockResolvedValue(null),
          }),
        };
      }

      if (tableName === 'platform_settings') {
        return {
          first: vi.fn().mockResolvedValue({ platform_fee_amount: 15 }),
        };
      }

      if (tableName === 'kitchen_capacity_defaults') {
        return {
          where: vi.fn().mockReturnThis(),
          andWhere: vi.fn().mockReturnThis(),
          orderBy: vi.fn().mockReturnValue({
            first: vi.fn().mockResolvedValue(capacityDefault),
          }),
        };
      }

      if (tableName === 'orders as o') {
        return {
          join: vi.fn().mockReturnThis(),
          select: vi.fn().mockReturnThis(),
          countDistinct: vi.fn().mockReturnThis(),
          sum: vi.fn().mockReturnThis(),
          where: vi.fn().mockReturnThis(),
          andWhere: vi.fn().mockReturnThis(),
          whereNot: vi.fn().mockReturnThis(),
          first: vi.fn().mockResolvedValue({ placed_order_count: placedOrderCount }),
          groupBy: vi.fn().mockResolvedValue(placedRows),
        };
      }

      throw new Error(`Unexpected table ${tableName}`);
    });
  }

  it('rejects quotes outside the kitchen delivery radius', async () => {
    const db = vi.fn((tableName) => {
      if (tableName === 'chef_capacity_days') {
        return {
          where: vi.fn().mockReturnValue({
            first: vi.fn().mockResolvedValue(null),
          }),
        };
      }

      if (tableName === 'platform_settings') {
        return {
          first: vi.fn().mockResolvedValue({ platform_fee_amount: 15 }),
        };
      }

      if (tableName === 'kitchen_capacity_defaults') {
        return {
          where: vi.fn().mockReturnThis(),
          andWhere: vi.fn().mockReturnThis(),
          orderBy: vi.fn().mockReturnValue({
            first: vi.fn().mockResolvedValue(null),
          }),
        };
      }

      throw new Error(`Unexpected table ${tableName}`);
    });
    const service = createPricingService({
      db,
      priceItems: vi.fn().mockResolvedValue({
        items: [
          {
            menuItemId: '1a30f778-068c-4990-b5a0-d4aab24196e2',
            itemName: 'Molokhia',
            unitPriceAmount: 150,
            quantity: 2,
          },
        ],
        subtotalAmount: 300,
      }),
      getKitchen: vi.fn().mockResolvedValue({
        id: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
        deliveryRadiusKm: 5,
      }),
      calculateDistanceKm: vi.fn().mockResolvedValue(8.4),
      getDeliveryFeeAmount: vi.fn().mockResolvedValue(20),
    });

    await expect(
      service.quote({
        userId: 'a5762ef3-4a45-4780-92aa-4d49f2d0d7c5',
        payload: {
          kitchenId: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
          consumerAddressId: '8b75a0ff-1b20-41e7-8fc0-90589ca86045',
          cartVersion: 2,
          deliveryDate: '2026-04-04',
          items: [
            {
              menuItemId: '1a30f778-068c-4990-b5a0-d4aab24196e2',
              quantity: 2,
            },
          ],
        },
      })
    ).rejects.toMatchObject({
      statusCode: 400,
      message: 'Delivery is unavailable for this address',
    });
  });

  it('applies effective kitchen capacity defaults when no day row exists yet', async () => {
    const db = vi.fn((tableName) => {
      if (tableName === 'chef_capacity_days') {
        return {
          where: vi.fn().mockReturnValue({
            first: vi.fn().mockResolvedValue(null),
          }),
        };
      }

      if (tableName === 'platform_settings') {
        return {
          first: vi.fn().mockResolvedValue({ platform_fee_amount: 15 }),
        };
      }

      if (tableName === 'kitchen_capacity_defaults') {
        return {
          where: vi.fn().mockReturnThis(),
          andWhere: vi.fn().mockReturnThis(),
          orderBy: vi.fn().mockReturnValue({
            first: vi.fn().mockResolvedValue({
              order_cutoff_time: '23:00:00',
              per_dish_limits: JSON.stringify([
                {
                  menuItemId: '1a30f778-068c-4990-b5a0-d4aab24196e2',
                  limit: 1,
                },
              ]),
            }),
          }),
        };
      }

      if (tableName === 'orders as o') {
        return {
          join: vi.fn().mockReturnThis(),
          select: vi.fn().mockReturnThis(),
          sum: vi.fn().mockReturnThis(),
          where: vi.fn().mockReturnThis(),
          andWhere: vi.fn().mockReturnThis(),
          whereNot: vi.fn().mockReturnThis(),
          groupBy: vi.fn().mockResolvedValue([
            {
              menu_item_id: '1a30f778-068c-4990-b5a0-d4aab24196e2',
              placed_quantity: 1,
            },
          ]),
        };
      }

      throw new Error(`Unexpected table ${tableName}`);
    });
    const service = createPricingService({
      db,
      clock: () => new Date('2026-04-28T10:00:00.000Z'),
      priceItems: vi.fn().mockResolvedValue({
        items: [
          {
            menuItemId: '1a30f778-068c-4990-b5a0-d4aab24196e2',
            itemName: 'Molokhia',
            unitPriceAmount: 150,
            quantity: 1,
          },
        ],
        subtotalAmount: 150,
      }),
      getKitchen: vi.fn().mockResolvedValue({
        id: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
        deliveryRadiusKm: 10,
      }),
      calculateDistanceKm: vi.fn().mockResolvedValue(2),
      getDeliveryFeeAmount: vi.fn().mockResolvedValue(20),
    });

    const quote = await service.quote({
      userId: 'a5762ef3-4a45-4780-92aa-4d49f2d0d7c5',
      payload: {
        kitchenId: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
        consumerAddressId: '8b75a0ff-1b20-41e7-8fc0-90589ca86045',
        cartVersion: 2,
        deliveryDate: '2026-04-29',
        items: [
          {
            menuItemId: '1a30f778-068c-4990-b5a0-d4aab24196e2',
            quantity: 1,
          },
        ],
      },
    });

    expect(quote.canPlaceOrder).toBe(false);
    expect(quote.orderWindowOpen).toBe(true);
    expect(quote.items).toEqual([
      expect.objectContaining({
        menuItemId: '1a30f778-068c-4990-b5a0-d4aab24196e2',
        itemName: 'Molokhia',
        requestedQuantity: 1,
        availableQuantity: 0,
        isSoldOut: true,
      }),
    ]);
    expect(quote.subtotalAmount).toBe(0);
    expect(quote.deliveryFeeAmount).toBe(0);
    expect(quote.platformFeeAmount).toBe(0);
    expect(quote.finalTotalAmount).toBe(0);
  });

  it('rejects quotes after the cutoff time for the selected day', async () => {
    const db = vi.fn((tableName) => {
      if (tableName === 'chef_capacity_days') {
        return {
          where: vi.fn().mockReturnValue({
            first: vi.fn().mockResolvedValue({
              order_cutoff_time: '18:00:00',
              per_dish_limits: JSON.stringify([]),
              max_orders: 999,
              is_closed: false,
            }),
          }),
        };
      }

      if (tableName === 'platform_settings') {
        return {
          first: vi.fn().mockResolvedValue({ platform_fee_amount: 15 }),
        };
      }

      if (tableName === 'kitchen_capacity_defaults') {
        return {
          where: vi.fn().mockReturnThis(),
          andWhere: vi.fn().mockReturnThis(),
          orderBy: vi.fn().mockReturnValue({
            first: vi.fn().mockResolvedValue(null),
          }),
        };
      }

      throw new Error(`Unexpected table ${tableName}`);
    });
    const service = createPricingService({
      db,
      clock: () => new Date('2026-04-28T16:30:00.000Z'),
      priceItems: vi.fn().mockResolvedValue({
        items: [
          {
            menuItemId: '1a30f778-068c-4990-b5a0-d4aab24196e2',
            itemName: 'Molokhia',
            unitPriceAmount: 150,
            quantity: 1,
          },
        ],
        subtotalAmount: 150,
      }),
      getKitchen: vi.fn().mockResolvedValue({
        id: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
        deliveryRadiusKm: 10,
      }),
      calculateDistanceKm: vi.fn().mockResolvedValue(2),
      getDeliveryFeeAmount: vi.fn().mockResolvedValue(20),
    });

    await expect(
      service.quote({
        userId: 'a5762ef3-4a45-4780-92aa-4d49f2d0d7c5',
        payload: {
          kitchenId: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
          consumerAddressId: '8b75a0ff-1b20-41e7-8fc0-90589ca86045',
          cartVersion: 2,
          deliveryDate: '2026-04-29',
          items: [
            {
              menuItemId: '1a30f778-068c-4990-b5a0-d4aab24196e2',
              quantity: 1,
            },
          ],
        },
      })
    ).rejects.toMatchObject({
      statusCode: 409,
      message: 'Orders for this day are closed',
    });
  });

  it('uses the kitchen base delivery fee as the low-demand delivery fee floor', async () => {
    const staticTierFee = vi.fn().mockResolvedValue(90);
    const service = createPricingService({
      db: createPricingDbMock({
        capacityDefault: {
          order_cutoff_time: '23:00:00',
          max_orders: 10,
          per_dish_limits: JSON.stringify([]),
        },
      }),
      clock: () => new Date('2026-04-28T10:00:00.000Z'),
      priceItems: vi.fn().mockResolvedValue({
        items: [
          {
            menuItemId: '1a30f778-068c-4990-b5a0-d4aab24196e2',
            itemName: 'Molokhia',
            unitPriceAmount: 150,
            quantity: 1,
          },
        ],
        subtotalAmount: 150,
      }),
      getKitchen: vi.fn().mockResolvedValue({
        id: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
        deliveryRadiusKm: 10,
        baseDeliveryFeeAmount: 25,
      }),
      calculateDistanceKm: vi.fn().mockResolvedValue(4),
      getDeliveryFeeAmount: staticTierFee,
    });

    const quote = await service.quote({
      userId: 'a5762ef3-4a45-4780-92aa-4d49f2d0d7c5',
      payload: {
        kitchenId: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
        consumerAddressId: '8b75a0ff-1b20-41e7-8fc0-90589ca86045',
        cartVersion: 2,
        deliveryDate: '2026-04-29',
        items: [
          {
            menuItemId: '1a30f778-068c-4990-b5a0-d4aab24196e2',
            quantity: 1,
          },
        ],
      },
    });

    expect(quote.deliveryFeeAmount).toBe(25);
    expect(staticTierFee).not.toHaveBeenCalled();
  });

  it('raises delivery fees gradually near the delivery radius and under high demand', async () => {
    const service = createPricingService({
      db: createPricingDbMock({
        capacityDefault: {
          order_cutoff_time: '23:00:00',
          max_orders: 10,
          per_dish_limits: JSON.stringify([]),
        },
        placedOrderCount: 8,
      }),
      clock: () => new Date('2026-04-28T10:00:00.000Z'),
      priceItems: vi.fn().mockResolvedValue({
        items: [
          {
            menuItemId: '1a30f778-068c-4990-b5a0-d4aab24196e2',
            itemName: 'Molokhia',
            unitPriceAmount: 150,
            quantity: 1,
          },
        ],
        subtotalAmount: 150,
      }),
      getKitchen: vi.fn().mockResolvedValue({
        id: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
        deliveryRadiusKm: 10,
        baseDeliveryFeeAmount: 20,
      }),
      calculateDistanceKm: vi.fn().mockResolvedValue(9.25),
    });

    const quote = await service.quote({
      userId: 'a5762ef3-4a45-4780-92aa-4d49f2d0d7c5',
      payload: {
        kitchenId: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
        consumerAddressId: '8b75a0ff-1b20-41e7-8fc0-90589ca86045',
        cartVersion: 2,
        deliveryDate: '2026-04-29',
        items: [
          {
            menuItemId: '1a30f778-068c-4990-b5a0-d4aab24196e2',
            quantity: 1,
          },
        ],
      },
    });

    expect(quote.deliveryFeeAmount).toBe(27.3);
  });

  it('uses order capacity instead of summed dish limits for demand pressure', async () => {
    const service = createPricingService({
      db: createPricingDbMock({
        capacityDefault: {
          order_cutoff_time: '23:00:00',
          max_orders: 10,
          per_dish_limits: JSON.stringify([
            {
              menuItemId: '1a30f778-068c-4990-b5a0-d4aab24196e2',
              limit: 100,
            },
          ]),
        },
        placedOrderCount: 8,
      }),
      clock: () => new Date('2026-04-28T10:00:00.000Z'),
      priceItems: vi.fn().mockResolvedValue({
        items: [
          {
            menuItemId: '1a30f778-068c-4990-b5a0-d4aab24196e2',
            itemName: 'Molokhia',
            unitPriceAmount: 150,
            quantity: 1,
          },
        ],
        subtotalAmount: 150,
      }),
      getKitchen: vi.fn().mockResolvedValue({
        id: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
        deliveryRadiusKm: 10,
        baseDeliveryFeeAmount: 20,
      }),
      calculateDistanceKm: vi.fn().mockResolvedValue(4),
    });

    const quote = await service.quote({
      userId: 'a5762ef3-4a45-4780-92aa-4d49f2d0d7c5',
      payload: {
        kitchenId: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
        consumerAddressId: '8b75a0ff-1b20-41e7-8fc0-90589ca86045',
        cartVersion: 2,
        deliveryDate: '2026-04-29',
        items: [
          {
            menuItemId: '1a30f778-068c-4990-b5a0-d4aab24196e2',
            quantity: 1,
          },
        ],
      },
    });

    expect(quote.deliveryFeeAmount).toBe(24.8);
  });
});
