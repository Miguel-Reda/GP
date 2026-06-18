const { env } = require('../../config/env');
const { createAuthRepository } = require('./repository');
const {
  createSessionTokenSet,
  generateNumericCode,
  hashPassword,
  hashToken,
  verifyPassword,
} = require('./tokens');

const AUTH_TOKEN_TYPES = Object.freeze({
  REFRESH: 'refresh',
  EMAIL_VERIFICATION: 'email_verification',
  PASSWORD_RESET: 'password_reset',
});

function createHttpError(statusCode, message, code) {
  const error = new Error(message);
  error.statusCode = statusCode;

  if (code) {
    error.code = code;
  }

  return error;
}

function toDateInFuture({ hours = 0, days = 0, seconds = 0 } = {}) {
  const expiresAt = new Date();
  expiresAt.setSeconds(expiresAt.getSeconds() + seconds);
  expiresAt.setHours(expiresAt.getHours() + hours);
  expiresAt.setDate(expiresAt.getDate() + days);
  return expiresAt;
}

function createAuthService({
  repository = createAuthRepository(),
  clock = () => new Date(),
  accessTokenTtlSeconds = env.authAccessTokenTtlSeconds,
  refreshTokenTtlDays = env.authRefreshTokenTtlDays,
  emailVerificationTtlHours = env.authEmailVerificationTtlHours,
  passwordResetTtlHours = env.authPasswordResetTtlHours,
} = {}) {
  function buildSession(user, refreshToken, accessToken) {
    return {
      tokenType: 'Bearer',
      accessToken,
      refreshToken,
      expiresInSeconds: accessTokenTtlSeconds,
      user,
    };
  }

  async function issueSession(user, trx) {
    const { accessToken, refreshToken } = createSessionTokenSet(user, {
      issuedAt: clock(),
      expiresInSeconds: accessTokenTtlSeconds,
    });

    await repository.createAuthToken(
      {
        userId: user.id,
        tokenHash: hashToken(refreshToken),
        tokenType: AUTH_TOKEN_TYPES.REFRESH,
        expiresAt: toDateInFuture({ days: refreshTokenTtlDays }),
      },
      trx
    );

    return buildSession(user, refreshToken, accessToken);
  }

  async function requireUserByEmail(email, trx) {
    const user = await repository.findUserRecordByEmail(email, trx);

    if (!user) {
      throw createHttpError(401, 'Invalid email or password');
    }

    return user;
  }

  async function signup(payload) {
    const normalizedEmail = payload.email.toLowerCase();

    const existing = await repository.findUserRecordByEmail(normalizedEmail);

    if (existing) {
      throw createHttpError(409, 'Email already in use');
    }

    return repository.withTransaction(async (trx) => {
      const user = await repository.createSignupAccount(
        {
          email: normalizedEmail,
          passwordHash: hashPassword(payload.password),
          role: payload.role,
          displayName: payload.displayName,
          phoneNumber: payload.phoneNumber,
        },
        trx
      );

      const emailVerificationToken = generateNumericCode(6);

      await repository.createAuthToken(
        {
          userId: user.id,
          tokenHash: hashToken(emailVerificationToken),
          tokenType: AUTH_TOKEN_TYPES.EMAIL_VERIFICATION,
          expiresAt: toDateInFuture({ hours: emailVerificationTtlHours }),
        },
        trx
      );

      const session = await issueSession(user, trx);

      return {
        session,
        emailVerificationToken,
      };
    });
  }

  async function verifyEmail({ token }) {
    const tokenHash = hashToken(token);
    const authToken = await repository.findAuthTokenByHash({
      tokenHash,
      tokenType: AUTH_TOKEN_TYPES.EMAIL_VERIFICATION,
    });

    if (!authToken || authToken.revoked_at || authToken.consumed_at || new Date(authToken.expires_at) <= clock()) {
      throw createHttpError(400, 'Invalid or expired verification token');
    }

    await repository.consumeAuthToken(authToken.id, clock());
    await repository.updateUserEmailVerifiedAt(authToken.user_id, clock());

    const user = await repository.findUserRecordById(authToken.user_id);
    const hydratedUser = await repository.findUserByEmail(user.email);
    return issueSession(hydratedUser);
  }

  async function login({ email, password }) {
    const user = await requireUserByEmail(email);

    if (!verifyPassword(password, user.password_hash)) {
      throw createHttpError(401, 'Invalid email or password');
    }

    if (!user.email_verified_at) {
      throw createHttpError(403, 'Email address must be verified');
    }

    const hydratedUser = await repository.findUserByEmail(user.email);
    return issueSession(hydratedUser);
  }

  async function refresh({ refreshToken }) {
    const tokenHash = hashToken(refreshToken);
    const authToken = await repository.findAuthTokenByHash({
      tokenHash,
      tokenType: AUTH_TOKEN_TYPES.REFRESH,
    });

    if (!authToken || authToken.revoked_at || new Date(authToken.expires_at) <= clock()) {
      throw createHttpError(401, 'Invalid refresh token');
    }

    await repository.touchAuthToken(authToken.id, clock());
    await repository.revokeAuthToken(authToken.id, clock(), 'rotated');

    const user = await repository.findUserByEmail((await repository.findUserRecordById(authToken.user_id)).email);
    return issueSession(user);
  }

  async function logout({ refreshToken }) {
    const tokenHash = hashToken(refreshToken);
    const authToken = await repository.findAuthTokenByHash({
      tokenHash,
      tokenType: AUTH_TOKEN_TYPES.REFRESH,
    });

    if (authToken) {
      await repository.revokeAuthToken(authToken.id, clock(), 'logout');
    }

    return { ok: true };
  }

  async function requestPasswordReset({ email }) {
    const user = await repository.findUserRecordByEmail(email);

    if (!user) {
      return { ok: true };
    }

    return repository.withTransaction(async (trx) => {
      await repository.revokeAuthTokensForUser(
        {
          userId: user.id,
          tokenType: AUTH_TOKEN_TYPES.PASSWORD_RESET,
          reason: 'replaced',
        },
        trx
      );

      const passwordResetToken = generateNumericCode(6);

      await repository.createAuthToken(
        {
          userId: user.id,
          tokenHash: hashToken(passwordResetToken),
          tokenType: AUTH_TOKEN_TYPES.PASSWORD_RESET,
          expiresAt: toDateInFuture({ hours: passwordResetTtlHours }),
        },
        trx
      );

      return {
        ok: true,
        passwordResetToken,
      };
    });
  }

  async function resetPassword({ token, password }) {
    const tokenHash = hashToken(token);
    const authToken = await repository.findAuthTokenByHash({
      tokenHash,
      tokenType: AUTH_TOKEN_TYPES.PASSWORD_RESET,
    });

    if (!authToken || authToken.revoked_at || authToken.consumed_at || new Date(authToken.expires_at) <= clock()) {
      throw createHttpError(400, 'Invalid or expired reset token');
    }

    await repository.consumeAuthToken(authToken.id, clock());
    await repository.updateUserPasswordHash(authToken.user_id, hashPassword(password));
    await repository.revokeAuthTokensForUser({
      userId: authToken.user_id,
      tokenType: AUTH_TOKEN_TYPES.REFRESH,
      reason: 'password_reset',
    });

    const hydratedUser = await repository.findUserByEmail((await repository.findUserRecordById(authToken.user_id)).email);
    return issueSession(hydratedUser);
  }

  return {
    signup,
    verifyEmail,
    login,
    refresh,
    logout,
    requestPasswordReset,
    resetPassword,
  };
}

module.exports = {
  AUTH_TOKEN_TYPES,
  createAuthService,
};
