const request = require('supertest');
const { createApp } = require('../../src/app');
const { signAccessToken } = require('../../src/modules/auth/tokens');
const { createConsumerProfilesRouter } = require('../../src/modules/consumer-profiles/routes');
const { createPreferencesRouter } = require('../../src/modules/preferences/routes');
const { createChefProfilesRouter } = require('../../src/modules/chef-profiles/routes');
const { createKitchensRouter } = require('../../src/modules/kitchens/routes');
const { createMenusRouter } = require('../../src/modules/menus/routes');
const { createAddressesRouter } = require('../../src/modules/addresses/routes');

function createAuthHeader({ userId, role, email = `${role}@example.com` }) {
  return `Bearer ${signAccessToken({ userId, role, email })}`;
}

function createTestApp(services) {
  return createApp({
    routerOptions: {
      consumerProfilesRouter: createConsumerProfilesRouter({
        consumerProfilesService: services.consumerProfilesService,
      }),
      preferencesRouter: createPreferencesRouter({
        preferencesService: services.preferencesService,
      }),
      chefProfilesRouter: createChefProfilesRouter({
        chefProfilesService: services.chefProfilesService,
      }),
      kitchensRouter: createKitchensRouter({
        kitchensService: services.kitchensService,
      }),
      menusRouter: createMenusRouter({
        menusService: services.menusService,
      }),
      addressesRouter: createAddressesRouter({
        addressesService: services.addressesService,
      }),
    },
  });
}

describe('discovery and profile routes', () => {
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
      consumerProfilesService: {
        getProfile: vi.fn(async ({ userId }) => ({
          userId,
          displayName: 'Halim Samy',
          email: 'halim@khalty.app',
          phoneNumber: '+201001234567',
          emailVerifiedAt: '2026-04-10T09:00:00.000Z',
        })),
        updateProfile: vi.fn(async ({ userId, payload }) => ({
          userId,
          displayName: payload.displayName || 'Halim Samy',
          email: payload.email || 'halim@khalty.app',
          phoneNumber: payload.phoneNumber || '+201001234567',
          emailVerifiedAt: '2026-04-10T09:00:00.000Z',
        })),
        getHome: vi.fn(async ({ userId, latitude, longitude, radiusKm }) => ({
          consumerUserId: userId,
          preferences: {
            preferredCuisineTags: ['egyptian'],
            dietaryTags: ['halal'],
          },
          nearbyKitchens: [
            {
              id: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
              name: 'Nile Kitchen',
              slug: 'nile-kitchen',
              description: 'Daily homemade meals',
              deliveryRadiusKm: radiusKm,
              minimumOrderAmount: 120,
              isActive: true,
              isAcceptingOrders: true,
              distanceKm: Math.abs(latitude - longitude),
            },
          ],
        })),
      },
      preferencesService: {
        getPreferences: vi.fn(async () => ({
          preferredCuisineTags: ['egyptian'],
          dietaryTags: ['halal'],
        })),
        updatePreferences: vi.fn(async ({ userId, payload }) => ({
          consumerUserId: userId,
          ...payload,
        })),
      },
      chefProfilesService: {
        getProfile: vi.fn(async ({ userId }) => ({
          userId,
          displayName: 'Chef Mariam',
          bio: 'Slow-cooked family recipes',
          specialtyTags: ['mahshi'],
          isAcceptingOrders: true,
        })),
        updateProfile: vi.fn(async ({ userId, payload }) => ({
          userId,
          ...payload,
        })),
      },
      kitchensService: {
        listNearby: vi.fn(async ({ latitude, longitude, radiusKm }) => ({
          kitchens: [
            {
              id: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
              name: 'Nile Kitchen',
              slug: 'nile-kitchen',
              description: 'Daily homemade meals',
              deliveryRadiusKm: radiusKm,
              minimumOrderAmount: 120,
              isActive: true,
              isAcceptingOrders: true,
              distanceKm: latitude + longitude,
            },
          ],
        })),
        getKitchenById: vi.fn(async ({ kitchenId }) => ({
          id: kitchenId,
          name: 'Nile Kitchen',
          slug: 'nile-kitchen',
          description: 'Daily homemade meals',
          deliveryRadiusKm: 8,
          minimumOrderAmount: 120,
          isActive: true,
          isAcceptingOrders: true,
          chef: {
            displayName: 'Chef Mariam',
            bio: 'Slow-cooked family recipes',
          },
        })),
        getChefKitchen: vi.fn(async ({ userId }) => ({
          id: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
          userId,
          name: 'Nile Kitchen',
          slug: 'nile-kitchen',
          description: 'Daily homemade meals',
          deliveryRadiusKm: 8,
          minimumOrderAmount: 120,
          isActive: true,
          isAcceptingOrders: true,
          chef: {
            displayName: 'Chef Mariam',
            bio: 'Slow-cooked family recipes',
          },
          latitude: 30.0444,
          longitude: 31.2357,
        })),
      },
      menusService: {
        getMenuItemById: vi.fn(async ({ menuItemId }) => ({
          id: menuItemId,
          kitchenId: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
          menuCategoryId: '16529c7d-7b78-4ab6-b715-24604d66c989',
          name: 'Molokhia',
          description: 'Served with rice and chicken',
          priceAmount: 150,
          currency: 'EGP',
          prepMinutes: 90,
          isAvailable: true,
          availableQuantity: 12,
          ingredients: [{ name: 'Molokhia', isOptional: false, sortOrder: 0 }],
        })),
      },
      addressesService: {
        listAddresses: vi.fn(async ({ userId }) => ({
          addresses: [
            {
              id: '8b75a0ff-1b20-41e7-8fc0-90589ca86045',
              consumerProfileId: '8dd1ae01-122f-4363-93f6-69c53dc94388',
              label: 'Home',
              recipientName: 'Halim',
              addressLine1: '1 Tahrir Square',
              city: 'Cairo',
              governorate: 'Cairo',
              coordinates: {
                latitude: 30.0444,
                longitude: 31.2357,
              },
              createdAt: '2026-04-03T00:00:00.000Z',
              updatedAt: '2026-04-03T00:00:00.000Z',
            },
          ],
          consumerUserId: userId,
        })),
        createAddress: vi.fn(async ({ userId, payload }) => ({
          id: '8b75a0ff-1b20-41e7-8fc0-90589ca86045',
          consumerProfileId: '8dd1ae01-122f-4363-93f6-69c53dc94388',
          ...payload,
          createdAt: '2026-04-03T00:00:00.000Z',
          updatedAt: '2026-04-03T00:00:00.000Z',
          consumerUserId: userId,
        })),
        updateAddress: vi.fn(async ({ userId, addressId, payload }) => ({
          id: addressId,
          consumerProfileId: '8dd1ae01-122f-4363-93f6-69c53dc94388',
          label: 'Home',
          recipientName: 'Halim',
          addressLine1: '1 Tahrir Square',
          city: 'Cairo',
          governorate: 'Cairo',
          coordinates: {
            latitude: 30.0444,
            longitude: 31.2357,
          },
          ...payload,
          updatedAt: '2026-04-03T00:00:00.000Z',
          consumerUserId: userId,
        })),
        deleteAddress: vi.fn(async ({ userId, addressId }) => ({
          ok: true,
          addressId,
          consumerUserId: userId,
        })),
      },
    };
  }

  it('returns the consumer home feed for authenticated consumers', async () => {
    const services = createServices();
    const app = createTestApp(services);

    const response = await request(app)
      .get('/consumer/home')
      .query({ latitude: '30.0444', longitude: '31.2357', radiusKm: '8' })
      .set('Authorization', consumerAuthHeader);

    expect(response.statusCode).toBe(200);
    expect(response.body.preferences.preferredCuisineTags).toEqual(['egyptian']);
    expect(response.body.nearbyKitchens).toHaveLength(1);
    expect(services.consumerProfilesService.getHome).toHaveBeenCalledWith({
      userId: 'a5762ef3-4a45-4780-92aa-4d49f2d0d7c5',
      latitude: 30.0444,
      longitude: 31.2357,
      radiusKm: 8,
    });
  });

  it('gets and updates the consumer profile', async () => {
    const services = createServices();
    const app = createTestApp(services);

    const getResponse = await request(app)
      .get('/consumer/profile')
      .set('Authorization', consumerAuthHeader);

    expect(getResponse.statusCode).toBe(200);
    expect(getResponse.body).toEqual({
      userId: 'a5762ef3-4a45-4780-92aa-4d49f2d0d7c5',
      displayName: 'Halim Samy',
      email: 'halim@khalty.app',
      phoneNumber: '+201001234567',
      emailVerifiedAt: '2026-04-10T09:00:00.000Z',
    });

    const putResponse = await request(app)
      .put('/consumer/profile')
      .set('Authorization', consumerAuthHeader)
      .send({
        displayName: 'Halim S.',
        phoneNumber: '+201009998887',
      });

    expect(putResponse.statusCode).toBe(200);
    expect(putResponse.body).toEqual({
      userId: 'a5762ef3-4a45-4780-92aa-4d49f2d0d7c5',
      displayName: 'Halim S.',
      email: 'halim@khalty.app',
      phoneNumber: '+201009998887',
      emailVerifiedAt: '2026-04-10T09:00:00.000Z',
    });
  });

  it('gets and updates consumer preferences', async () => {
    const services = createServices();
    const app = createTestApp(services);

    const getResponse = await request(app)
      .get('/consumer/preferences')
      .set('Authorization', consumerAuthHeader);

    expect(getResponse.statusCode).toBe(200);
    expect(getResponse.body).toEqual({
      preferredCuisineTags: ['egyptian'],
      dietaryTags: ['halal'],
    });

    const putResponse = await request(app)
      .put('/consumer/preferences')
      .set('Authorization', consumerAuthHeader)
      .send({
        preferredCuisineTags: ['levantine'],
        dietaryTags: ['vegetarian'],
      });

    expect(putResponse.statusCode).toBe(200);
    expect(putResponse.body).toEqual({
      consumerUserId: 'a5762ef3-4a45-4780-92aa-4d49f2d0d7c5',
      preferredCuisineTags: ['levantine'],
      dietaryTags: ['vegetarian'],
    });
  });

  it('manages consumer addresses', async () => {
    const services = createServices();
    const app = createTestApp(services);

    const listResponse = await request(app)
      .get('/consumer/addresses')
      .set('Authorization', consumerAuthHeader);
    expect(listResponse.statusCode).toBe(200);
    expect(listResponse.body.addresses).toHaveLength(1);

    const createPayload = {
      label: 'Home',
      recipientName: 'Halim',
      addressLine1: '1 Tahrir Square',
      city: 'Cairo',
      governorate: 'Cairo',
      coordinates: {
        latitude: 30.0444,
        longitude: 31.2357,
      },
    };

    const createResponse = await request(app)
      .post('/consumer/addresses')
      .set('Authorization', consumerAuthHeader)
      .send(createPayload);
    expect(createResponse.statusCode).toBe(201);
    expect(createResponse.body.label).toBe('Home');

    const updateResponse = await request(app)
      .put('/consumer/addresses/8b75a0ff-1b20-41e7-8fc0-90589ca86045')
      .set('Authorization', consumerAuthHeader)
      .send({
        deliveryNotes: 'Call on arrival',
      });
    expect(updateResponse.statusCode).toBe(200);
    expect(updateResponse.body.deliveryNotes).toBe('Call on arrival');

    const deleteResponse = await request(app)
      .delete('/consumer/addresses/8b75a0ff-1b20-41e7-8fc0-90589ca86045')
      .set('Authorization', consumerAuthHeader);
    expect(deleteResponse.statusCode).toBe(200);
    expect(deleteResponse.body).toEqual({
      ok: true,
      addressId: '8b75a0ff-1b20-41e7-8fc0-90589ca86045',
    });
  });

  it('gets and updates the chef profile', async () => {
    const services = createServices();
    const app = createTestApp(services);

    const getResponse = await request(app)
      .get('/chef/profile')
      .set('Authorization', chefAuthHeader);

    expect(getResponse.statusCode).toBe(200);
    expect(getResponse.body.displayName).toBe('Chef Mariam');

    const putResponse = await request(app)
      .put('/chef/profile')
      .set('Authorization', chefAuthHeader)
      .send({
        displayName: 'Chef Mona',
        bio: 'Updated bio',
        specialtyTags: ['fattah'],
        isAcceptingOrders: false,
      });

    expect(putResponse.statusCode).toBe(200);
    expect(putResponse.body).toEqual({
      userId: '3923d332-2155-4aab-ac1b-43e7821ac489',
      displayName: 'Chef Mona',
      bio: 'Updated bio',
      specialtyTags: ['fattah'],
      isAcceptingOrders: false,
    });
  });

  it('lists nearby kitchens and kitchen details for public discovery', async () => {
    const services = createServices();
    const app = createTestApp(services);

    const nearbyResponse = await request(app)
      .get('/kitchens/nearby')
      .query({ latitude: '30.0444', longitude: '31.2357', radiusKm: '10' });

    expect(nearbyResponse.statusCode).toBe(200);
    expect(nearbyResponse.body.kitchens).toHaveLength(1);
    expect(services.kitchensService.listNearby).toHaveBeenCalledWith({
      latitude: 30.0444,
      longitude: 31.2357,
      radiusKm: 10,
    });

    const detailResponse = await request(app).get('/kitchens/a951d85f-55c0-490d-8464-58e4cdb8ea77');
    expect(detailResponse.statusCode).toBe(200);
    expect(detailResponse.body.chef.displayName).toBe('Chef Mariam');
  });

  it('passes the optional search term to nearby discovery', async () => {
    const services = createServices();
    const app = createTestApp(services);

    const response = await request(app)
      .get('/kitchens/nearby')
      .query({ latitude: '30.0444', longitude: '31.2357', radiusKm: '10', search: 'nana' });

    expect(response.statusCode).toBe(200);
    expect(services.kitchensService.listNearby).toHaveBeenCalledWith({
      latitude: 30.0444,
      longitude: 31.2357,
      radiusKm: 10,
      search: 'nana',
    });
  });

  it('returns the authenticated chef kitchen', async () => {
    const services = createServices();
    const app = createTestApp(services);

    const response = await request(app)
      .get('/chef/kitchen')
      .set('Authorization', chefAuthHeader);

    expect(response.statusCode).toBe(200);
    expect(response.body.name).toBe('Nile Kitchen');
    expect(services.kitchensService.getChefKitchen).toHaveBeenCalledWith({
      userId: '3923d332-2155-4aab-ac1b-43e7821ac489',
    });
  });

  it('gets menu item details for public discovery', async () => {
    const services = createServices();
    const app = createTestApp(services);

    const response = await request(app).get('/menu-items/1a30f778-068c-4990-b5a0-d4aab24196e2');

    expect(response.statusCode).toBe(200);
    expect(response.body.name).toBe('Molokhia');
    expect(response.body.ingredients).toHaveLength(1);
  });

  it('rejects unauthenticated and wrong-role access on protected routes', async () => {
    const services = createServices();
    const app = createTestApp(services);

    const unauthenticatedResponse = await request(app).get('/consumer/preferences');
    expect(unauthenticatedResponse.statusCode).toBe(401);

    const wrongRoleResponse = await request(app)
      .get('/chef/profile')
      .set('Authorization', consumerAuthHeader);
    expect(wrongRoleResponse.statusCode).toBe(403);
  });
});
