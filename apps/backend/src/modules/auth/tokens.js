const crypto = require('node:crypto');
const { env } = require('../../config/env');

const PASSWORD_HASH_PREFIX = 'scrypt';
const PASSWORD_HASH_KEY_LENGTH = 64;
const ACCESS_TOKEN_PREFIX = 'khaltyv1';

function generateToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('base64url');
}

function generateNumericCode(length = 6) {
  const digits = Array.from(crypto.randomBytes(length), (byte) => String(byte % 10)).join('');
  return digits.slice(0, length).padStart(length, '0');
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derivedKey = crypto.scryptSync(password, salt, PASSWORD_HASH_KEY_LENGTH);
  return `${PASSWORD_HASH_PREFIX}$${salt}$${derivedKey.toString('hex')}`;
}

function verifyPassword(password, storedHash) {
  const [prefix, salt, encodedHash] = String(storedHash).split('$');

  if (prefix !== PASSWORD_HASH_PREFIX || !salt || !encodedHash) {
    return false;
  }

  const derivedKey = crypto.scryptSync(password, salt, PASSWORD_HASH_KEY_LENGTH);
  const expected = Buffer.from(encodedHash, 'hex');

  if (expected.length !== derivedKey.length) {
    return false;
  }

  return crypto.timingSafeEqual(expected, derivedKey);
}

function signAccessToken(
  { userId, id, role, email },
  { secret = env.authAccessTokenSecret, issuedAt = new Date(), expiresInSeconds = env.authAccessTokenTtlSeconds } = {}
) {
  const subject = userId || id;
  const payload = {
    sub: subject,
    role,
    email,
    iat: Math.floor(issuedAt.getTime() / 1000),
    exp: Math.floor(issuedAt.getTime() / 1000) + expiresInSeconds,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', secret)
    .update(`${ACCESS_TOKEN_PREFIX}.${encodedPayload}`)
    .digest('base64url');

  return `${ACCESS_TOKEN_PREFIX}.${encodedPayload}.${signature}`;
}

function verifyAccessToken(token, { secret = env.authAccessTokenSecret, clock = () => new Date() } = {}) {
  if (!token) {
    return null;
  }

  const [prefix, encodedPayload, signature] = String(token).split('.');

  if (prefix !== ACCESS_TOKEN_PREFIX || !encodedPayload || !signature) {
    return null;
  }

  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(`${prefix}.${encodedPayload}`)
    .digest('base64url');

  const expected = Buffer.from(expectedSignature);
  const actual = Buffer.from(signature);

  if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) {
    return null;
  }

  let payload;

  try {
    payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
  } catch {
    return null;
  }

  if (
    !payload.sub ||
    !['consumer', 'chef'].includes(payload.role) ||
    !payload.email ||
    Number(payload.exp) <= Math.floor(clock().getTime() / 1000)
  ) {
    return null;
  }

  return {
    userId: payload.sub,
    role: payload.role,
    email: payload.email,
    expiresAt: new Date(Number(payload.exp) * 1000).toISOString(),
  };
}

function createSessionTokenSet(user, options = {}) {
  return {
    accessToken: signAccessToken(user, options),
    refreshToken: generateToken(48),
  };
}

module.exports = {
  generateToken,
  generateNumericCode,
  hashToken,
  hashPassword,
  verifyPassword,
  signAccessToken,
  verifyAccessToken,
  createSessionTokenSet,
};
