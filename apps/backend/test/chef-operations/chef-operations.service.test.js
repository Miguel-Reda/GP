const { createChefOperationsService } = require('../../src/modules/chef-operations/service');

function buildOrder({
  id,
  consumerName,
  status = 'preparing',
  deliveryDate = '2026-05-02',
  deliveryDistanceKm,
  deliveryLatitude,
  deliveryLongitude,
}) {
  return {
    id,
    status,
    delivery_date: deliveryDate,
    placed_at: new Date('2026-05-01T10:00:00.000Z'),
    final_total_amount: 150,
    subtotal_amount: 120,
    delivery_fee_amount: 15,
    platform_fee_amount: 15,
    currency: 'EGP',
    consumer_user_id: `${id}-consumer`,
    consumer_display_name: consumerName,
    address_line_1: `${consumerName} address`,
    delivery_notes: null,
    delivery_distance_km: deliveryDistanceKm,
    deliveryLatitude,
    deliveryLongitude,
  };
}

function buildForecastOrder({ id, deliveryDate, status = 'delivered', items }) {
  return {
    ...buildOrder({
      id,
      consumerName: id,
      status,
      deliveryDistanceKm: 1,
      deliveryLatitude: 0,
      deliveryLongitude: 1,
    }),
    delivery_date: deliveryDate,
    placed_at: `${deliveryDate}T09:00:00.000Z`,
    items,
  };
}

function buildForecastItem({ orderId, menuItemId, itemName, quantity }) {
  return {
    order_id: orderId,
    menu_item_id: menuItemId,
    item_name: itemName,
    quantity,
    line_total_amount: quantity * 100,
  };
}

describe('createChefOperationsService', () => {
  it('orders active delivery board stops by shortest path from the kitchen', async () => {
    const service = createChefOperationsService({
      repository: {
        findKitchenByChefUserId: vi.fn(async () => ({
          id: 'kitchen-1',
          name: 'Route Kitchen',
          latitude: 0,
          longitude: 0,
        })),
        listChefOrders: vi.fn(async () => [
          buildOrder({
            id: 'order-a',
            consumerName: 'A near north',
            deliveryDistanceKm: 1,
            deliveryLatitude: 0,
            deliveryLongitude: 1,
          }),
          buildOrder({
            id: 'order-b',
            consumerName: 'B middle east',
            deliveryDistanceKm: 2,
            deliveryLatitude: 2,
            deliveryLongitude: 0,
          }),
          buildOrder({
            id: 'order-c',
            consumerName: 'C far north',
            deliveryDistanceKm: 2,
            deliveryLatitude: 0,
            deliveryLongitude: 2,
          }),
        ]),
        listOrderItems: vi.fn(async () => []),
      },
    });

    const board = await service.getDeliveryBoard({ userId: 'chef-1' });

    expect(board.nextStopName).toBe('A near north');
    expect(board.orders.map((order) => order.id)).toEqual(['order-a', 'order-c', 'order-b']);
  });

  it('keeps delivered orders after active route stops', async () => {
    const service = createChefOperationsService({
      repository: {
        findKitchenByChefUserId: vi.fn(async () => ({
          id: 'kitchen-1',
          name: 'Route Kitchen',
          latitude: 0,
          longitude: 0,
        })),
        listChefOrders: vi.fn(async () => [
          buildOrder({
            id: 'delivered-order',
            consumerName: 'Already delivered',
            status: 'delivered',
            deliveryDistanceKm: 0.5,
            deliveryLatitude: 0,
            deliveryLongitude: 0.5,
          }),
          buildOrder({
            id: 'pending-order',
            consumerName: 'Not ready',
            status: 'pending',
            deliveryDistanceKm: 0.25,
            deliveryLatitude: 0,
            deliveryLongitude: 0.25,
          }),
          buildOrder({
            id: 'active-order',
            consumerName: 'Active stop',
            status: 'out_for_delivery',
            deliveryDistanceKm: 2,
            deliveryLatitude: 0,
            deliveryLongitude: 2,
          }),
        ]),
        listOrderItems: vi.fn(async () => []),
      },
    });

    const board = await service.getDeliveryBoard({ userId: 'chef-1' });

    expect(board.readyCount).toBe(1);
    expect(board.deliveredCount).toBe(1);
    expect(board.orders.map((order) => order.id)).toEqual(['active-order', 'delivered-order']);
  });

  it('uses exact shortest-path ordering for ten active stops', async () => {
    const stops = [
      ['a', 0, 1],
      ['b', 6, 9],
      ['c', 10, 2],
      ['d', 5, 4],
      ['e', 3, 7],
      ['f', 1, 6],
      ['g', 6, 8],
      ['h', 6, 5],
      ['i', 9, 10],
      ['j', 7, 10],
    ];
    const service = createChefOperationsService({
      repository: {
        findKitchenByChefUserId: vi.fn(async () => ({
          id: 'kitchen-1',
          name: 'Route Kitchen',
          latitude: 0,
          longitude: 0,
        })),
        listChefOrders: vi.fn(async () =>
          stops.map(([id, latitude, longitude]) =>
            buildOrder({
              id: `order-${id}`,
              consumerName: `Stop ${id}`,
              deliveryDistanceKm: Number(latitude) + Number(longitude),
              deliveryLatitude: Number(latitude) / 1000,
              deliveryLongitude: Number(longitude) / 1000,
            })
          )
        ),
        listOrderItems: vi.fn(async () => []),
      },
    });

    const board = await service.getDeliveryBoard({ userId: 'chef-1' });

    expect(board.orders.map((order) => order.id)).toEqual([
      'order-a',
      'order-f',
      'order-e',
      'order-g',
      'order-b',
      'order-j',
      'order-i',
      'order-h',
      'order-d',
      'order-c',
    ]);
  });

  it('keeps every active order when the route is larger than the exact solver cap', async () => {
    const service = createChefOperationsService({
      repository: {
        findKitchenByChefUserId: vi.fn(async () => ({
          id: 'kitchen-1',
          name: 'Route Kitchen',
          latitude: 0,
          longitude: 0,
        })),
        listChefOrders: vi.fn(async () =>
          Array.from({ length: 31 }, (_, index) =>
            buildOrder({
              id: `order-${index + 1}`,
              consumerName: `Stop ${index + 1}`,
              deliveryDistanceKm: index + 1,
              deliveryLatitude: index / 1000,
              deliveryLongitude: (31 - index) / 1000,
            })
          )
        ),
        listOrderItems: vi.fn(async () => []),
      },
    });

    const board = await service.getDeliveryBoard({ userId: 'chef-1' });

    expect(board.readyCount).toBe(31);
    expect(board.orders.length).toBe(31);
    expect(new Set(board.orders.map((order) => order.id)).size).toBe(31);
  });

  it('keeps the prep plan when AI shopping list generation fails', async () => {
    const service = createChefOperationsService({
      clock: () => new Date('2026-04-14T10:00:00.000Z'),
      openAiApiKey: 'test-key',
      fetchImpl: vi.fn(async () => ({
        ok: false,
        status: 500,
      })),
      repository: {
        findKitchenByChefUserId: vi.fn(async () => ({
          id: 'kitchen-1',
          name: 'Route Kitchen',
          latitude: 0,
          longitude: 0,
        })),
        listChefOrders: vi.fn(async () => [
          buildOrder({
            id: 'order-a',
            consumerName: 'A',
            deliveryDate: '2026-04-15',
            deliveryDistanceKm: 1,
            deliveryLatitude: 0,
            deliveryLongitude: 1,
          }),
        ]),
        listOrderItems: vi.fn(async () => [
          {
            order_id: 'order-a',
            menu_item_id: 'menu-item-1',
            item_name: 'Chicken rice tray',
            quantity: 2,
            line_total_amount: 380,
          },
        ]),
      },
    });

    const plan = await service.getPrepPlan({ userId: 'chef-1' });

    expect(plan.dishes).toEqual([
      expect.objectContaining({
        name: 'Chicken rice tray',
        placedCount: 2,
      }),
    ]);
    expect(plan.shoppingList).toEqual([]);
    expect(plan.shoppingListError).toBe('AI shopping list generation failed');
  });

  it('uses slower successful AI shopping list responses', async () => {
    vi.useFakeTimers();
    try {
      const service = createChefOperationsService({
        clock: () => new Date('2026-04-14T10:00:00.000Z'),
        openAiApiKey: 'test-key',
        fetchImpl: vi.fn(
          () =>
            new Promise((resolve) => {
              setTimeout(() => {
                resolve({
                  ok: true,
                  json: async () => ({
                    output: [
                      {
                        content: [
                          {
                            text: JSON.stringify({
                              items: [{ name: 'Rice', quantityLabel: '2 kg' }],
                            }),
                          },
                        ],
                      },
                    ],
                  }),
                });
              }, 1500);
            })
        ),
        repository: {
          findKitchenByChefUserId: vi.fn(async () => ({
            id: 'kitchen-1',
            name: 'Route Kitchen',
            latitude: 0,
            longitude: 0,
          })),
          listChefOrders: vi.fn(async () => [
            buildOrder({
              id: 'order-a',
              consumerName: 'A',
              deliveryDate: '2026-04-15',
              deliveryDistanceKm: 1,
              deliveryLatitude: 0,
              deliveryLongitude: 1,
            }),
          ]),
          listOrderItems: vi.fn(async () => [
            {
              order_id: 'order-a',
              menu_item_id: 'menu-item-1',
              item_name: 'Chicken rice tray',
              quantity: 2,
              line_total_amount: 380,
            },
          ]),
        },
      });

      const planPromise = service.getPrepPlan({ userId: 'chef-1' });
      await vi.advanceTimersByTimeAsync(1500);
      const plan = await planPromise;

      expect(plan.shoppingList).toEqual([{ name: 'Rice', quantityLabel: '2 kg' }]);
      expect(plan.shoppingListError).toBeUndefined();
    } finally {
      vi.useRealTimers();
    }
  });

  it('forecasts tomorrow demand from decomposed historical transaction volume only', async () => {
    const kitchen = { id: 'kitchen-1', name: 'Khalty Kitchen' };
    const historicalVolumes = [10, 12, 14, 30];
    const orders = [];
    const items = [];

    for (const [weekIndex, portions] of historicalVolumes.entries()) {
      const orderId = `historical-${weekIndex + 1}`;
      const deliveryDate = ['2026-04-09', '2026-04-16', '2026-04-23', '2026-04-30'][weekIndex];
      orders.push(
        buildForecastOrder({
          id: orderId,
          deliveryDate,
          items: [
            buildForecastItem({
              orderId,
              menuItemId: 'grill',
              itemName: 'Mixed grill tray',
              quantity: portions,
            }),
          ],
        })
      );
      items.push(...orders.at(-1).items);
    }

    orders.push(
      buildForecastOrder({
        id: 'tomorrow-placed',
        deliveryDate: '2026-05-07',
        status: 'confirmed',
        items: [
          buildForecastItem({
            orderId: 'tomorrow-placed',
            menuItemId: 'grill',
            itemName: 'Mixed grill tray',
            quantity: 2,
          }),
        ],
      })
    );
    items.push(...orders.at(-1).items);

    const service = createChefOperationsService({
      clock: () => new Date('2026-05-06T10:00:00.000Z'),
      openAiApiKey: null,
      repository: {
        findKitchenByChefUserId: vi.fn(async () => kitchen),
        listChefOrders: vi.fn(async () => orders),
        listOrderItems: vi.fn(async () => items),
      },
    });

    const plan = await service.getPrepPlan({ userId: 'chef-1' });

    expect(plan.forecastDate).toBe('2026-05-07');
    expect(plan.ordersPlaced).toBe(1);
    expect(plan.portionsPlaced).toBe(2);
    expect(plan.ordersForecast).toBe(1);
    expect(plan.portionsForecast).toBe(32);
    expect(plan.dishes[0]).toMatchObject({
      menuItemId: 'grill',
      name: 'Mixed grill tray',
      placedCount: 2,
      predictedCount: 32,
    });
  });

  it('does not forecast below tomorrow orders that are already placed', async () => {
    const order = buildForecastOrder({
      id: 'tomorrow-placed',
      deliveryDate: '2026-05-07',
      status: 'confirmed',
      items: [
        buildForecastItem({
          orderId: 'tomorrow-placed',
          menuItemId: 'konafa',
          itemName: 'Konafa cups',
          quantity: 5,
        }),
      ],
    });
    const service = createChefOperationsService({
      clock: () => new Date('2026-05-06T10:00:00.000Z'),
      openAiApiKey: null,
      repository: {
        findKitchenByChefUserId: vi.fn(async () => ({ id: 'kitchen-1', name: 'Khalty Kitchen' })),
        listChefOrders: vi.fn(async () => [order]),
        listOrderItems: vi.fn(async () => order.items),
      },
    });

    const plan = await service.getPrepPlan({ userId: 'chef-1' });

    expect(plan.ordersPlaced).toBe(1);
    expect(plan.portionsPlaced).toBe(5);
    expect(plan.ordersForecast).toBe(1);
    expect(plan.portionsForecast).toBe(5);
    expect(plan.dishes[0]).toMatchObject({
      menuItemId: 'konafa',
      placedCount: 5,
      predictedCount: 5,
    });
  });
});
