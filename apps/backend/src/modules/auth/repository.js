const { db: defaultDb } = require('../../db/connection');
const { buildAuthUserDto } = require('../users/service');

const USER_TABLE = 'users';
const CONSUMER_PROFILES_TABLE = 'consumer_profiles';
const CHEF_PROFILES_TABLE = 'chef_profiles';
const AUTH_TOKENS_TABLE = 'auth_tokens';

function pickProfileTable(role) {
  return role === 'chef' ? CHEF_PROFILES_TABLE : CONSUMER_PROFILES_TABLE;
}

function normalizeMaybeNullDate(value) {
  return value ? new Date(value).toISOString() : null;
}

async function hydrateUser(trx, user) {
  const profile = await trx(pickProfileTable(user.role)).where({ user_id: user.id }).first();

  return buildAuthUserDto(
    {
      ...user,
      email_verified_at: normalizeMaybeNullDate(user.email_verified_at),
    },
    profile
  );
}

function createAuthRepository({ db = defaultDb } = {}) {
  async function withTransaction(work) {
    return db.transaction((trx) => work(trx));
  }

  async function findUserByEmail(email, trx = db) {
    const user = await trx(USER_TABLE).whereRaw('lower(email) = lower(?)', [email]).first();

    if (!user) {
      return null;
    }

    return hydrateUser(trx, user);
  }

  async function findUserRecordByEmail(email, trx = db) {
    return trx(USER_TABLE).whereRaw('lower(email) = lower(?)', [email]).first();
  }

  async function findUserRecordById(id, trx = db) {
    return trx(USER_TABLE).where({ id }).first();
  }

  async function findAuthTokenByHash({ tokenHash, tokenType }, trx = db) {
    return trx(AUTH_TOKENS_TABLE)
      .where({
        token_hash: tokenHash,
        token_type: tokenType,
      })
      .first();
  }

  async function createSignupAccount(
    { email, passwordHash, role, displayName, phoneNumber, emailVerifiedAt = null },
    trx = db
  ) {
    const [user] = await trx(USER_TABLE)
      .insert({
        email: email.toLowerCase(),
        phone_number: phoneNumber || null,
        password_hash: passwordHash,
        role,
        email_verified_at: emailVerifiedAt,
      })
      .returning('*');

    const profileTable = pickProfileTable(role);

    await trx(profileTable).insert({
      user_id: user.id,
      display_name: displayName,
      ...(role === 'chef' ? { is_accepting_orders: false } : {}),
    });

    return hydrateUser(trx, user);
  }

  async function createAuthToken(
    { userId, tokenHash, tokenType, expiresAt, revokedAt = null, consumedAt = null, lastUsedAt = null },
    trx = db
  ) {
    const [token] = await trx(AUTH_TOKENS_TABLE)
      .insert({
        user_id: userId,
        token_hash: tokenHash,
        token_type: tokenType,
        expires_at: expiresAt,
        revoked_at: revokedAt,
        consumed_at: consumedAt,
        last_used_at: lastUsedAt,
      })
      .returning('*');

    return token;
  }

  async function updateUserEmailVerifiedAt(userId, verifiedAt, trx = db) {
    await trx(USER_TABLE).where({ id: userId }).update({
      email_verified_at: verifiedAt,
      updated_at: trx.fn.now(),
    });
  }

  async function updateUserPasswordHash(userId, passwordHash, trx = db) {
    await trx(USER_TABLE).where({ id: userId }).update({
      password_hash: passwordHash,
      updated_at: trx.fn.now(),
    });
  }

  async function revokeAuthToken(tokenId, revokedAt, reason, trx = db) {
    await trx(AUTH_TOKENS_TABLE).where({ id: tokenId }).update({
      revoked_at: revokedAt,
      revocation_reason: reason || null,
      updated_at: trx.fn.now(),
    });
  }

  async function consumeAuthToken(tokenId, consumedAt, trx = db) {
    await trx(AUTH_TOKENS_TABLE).where({ id: tokenId }).update({
      consumed_at: consumedAt,
      revoked_at: consumedAt,
      updated_at: trx.fn.now(),
    });
  }

  async function touchAuthToken(tokenId, lastUsedAt, trx = db) {
    await trx(AUTH_TOKENS_TABLE).where({ id: tokenId }).update({
      last_used_at: lastUsedAt,
      updated_at: trx.fn.now(),
    });
  }

  async function revokeAuthTokensForUser({ userId, tokenType, reason }, trx = db) {
    await trx(AUTH_TOKENS_TABLE)
      .where({
        user_id: userId,
        token_type: tokenType,
      })
      .update({
        revoked_at: trx.fn.now(),
        revocation_reason: reason || null,
        updated_at: trx.fn.now(),
      });
  }

  return {
    withTransaction,
    findUserByEmail,
    findUserRecordByEmail,
    findUserRecordById,
    findAuthTokenByHash,
    createSignupAccount,
    createAuthToken,
    updateUserEmailVerifiedAt,
    updateUserPasswordHash,
    revokeAuthToken,
    consumeAuthToken,
    touchAuthToken,
    revokeAuthTokensForUser,
  };
}

module.exports = {
  createAuthRepository,
};
