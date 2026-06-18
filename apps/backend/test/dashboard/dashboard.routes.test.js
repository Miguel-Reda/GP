const request = require('supertest');
const { createApp } = require('../../src/app');
const { signAccessToken } = require('../../src/modules/auth/tokens');
const { createDashboardRouter } = require('../../src/modules/dashboard/routes');

function createAuthHeader({ userId, role, email = `${role}@example.com` }) {
  return `Bearer ${signAccessToken({ userId, role, email })}`;
}

describe('dashboard routes', () => {
  it('returns the chef dashboard summary', async () => {
    const dashboardService = {
      getChefDashboard: vi.fn(async ({ userId }) => ({
        kitchenId: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
        kitchenName: 'Nile Kitchen',
        pendingOrdersCount: 1,
        confirmedOrdersCount: 2,
        preparingOrdersCount: 1,
        outForDeliveryOrdersCount: 1,
        deliveredOrdersCount: 3,
        cancelledOrdersCount: 1,
        reviewCount: 4,
        averageRating: 4.5,
        todayRevenueAmount: 550,
        weekRevenueAmount: 1325,
        pendingCodAmount: 700,
        currency: 'EGP',
        generatedAt: '2026-04-03T00:00:00.000Z',
      })),
    };
    const app = createApp({
      routerOptions: {
        dashboardRouter: createDashboardRouter({ dashboardService }),
      },
    });
    const authHeader = createAuthHeader({
      userId: '3923d332-2155-4aab-ac1b-43e7821ac489',
      role: 'chef',
    });

    const response = await request(app).get('/chef/dashboard').set('Authorization', authHeader);

    expect(response.statusCode).toBe(200);
    expect(response.body).toEqual({
      kitchenId: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
      kitchenName: 'Nile Kitchen',
      pendingOrdersCount: 1,
      confirmedOrdersCount: 2,
      preparingOrdersCount: 1,
      outForDeliveryOrdersCount: 1,
      deliveredOrdersCount: 3,
      cancelledOrdersCount: 1,
      reviewCount: 4,
      averageRating: 4.5,
      todayRevenueAmount: 550,
      weekRevenueAmount: 1325,
      pendingCodAmount: 700,
      currency: 'EGP',
      generatedAt: '2026-04-03T00:00:00.000Z',
    });
    expect(dashboardService.getChefDashboard).toHaveBeenCalledWith({
      userId: '3923d332-2155-4aab-ac1b-43e7821ac489',
    });
  });
});
