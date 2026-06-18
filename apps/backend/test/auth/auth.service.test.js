const { verifyAccessToken } = require('../../src/modules/auth/tokens');
const { AUTH_TOKEN_TYPES, createAuthService } = require('../../src/modules/auth/service');

describe('createAuthService', () => {
  it('creates signup data inside one transaction and returns a delivery token', async () => {
    const trx = { name: 'signup-transaction' };
    const repository = {
      withTransaction: vi.fn(async (work) => work(trx)),
      findUserRecordByEmail: vi.fn().mockResolvedValue(null),
      createSignupAccount: vi.fn().mockResolvedValue({
        id: '8d6624aa-4f68-4dbc-b4d6-dcea4d759cc5',
        email: 'consumer@example.com',
        role: 'consumer',
        displayName: 'Consumer One',
        emailVerifiedAt: null,
      }),
      createAuthToken: vi.fn().mockResolvedValue({}),
    };
    const service = createAuthService({
      repository,
      clock: () => new Date('2026-04-03T00:00:00.000Z'),
    });

    const result = await service.signup({
      role: 'consumer',
      email: 'consumer@example.com',
      password: 'password123',
      displayName: 'Consumer One',
    });

    expect(repository.withTransaction).toHaveBeenCalledTimes(1);
    expect(repository.createSignupAccount).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'consumer@example.com',
        role: 'consumer',
      }),
      trx
    );
    expect(repository.createAuthToken).toHaveBeenCalledWith(
      expect.objectContaining({
        tokenType: AUTH_TOKEN_TYPES.EMAIL_VERIFICATION,
      }),
      trx
    );
    expect(repository.createAuthToken).toHaveBeenCalledWith(
      expect.objectContaining({
        tokenType: AUTH_TOKEN_TYPES.REFRESH,
      }),
      trx
    );
    expect(result.session.user.email).toBe('consumer@example.com');
    expect(result.emailVerificationToken).toBeTruthy();
  });

  it('issues an access token that authenticates the signed up user', async () => {
    const trx = { name: 'signup-transaction' };
    const repository = {
      withTransaction: vi.fn(async (work) => work(trx)),
      findUserRecordByEmail: vi.fn().mockResolvedValue(null),
      createSignupAccount: vi.fn().mockResolvedValue({
        id: '8d6624aa-4f68-4dbc-b4d6-dcea4d759cc5',
        email: 'consumer@example.com',
        role: 'consumer',
        displayName: 'Consumer One',
        emailVerifiedAt: null,
      }),
      createAuthToken: vi.fn().mockResolvedValue({}),
    };
    const service = createAuthService({
      repository,
      clock: () => new Date('2026-04-03T00:00:00.000Z'),
    });

    const result = await service.signup({
      role: 'consumer',
      email: 'consumer@example.com',
      password: 'password123',
      displayName: 'Consumer One',
    });

    expect(verifyAccessToken(result.session.accessToken, {
      clock: () => new Date('2026-04-03T00:05:00.000Z'),
    })).toEqual({
      userId: '8d6624aa-4f68-4dbc-b4d6-dcea4d759cc5',
      role: 'consumer',
      email: 'consumer@example.com',
      expiresAt: expect.any(String),
    });
  });

  it('creates password reset tokens inside one transaction and exposes the delivery token', async () => {
    const trx = { name: 'password-reset-transaction' };
    const repository = {
      withTransaction: vi.fn(async (work) => work(trx)),
      findUserRecordByEmail: vi.fn().mockResolvedValue({
        id: '31363ab9-a62e-4ccc-9288-27dd9eb65f6d',
        email: 'reset@example.com',
      }),
      revokeAuthTokensForUser: vi.fn().mockResolvedValue(undefined),
      createAuthToken: vi.fn().mockResolvedValue({}),
    };
    const service = createAuthService({
      repository,
      clock: () => new Date('2026-04-03T00:00:00.000Z'),
    });

    const result = await service.requestPasswordReset({
      email: 'reset@example.com',
    });

    expect(repository.withTransaction).toHaveBeenCalledTimes(1);
    expect(repository.revokeAuthTokensForUser).toHaveBeenCalledWith(
      expect.objectContaining({
        tokenType: AUTH_TOKEN_TYPES.PASSWORD_RESET,
      }),
      trx
    );
    expect(repository.createAuthToken).toHaveBeenCalledWith(
      expect.objectContaining({
        tokenType: AUTH_TOKEN_TYPES.PASSWORD_RESET,
      }),
      trx
    );
    expect(result).toEqual({
      ok: true,
      passwordResetToken: expect.any(String),
    });
  });
});
