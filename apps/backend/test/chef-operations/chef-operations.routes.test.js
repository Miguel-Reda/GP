const request = require('supertest');
const { createApp } = require('../../src/app');
const { signAccessToken } = require('../../src/modules/auth/tokens');
const { createChefOperationsRouter } = require('../../src/modules/chef-operations/routes');

function createAuthHeader({ userId, role, email = `${role}@example.com` }) {
  return `Bearer ${signAccessToken({ userId, role, email })}`;
}

describe('chef operations routes', () => {
  const authHeader = createAuthHeader({
    userId: '3923d332-2155-4aab-ac1b-43e7821ac489',
    role: 'chef',
  });

  function createTestApp(chefOperationsService) {
    return createApp({
      routerOptions: {
        chefOperationsRouter: createChefOperationsRouter({ chefOperationsService }),
      },
    });
  }

  it('returns the delivery board', async () => {
    const chefOperationsService = {
      getDeliveryBoard: vi.fn(async () => ({
        nextStopName: 'Halim Samy',
        nextStopDistanceKm: 2.3,
        readyCount: 2,
        deliveredCount: 1,
        orders: [
          {
            id: '86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d',
            consumerName: 'Halim Samy',
            status: 'preparing',
            deliveryAddressLine1: '14 Street, Building 8',
            deliveryDistanceKm: 2.3,
            itemsSummary: ['Molokhia x2'],
            note: 'Call on arrival',
            totalAmount: 325,
            deliveryDate: '2026-04-28',
          },
        ],
      })),
      getPrepPlan: vi.fn(),
      getEarnings: vi.fn(),
    };
    const app = createTestApp(chefOperationsService);

    const response = await request(app).get('/chef/delivery').set('Authorization', authHeader);

    expect(response.statusCode).toBe(200);
    expect(response.body.readyCount).toBe(2);
    expect(chefOperationsService.getDeliveryBoard).toHaveBeenCalledWith({
      userId: '3923d332-2155-4aab-ac1b-43e7821ac489',
    });
  });

  it('returns the prep plan', async () => {
    const chefOperationsService = {
      getDeliveryBoard: vi.fn(),
      getPrepPlan: vi.fn(async () => ({
        forecastDate: '2026-04-28',
        confidenceLabel: 'high',
        ordersForecast: 10,
        ordersPlaced: 6,
        portionsForecast: 24,
        portionsPlaced: 14,
        dishes: [],
        shoppingList: [],
      })),
      getEarnings: vi.fn(),
    };
    const app = createTestApp(chefOperationsService);

    const response = await request(app).get('/chef/prep-plan').set('Authorization', authHeader);

    expect(response.statusCode).toBe(200);
    expect(response.body.forecastDate).toBe('2026-04-28');
  });

  it('returns the earnings snapshot for the requested period', async () => {
    const chefOperationsService = {
      getDeliveryBoard: vi.fn(),
      getPrepPlan: vi.fn(),
      getEarnings: vi.fn(async ({ period }) => ({
        period,
        netProfitAmount: 850,
        grossSalesAmount: 1000,
        platformFeeAmount: 100,
        deliverySupportAmount: 50,
        ordersCount: 4,
        averageOrderAmount: 250,
        currency: 'EGP',
        dishes: [],
      })),
    };
    const app = createTestApp(chefOperationsService);

    const response = await request(app)
      .get('/chef/earnings?period=week')
      .set('Authorization', authHeader);

    expect(response.statusCode).toBe(200);
    expect(response.body.period).toBe('week');
    expect(chefOperationsService.getEarnings).toHaveBeenCalledWith({
      userId: '3923d332-2155-4aab-ac1b-43e7821ac489',
      period: 'week',
    });
  });
});
