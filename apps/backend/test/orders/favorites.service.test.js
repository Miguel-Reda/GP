const { createFavoritesService } = require('../../src/modules/favorites/service');

describe('createFavoritesService', () => {
  it('returns a domain 404 when the kitchen does not exist', async () => {
    const service = createFavoritesService({
      db: vi.fn(() => {
        throw new Error('db should not be called');
      }),
      findKitchenById: vi.fn().mockResolvedValue(null),
    });

    await expect(
      service.createFavorite({
        userId: 'a5762ef3-4a45-4780-92aa-4d49f2d0d7c5',
        payload: {
          kitchenId: 'a951d85f-55c0-490d-8464-58e4cdb8ea77',
        },
      })
    ).rejects.toMatchObject({
      statusCode: 404,
      message: 'Kitchen was not found',
    });
  });
});
