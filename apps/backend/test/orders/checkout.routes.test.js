const request = require('supertest');
const { createApp } = require('../../src/app');
const { signAccessToken } = require('../../src/modules/auth/tokens');
const { createCartRouter } = require('../../src/modules/cart/routes');
const { createFavoritesRouter } = require('../../src/modules/favorites/routes');
const { createPricingRouter } = require('../../src/modules/pricing/routes');
const { createOrdersRouter } = require('../../src/modules/orders/routes');

function createAuthHeader({ userId, role, email = `${role}@example.com` }) {
  return `Bearer ${signAccessToken({ userId, role, email })}`;
}

function createTestApp(services) {
  return createApp({
    routerOptions: {
      cartRouter: createCartRouter({ cartService: services.cartService }),
      favoritesRouter: createFavoritesRouter({ favoritesService: services.favoritesService }),
      pricingRouter: createPricingRouter({ pricingService: services.pricingService }),
      ordersRouter: createOrdersRouter({ ordersService: services.ordersService }),
    },
  });
}

describe('checkout routes', () => {
  const consumerAuthHeader = createAuthHeader({
    userId: 'a5762ef3-4a45-4780-92aa-4d49f2d0d7c5',
    role: 'consumer',
  });

  function createServices() {
    return {
      cartService: {
        getCart: vi.fn(async ({ userId }) => ({
          cart: {
            id: '9f8e43db-8a40-4d48-8cab-8f40806295bc',
            consumerUserId: userId,
            kitchenId: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
            cartVersion: 2,
            items: [
              {
                menuItemId: '1a30f778-068c-4990-b5a0-d4aab24196e2',
                itemName: 'Molokhia',
                unitPriceAmount: 150,
                quantity: 2,
              },
            ],
            subtotalAmount: 300,
            currency: 'EGP',
          },
        })),
        updateCart: vi.fn(async ({ userId, payload }) => ({
          cart: {
            id: '9f8e43db-8a40-4d48-8cab-8f40806295bc',
            consumerUserId: userId,
            kitchenId: payload.kitchenId || 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
            cartVersion: payload.operation === 'clear' ? payload.cartVersion + 1 : payload.cartVersion + 1,
            items:
              payload.operation === 'clear'
                ? []
                : payload.items.map((item) => ({
                    ...item,
                    itemName: item.itemName || 'Molokhia',
                    unitPriceAmount: item.unitPriceAmount || 150,
                  })),
            subtotalAmount: payload.operation === 'clear' ? 0 : 300,
            currency: 'EGP',
          },
        })),
      },
      favoritesService: {
        listFavorites: vi.fn(async () => ({
          favorites: [
            {
              id: '8cf20c5f-e4bf-41f7-b4cc-5946a31f2f67',
              kitchenId: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
              kitchenName: 'Nile Kitchen',
              chefDisplayName: 'Chef Mariam',
              isFavorite: true,
              createdAt: '2026-04-03T00:00:00.000Z',
            },
          ],
        })),
        createFavorite: vi.fn(async ({ payload }) => ({
          id: '8cf20c5f-e4bf-41f7-b4cc-5946a31f2f67',
          kitchenId: payload.kitchenId,
          kitchenName: 'Nile Kitchen',
          chefDisplayName: 'Chef Mariam',
          isFavorite: true,
          createdAt: '2026-04-03T00:00:00.000Z',
        })),
        deleteFavorite: vi.fn(async ({ favoriteId }) => ({
          ok: true,
          favoriteId,
        })),
      },
      pricingService: {
        quote: vi.fn(async () => ({
          quoteHash: 'quote-hash-123',
          pricingVersion: 1,
          subtotalAmount: 300,
          deliveryFeeAmount: 20,
          platformFeeAmount: 5,
          finalTotalAmount: 325,
          currency: 'EGP',
          distanceKm: 3.4,
          estimatedDeliveryMinutes: 45,
          degraded: false,
          calculatedAt: '2026-04-03T00:00:00.000Z',
          expiresAt: '2026-04-03T00:10:00.000Z',
        })),
      },
      ordersService: {
        createOrder: vi.fn(async ({ idempotencyKey }) => ({
          id: '86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d',
          consumerUserId: 'a5762ef3-4a45-4780-92aa-4d49f2d0d7c5',
          kitchenId: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
          consumerAddressId: '8b75a0ff-1b20-41e7-8fc0-90589ca86045',
          status: 'pending',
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
          idempotencyKey,
        })),
      },
    };
  }

  it('gets and replaces the consumer cart', async () => {
    const services = createServices();
    const app = createTestApp(services);

    const getResponse = await request(app).get('/cart').set('Authorization', consumerAuthHeader);

    expect(getResponse.statusCode).toBe(200);
    expect(getResponse.body.cart.cartVersion).toBe(2);

    const putResponse = await request(app)
      .put('/cart')
      .set('Authorization', consumerAuthHeader)
      .send({
        operation: 'replace',
        kitchenId: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
        cartVersion: 2,
        items: [
          {
            menuItemId: '1a30f778-068c-4990-b5a0-d4aab24196e2',
            quantity: 2,
          },
        ],
      });

    expect(putResponse.statusCode).toBe(200);
    expect(putResponse.body.cart.cartVersion).toBe(3);
  });

  it('clears the consumer cart', async () => {
    const services = createServices();
    const app = createTestApp(services);

    const response = await request(app)
      .put('/cart')
      .set('Authorization', consumerAuthHeader)
      .send({
        operation: 'clear',
        cartVersion: 2,
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.cart.items).toEqual([]);
    expect(response.body.cart.subtotalAmount).toBe(0);
  });

  it('returns a cross-kitchen conflict when the cart belongs to another kitchen', async () => {
    const services = createServices();
    services.cartService.updateCart.mockRejectedValueOnce(
      Object.assign(new Error('Clear current cart before adding items from another kitchen.'), {
        statusCode: 409,
        code: 'CART_KITCHEN_CONFLICT',
        details: {
          currentKitchenId: '49afde0f-0c4b-4aa3-88ef-a6fd61e6db30',
        },
      })
    );
    const app = createTestApp(services);

    const response = await request(app)
      .put('/cart')
      .set('Authorization', consumerAuthHeader)
      .send({
        operation: 'replace',
        kitchenId: '978af406-d4eb-4122-bbcc-14b4bd4bd2e0',
        cartVersion: 2,
        items: [
          {
            menuItemId: '1a30f778-068c-4990-b5a0-d4aab24196e2',
            quantity: 1,
          },
        ],
      });

    expect(response.statusCode).toBe(409);
    expect(response.body).toEqual({
      error: 'Clear current cart before adding items from another kitchen.',
      code: 'CART_KITCHEN_CONFLICT',
      details: {
        currentKitchenId: '49afde0f-0c4b-4aa3-88ef-a6fd61e6db30',
      },
    });
  });

  it('lists, creates, and deletes favorites', async () => {
    const services = createServices();
    const app = createTestApp(services);

    const listResponse = await request(app).get('/favorites').set('Authorization', consumerAuthHeader);
    expect(listResponse.statusCode).toBe(200);
    expect(listResponse.body.favorites).toHaveLength(1);

    const createResponse = await request(app)
      .post('/favorites')
      .set('Authorization', consumerAuthHeader)
      .send({
        kitchenId: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
      });
    expect(createResponse.statusCode).toBe(201);
    expect(createResponse.body.kitchenId).toBe('a951d85f-55c0-490d-8464-58e4cdb8ea77');

    const deleteResponse = await request(app)
      .delete('/favorites/8cf20c5f-e4bf-41f7-b4cc-5946a31f2f67')
      .set('Authorization', consumerAuthHeader);
    expect(deleteResponse.statusCode).toBe(200);
    expect(deleteResponse.body).toEqual({
      ok: true,
      favoriteId: '8cf20c5f-e4bf-41f7-b4cc-5946a31f2f67',
    });
  });

  it('quotes pricing and creates an order with an idempotency key', async () => {
    const services = createServices();
    const app = createTestApp(services);

    const quoteResponse = await request(app)
      .post('/pricing/quote')
      .set('Authorization', consumerAuthHeader)
      .send({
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
      });

    expect(quoteResponse.statusCode).toBe(200);
    expect(quoteResponse.body.finalTotalAmount).toBe(325);

    const orderResponse = await request(app)
      .post('/orders')
      .set('Authorization', consumerAuthHeader)
      .set('Idempotency-Key', 'idem-123')
      .send({
        kitchenId: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
        consumerAddressId: '8b75a0ff-1b20-41e7-8fc0-90589ca86045',
        cartVersion: 2,
        deliveryDate: '2026-04-04',
        quoteHash: 'quote-hash-123',
        quoteExpiresAt: '2026-04-03T00:10:00.000Z',
      });

    expect(orderResponse.statusCode).toBe(201);
    expect(orderResponse.body.id).toBe('86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d');
    expect(services.ordersService.createOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'a5762ef3-4a45-4780-92aa-4d49f2d0d7c5',
        idempotencyKey: 'idem-123',
      })
    );
  });
});
