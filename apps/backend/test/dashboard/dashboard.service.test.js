const { createDashboardService } = require('../../src/modules/dashboard/service');

describe('createDashboardService', () => {
  it('aggregates chef order counts, ratings, revenue, and pending COD totals', async () => {
    const service = createDashboardService({
      repository: {
        findKitchenByChefUserId: vi.fn().mockResolvedValue({
          id: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
          name: 'Nile Kitchen',
        }),
        listOrdersForKitchen: vi.fn().mockResolvedValue([
          {
            id: '1',
            status: 'pending',
            final_total_amount: '120.00',
            cod_settlement_status: 'pending_collection',
            delivered_at: null,
          },
          {
            id: '2',
            status: 'confirmed',
            final_total_amount: '180.00',
            cod_settlement_status: 'pending_collection',
            delivered_at: null,
          },
          {
            id: '3',
            status: 'preparing',
            final_total_amount: '175.00',
            cod_settlement_status: 'pending_collection',
            delivered_at: null,
          },
          {
            id: '4',
            status: 'out_for_delivery',
            final_total_amount: '200.00',
            cod_settlement_status: 'pending_collection',
            delivered_at: null,
          },
          {
            id: '5',
            status: 'delivered',
            final_total_amount: '300.00',
            cod_settlement_status: 'pending_collection',
            delivered_at: '2026-04-03T10:00:00.000Z',
          },
          {
            id: '6',
            status: 'delivered',
            final_total_amount: '250.00',
            cod_settlement_status: 'collected',
            delivered_at: '2026-04-03T08:00:00.000Z',
          },
          {
            id: '7',
            status: 'delivered',
            final_total_amount: '500.00',
            cod_settlement_status: 'pending_collection',
            delivered_at: '2026-03-29T12:00:00.000Z',
          },
          {
            id: '8',
            status: 'cancelled',
            final_total_amount: '50.00',
            cod_settlement_status: 'pending_collection',
            delivered_at: null,
          },
        ]),
        listReviewsForKitchen: vi.fn().mockResolvedValue([
          { chef_rating: '5' },
          { chef_rating: '4' },
          { chef_rating: '3' },
        ]),
      },
      clock: () => new Date('2026-04-03T12:00:00.000Z'),
    });

    const summary = await service.getChefDashboard({
      userId: '3923d332-2155-4aab-ac1b-43e7821ac489',
    });

    expect(summary).toEqual({
      kitchenId: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
      kitchenName: 'Nile Kitchen',
      pendingOrdersCount: 1,
      confirmedOrdersCount: 1,
      preparingOrdersCount: 1,
      outForDeliveryOrdersCount: 1,
      deliveredOrdersCount: 3,
      cancelledOrdersCount: 1,
      reviewCount: 3,
      averageRating: 4,
      todayRevenueAmount: 550,
      weekRevenueAmount: 1050,
      pendingCodAmount: 1000,
      currency: 'EGP',
      generatedAt: '2026-04-03T12:00:00.000Z',
    });
  });

  it('buckets revenue by Cairo local day instead of UTC midnight', async () => {
    const service = createDashboardService({
      repository: {
        findKitchenByChefUserId: vi.fn().mockResolvedValue({
          id: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
          name: 'Nile Kitchen',
        }),
        listOrdersForKitchen: vi.fn().mockResolvedValue([
          {
            status: 'delivered',
            final_total_amount: '300.00',
            cod_settlement_status: 'pending_collection',
            delivered_at: '2026-04-02T22:30:00.000Z',
          },
        ]),
        listReviewsForKitchen: vi.fn().mockResolvedValue([]),
      },
      clock: () => new Date('2026-04-03T00:45:00.000Z'),
    });

    const summary = await service.getChefDashboard({
      userId: '3923d332-2155-4aab-ac1b-43e7821ac489',
    });

    expect(summary.todayRevenueAmount).toBe(300);
    expect(summary.weekRevenueAmount).toBe(300);
  });
});
