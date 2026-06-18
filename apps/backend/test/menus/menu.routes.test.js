const request = require('supertest');
const { createApp } = require('../../src/app');
const { signAccessToken } = require('../../src/modules/auth/tokens');
const { createKitchensRouter } = require('../../src/modules/kitchens/routes');
const { createMenusRouter } = require('../../src/modules/menus/routes');
const { createCapacityRouter } = require('../../src/modules/capacity/routes');

function createAuthHeader({ userId, role, email = `${role}@example.com` }) {
  return `Bearer ${signAccessToken({ userId, role, email })}`;
}

function createTestApp(services) {
  return createApp({
    routerOptions: {
      kitchensRouter: createKitchensRouter({
        kitchensService: services.kitchensService,
      }),
      menusRouter: createMenusRouter({
        menusService: services.menusService,
      }),
      capacityRouter: createCapacityRouter({
        capacityService: services.capacityService,
      }),
    },
  });
}

describe('chef kitchen, menu, and capacity routes', () => {
  const chefAuthHeader = createAuthHeader({
    userId: '3923d332-2155-4aab-ac1b-43e7821ac489',
    role: 'chef',
  });
  const consumerAuthHeader = createAuthHeader({
    userId: 'a5762ef3-4a45-4780-92aa-4d49f2d0d7c5',
    role: 'consumer',
  });

  function createServices() {
    return {
      kitchensService: {
        setupKitchen: vi.fn(async ({ userId, payload }) => ({
          id: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
          chefUserId: userId,
          ...payload,
          isActive: true,
        })),
      },
      capacityService: {
        listCapacityDays: vi.fn(async ({ userId }) => ({
          kitchenId: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
          days: [
            {
              id: '2d7c22bc-ac4e-46d0-84a9-8899017badb8',
              capacityDate: '2026-04-04',
              maxOrders: 20,
              reservedOrders: 4,
              isClosed: false,
              orderCutoffTime: '23:00',
              perDishLimits: [],
            },
          ],
          chefUserId: userId,
        })),
        updateCapacityDay: vi.fn(async ({ userId, capacityDate, payload }) => ({
          id: '2d7c22bc-ac4e-46d0-84a9-8899017badb8',
          capacityDate,
          reservedOrders: 4,
          chefUserId: userId,
          orderCutoffTime: payload.orderCutoffTime,
          perDishLimits: [],
          ...payload,
        })),
      },
      menusService: {
        listKitchenMenu: vi.fn(async ({ kitchenId }) => ({
          kitchenId,
          sections: [
            {
              categoryLabel: 'Trays',
              categorySlug: 'trays',
              itemCount: 1,
              items: [
                {
                  id: '1a30f778-068c-4990-b5a0-d4aab24196e2',
                  kitchenId,
                  menuCategoryId: '16529c7d-7b78-4ab6-b715-24604d66c989',
                  name: 'Molokhia',
                  description: 'Served with rice and chicken',
                  priceAmount: 150,
                  currency: 'EGP',
                  prepMinutes: 90,
                  isAvailable: true,
                  availableQuantity: 12,
                  ingredients: [{ name: 'Molokhia', isOptional: false, sortOrder: 0 }],
                  categoryLabel: 'Trays',
                  categorySlug: 'trays',
                  imageUrl: 'https://example.com/molokhia.jpg',
                },
              ],
            },
          ],
        })),
        listChefMenuItems: vi.fn(async ({ userId }) => ({
          kitchenId: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
          menuItems: [
            {
              id: '1a30f778-068c-4990-b5a0-d4aab24196e2',
              menuCategoryId: '16529c7d-7b78-4ab6-b715-24604d66c989',
              name: 'Molokhia',
              description: 'Served with rice and chicken',
              priceAmount: 150,
              currency: 'EGP',
              prepMinutes: 90,
              isAvailable: true,
              availableQuantity: 12,
              imageUrl: 'data:image/jpeg;base64,abc',
              ingredients: [{ name: 'Molokhia', isOptional: false, sortOrder: 0 }],
            },
          ],
          chefUserId: userId,
        })),
        createMenuItem: vi.fn(async ({ userId, payload }) => ({
          id: '1a30f778-068c-4990-b5a0-d4aab24196e2',
          chefUserId: userId,
          currency: 'EGP',
          isAvailable: true,
          ...payload,
        })),
        updateMenuItem: vi.fn(async ({ userId, menuItemId, payload }) => ({
          id: menuItemId,
          chefUserId: userId,
          ...payload,
        })),
        updateMenuItemAvailability: vi.fn(async ({ userId, menuItemId, isAvailable }) => ({
          id: menuItemId,
          chefUserId: userId,
          isAvailable,
        })),
        deleteMenuItem: vi.fn(async () => undefined),
      },
    };
  }

  it('sets up the chef kitchen', async () => {
    const services = createServices();
    const app = createTestApp(services);

    const response = await request(app)
      .post('/chef/setup-kitchen')
      .set('Authorization', chefAuthHeader)
      .send({
        name: 'Nile Kitchen',
        slug: 'nile-kitchen',
        description: 'Daily homemade meals',
        latitude: 30.0444,
        longitude: 31.2357,
        deliveryRadiusKm: 8,
        minimumOrderAmount: 120,
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.name).toBe('Nile Kitchen');
  });

  it('gets and updates chef capacity', async () => {
    const services = createServices();
    const app = createTestApp(services);

    const getResponse = await request(app)
      .get('/chef/capacity')
      .set('Authorization', chefAuthHeader);
    expect(getResponse.statusCode).toBe(200);
    expect(getResponse.body.days).toHaveLength(1);

    const putResponse = await request(app)
      .put('/chef/capacity/2026-04-04')
      .set('Authorization', chefAuthHeader)
      .send({
        maxOrders: 25,
        isClosed: true,
        orderCutoffTime: '23:00',
        perDishLimits: [],
      });
    expect(putResponse.statusCode).toBe(200);
    expect(putResponse.body).toEqual({
      id: '2d7c22bc-ac4e-46d0-84a9-8899017badb8',
      capacityDate: '2026-04-04',
      reservedOrders: 4,
      chefUserId: '3923d332-2155-4aab-ac1b-43e7821ac489',
      maxOrders: 25,
      isClosed: true,
      orderCutoffTime: '23:00',
      perDishLimits: [],
    });
  });

  it('lists, creates, updates, and toggles chef menu items', async () => {
    const services = createServices();
    const app = createTestApp(services);

    const listResponse = await request(app)
      .get('/chef/menu-items')
      .set('Authorization', chefAuthHeader);
    expect(listResponse.statusCode).toBe(200);
    expect(listResponse.body.menuItems).toHaveLength(1);

    const createPayload = {
      menuCategoryId: '16529c7d-7b78-4ab6-b715-24604d66c989',
      name: 'Molokhia',
      description: 'Served with rice and chicken',
      priceAmount: 150,
      prepMinutes: 90,
      availableQuantity: 12,
      imageUrl: 'data:image/jpeg;base64,abc',
      ingredients: [{ name: 'Molokhia', isOptional: false, sortOrder: 0 }],
    };

    const createResponse = await request(app)
      .post('/chef/menu-items')
      .set('Authorization', chefAuthHeader)
      .send(createPayload);
    expect(createResponse.statusCode).toBe(201);
    expect(createResponse.body.name).toBe('Molokhia');

    const updateResponse = await request(app)
      .put('/chef/menu-items/1a30f778-068c-4990-b5a0-d4aab24196e2')
      .set('Authorization', chefAuthHeader)
      .send({
        priceAmount: 165,
        description: 'Updated description',
      });
    expect(updateResponse.statusCode).toBe(200);
    expect(updateResponse.body).toEqual({
      id: '1a30f778-068c-4990-b5a0-d4aab24196e2',
      chefUserId: '3923d332-2155-4aab-ac1b-43e7821ac489',
      priceAmount: 165,
      description: 'Updated description',
    });

    const availabilityResponse = await request(app)
      .patch('/chef/menu-items/1a30f778-068c-4990-b5a0-d4aab24196e2/availability')
      .set('Authorization', chefAuthHeader)
      .send({
        isAvailable: false,
      });
    expect(availabilityResponse.statusCode).toBe(200);
    expect(availabilityResponse.body).toEqual({
      id: '1a30f778-068c-4990-b5a0-d4aab24196e2',
      chefUserId: '3923d332-2155-4aab-ac1b-43e7821ac489',
      isAvailable: false,
    });

    const deleteResponse = await request(app)
      .delete('/chef/menu-items/1a30f778-068c-4990-b5a0-d4aab24196e2')
      .set('Authorization', chefAuthHeader);
    expect(deleteResponse.statusCode).toBe(204);
    expect(services.menusService.deleteMenuItem).toHaveBeenCalledWith({
      userId: '3923d332-2155-4aab-ac1b-43e7821ac489',
      menuItemId: '1a30f778-068c-4990-b5a0-d4aab24196e2',
    });
  });

  it('lists the public kitchen menu for consumer pages', async () => {
    const services = createServices();
    const app = createTestApp(services);

    const response = await request(app).get('/kitchens/a951d85f-55c0-490d-8464-58e4cdb8ea77/menu');

    expect(response.statusCode).toBe(200);
    expect(response.body.kitchenId).toBe('a951d85f-55c0-490d-8464-58e4cdb8ea77');
    expect(response.body.sections).toHaveLength(1);
    expect(response.body.sections[0].items[0].name).toBe('Molokhia');
  });

  it('rejects consumers on chef menu and capacity routes', async () => {
    const services = createServices();
    const app = createTestApp(services);

    const menuResponse = await request(app)
      .get('/chef/menu-items')
      .set('Authorization', consumerAuthHeader);
    expect(menuResponse.statusCode).toBe(403);

    const capacityResponse = await request(app)
      .get('/chef/capacity')
      .set('Authorization', consumerAuthHeader);
    expect(capacityResponse.statusCode).toBe(403);
  });
});
