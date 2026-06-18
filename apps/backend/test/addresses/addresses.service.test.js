const { createAddressesService } = require('../../src/modules/addresses/service');

function createDbMock({
  consumerProfile = { id: 'profile-1' },
  listedAddresses = [],
  addressCount = '0',
  deleted = 1,
} = {}) {
  const db = vi.fn((tableName) => {
    if (tableName === 'consumer_profiles') {
      return {
        where: vi.fn(() => ({
          first: vi.fn().mockResolvedValue(consumerProfile),
        })),
      };
    }

    if (tableName === 'consumer_addresses') {
      return {
        select: vi.fn(() => ({
          where: vi.fn(() => ({
            orderBy: vi.fn().mockResolvedValue(listedAddresses),
          })),
        })),
        where: vi.fn(() => ({
          count: vi.fn().mockResolvedValue([{ count: addressCount }]),
          del: vi.fn().mockResolvedValue(deleted),
        })),
      };
    }

    throw new Error(`Unexpected table: ${tableName}`);
  });

  db.raw = vi.fn((value) => value);
  db.fn = {
    now: vi.fn(),
  };

  return db;
}

describe('createAddressesService', () => {
  it('returns an empty address list for consumers with no saved addresses', async () => {
    const db = createDbMock({
      listedAddresses: [],
    });
    const service = createAddressesService({ db });

    await expect(
      service.listAddresses({
        userId: 'consumer-user-1',
      })
    ).resolves.toEqual({
      addresses: [],
    });
  });

  it('rejects deleting the final remaining address', async () => {
    const db = createDbMock({
      addressCount: '1',
    });
    const service = createAddressesService({ db });

    await expect(
      service.deleteAddress({
        userId: 'consumer-user-1',
        addressId: 'address-1',
      })
    ).rejects.toMatchObject({
      statusCode: 409,
      message: 'At least one address is required.',
    });
  });
});
