const request = require('supertest');
const { createApp } = require('../../src/app');
const { signAccessToken } = require('../../src/modules/auth/tokens');
const { createOrdersRouter } = require('../../src/modules/orders/routes');
const { createReviewsRouter } = require('../../src/modules/reviews/routes');

function createAuthHeader({ userId, role, email = `${role}@example.com` }) {
  return `Bearer ${signAccessToken({ userId, role, email })}`;
}

function createTestApp(services) {
  return createApp({
    routerOptions: {
      ordersRouter: createOrdersRouter({ ordersService: services.ordersService }),
      reviewsRouter: createReviewsRouter({ reviewsService: services.reviewsService }),
    },
  });
}

describe('order lifecycle routes', () => {
  const consumerAuthHeader = createAuthHeader({
    userId: 'a5762ef3-4a45-4780-92aa-4d49f2d0d7c5',
    role: 'consumer',
  });
  const chefAuthHeader = createAuthHeader({
    userId: '3923d332-2155-4aab-ac1b-43e7821ac489',
    role: 'chef',
  });

  function createServices() {
    return {
      ordersService: {
        listOrders: vi.fn(async () => ({
          orders: [
            {
              id: '86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d',
              status: 'confirmed',
              deliveryDate: '2026-04-04',
              finalTotalAmount: 325,
              currency: 'EGP',
              kitchenId: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
              kitchenName: 'Nile Kitchen',
            },
          ],
        })),
        getOrderById: vi.fn(async ({ orderId }) => ({
          id: orderId,
          consumerUserId: 'a5762ef3-4a45-4780-92aa-4d49f2d0d7c5',
          kitchenId: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
          consumerAddressId: '8b75a0ff-1b20-41e7-8fc0-90589ca86045',
          status: 'confirmed',
          codSettlementStatus: 'pending_collection',
          subtotalAmount: 300,
          deliveryFeeAmount: 20,
          platformFeeAmount: 5,
          finalTotalAmount: 325,
          currency: 'EGP',
          deliveryDate: '2026-04-04',
          quoteHash: 'quote-hash-123',
          placedAt: '2026-04-03T00:00:00.000Z',
          items: [
            {
              menuItemId: '1a30f778-068c-4990-b5a0-d4aab24196e2',
              itemName: 'Molokhia',
              unitPriceAmount: 150,
              quantity: 2,
              lineTotalAmount: 300,
            },
          ],
        })),
        updateOrderStatus: vi.fn(async ({ orderId, status }) => ({
          id: orderId,
          status,
          updatedAt: '2026-04-03T00:05:00.000Z',
        })),
      },
      reviewsService: {
        createReview: vi.fn(async ({ orderId, payload, userId }) => ({
          id: '67658978-f854-42ef-b5ea-cc7dce1b5d07',
          orderId,
          consumerUserId: userId,
          kitchenId: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
          chefRating: payload.chefRating,
          comment: payload.comment || null,
          feedbackTags: payload.feedbackTags || [],
          itemRatings: payload.itemRatings || [],
        })),
      },
    };
  }

  it('lists and fetches consumer orders', async () => {
    const services = createServices();
    const app = createTestApp(services);

    const listResponse = await request(app).get('/orders').set('Authorization', consumerAuthHeader);
    expect(listResponse.statusCode).toBe(200);
    expect(listResponse.body.orders).toHaveLength(1);

    const detailResponse = await request(app)
      .get('/orders/86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d')
      .set('Authorization', consumerAuthHeader);
    expect(detailResponse.statusCode).toBe(200);
    expect(detailResponse.body.status).toBe('confirmed');
  });

  it('lists and fetches chef orders', async () => {
    const services = createServices();
    services.ordersService.listChefOrders = vi.fn(async () => ({
      orders: [
        {
          id: '86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d',
          status: 'confirmed',
          deliveryDate: '2026-04-04',
          finalTotalAmount: 325,
          currency: 'EGP',
          consumerUserId: 'a5762ef3-4a45-4780-92aa-4d49f2d0d7c5',
          consumerDisplayName: 'Halim Samy',
        },
      ],
    }));
    const app = createTestApp(services);

    const listResponse = await request(app).get('/chef/orders').set('Authorization', chefAuthHeader);
    expect(listResponse.statusCode).toBe(200);
    expect(listResponse.body.orders).toHaveLength(1);
    expect(services.ordersService.listChefOrders).toHaveBeenCalledWith({
      userId: '3923d332-2155-4aab-ac1b-43e7821ac489',
    });

    const detailResponse = await request(app)
      .get('/chef/orders/86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d')
      .set('Authorization', chefAuthHeader);

    expect(detailResponse.statusCode).toBe(200);
    expect(detailResponse.body.id).toBe('86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d');
    expect(services.ordersService.getOrderById).toHaveBeenCalledWith({
      userId: '3923d332-2155-4aab-ac1b-43e7821ac489',
      orderId: '86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d',
      actorRole: 'chef',
    });
  });

  it('lets the consumer cancel before preparing', async () => {
    const services = createServices();
    const app = createTestApp(services);

    const response = await request(app)
      .patch('/orders/86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d/status')
      .set('Authorization', consumerAuthHeader)
      .send({
        status: 'cancelled',
      });

    expect(response.statusCode).toBe(200);
    expect(response.body).toEqual({
      id: '86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d',
      status: 'cancelled',
      updatedAt: '2026-04-03T00:05:00.000Z',
    });
  });

  it('lets the chef update order statuses through delivered', async () => {
    const services = createServices();
    const app = createTestApp(services);

    const response = await request(app)
      .patch('/chef/orders/86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d/status')
      .set('Authorization', chefAuthHeader)
      .send({
        status: 'delivered',
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.status).toBe('delivered');
  });

  it('returns a pricing mismatch when checkout pricing changed', async () => {
    const services = createServices();
    services.ordersService.createOrder = vi.fn().mockRejectedValue(
      Object.assign(new Error('Checkout price changed. Refresh quote.'), {
        statusCode: 409,
        code: 'PRICING_MISMATCH',
        details: {
          quoteHash: 'new-quote-hash',
        },
      })
    );
    const app = createApp({
      routerOptions: {
        ordersRouter: createOrdersRouter({ ordersService: services.ordersService }),
      },
    });

    const response = await request(app)
      .post('/orders')
      .set('Authorization', consumerAuthHeader)
      .set('Idempotency-Key', 'idem-456')
      .send({
        kitchenId: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
        consumerAddressId: '8b75a0ff-1b20-41e7-8fc0-90589ca86045',
        cartVersion: 2,
        deliveryDate: '2026-04-04',
        quoteHash: 'stale-quote-hash',
        quoteExpiresAt: '2026-04-03T00:10:00.000Z',
      });

    expect(response.statusCode).toBe(409);
    expect(response.body).toEqual({
      error: 'Checkout price changed. Refresh quote.',
      code: 'PRICING_MISMATCH',
      details: {
        quoteHash: 'new-quote-hash',
      },
    });
  });

  it('creates a delivered-order review', async () => {
    const services = createServices();
    const app = createTestApp(services);

    const response = await request(app)
      .post('/orders/86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d/review')
      .set('Authorization', consumerAuthHeader)
      .send({
        orderId: '86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d',
        chefRating: 5,
        comment: 'Excellent meal',
        feedbackTags: ['Warm delivery', 'Fresh food'],
        itemRatings: [
          {
            menuItemId: '1a30f778-068c-4990-b5a0-d4aab24196e2',
            rating: 5,
          },
        ],
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.chefRating).toBe(5);
    expect(response.body.feedbackTags).toEqual(['Warm delivery', 'Fresh food']);
    expect(services.reviewsService.createReview).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: expect.objectContaining({
          itemRatings: [
            {
              menuItemId: '1a30f778-068c-4990-b5a0-d4aab24196e2',
              rating: 5,
            },
          ],
        }),
      })
    );
  });
});
