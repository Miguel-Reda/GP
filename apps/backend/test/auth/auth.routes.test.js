const crypto = require('node:crypto');
const request = require('supertest');
const { createApp } = require('../../src/app');
const { createAuthRouter } = require('../../src/modules/auth/routes');
const { authSessionSchema } = require('@khalty/contracts/auth');

function createOpaqueToken(prefix) {
  return `${prefix}_${crypto.randomBytes(24).toString('base64url')}`;
}

function createCode() {
  return String(100000 + Math.floor(Math.random() * 900000));
}

function createFakeAuthService() {
  const usersByEmail = new Map();
  const usersById = new Map();
  const refreshTokens = new Map();
  const emailVerificationTokens = new Map();
  const passwordResetTokens = new Map();

  const makeSession = (user) => ({
    tokenType: 'Bearer',
    accessToken: createOpaqueToken('access'),
    refreshToken: createOpaqueToken('refresh'),
    expiresInSeconds: 900,
    user,
  });

  const toUser = (user) => ({
    id: user.id,
    email: user.email,
    role: user.role,
    displayName: user.displayName,
    phoneNumber: user.phoneNumber,
    emailVerifiedAt: user.emailVerifiedAt,
  });

  const registerRefreshToken = (userId, refreshToken) => {
    refreshTokens.set(refreshToken, { userId, revoked: false });
  };

  const service = {
    state: {
      usersByEmail,
      usersById,
      refreshTokens,
      emailVerificationTokens,
      passwordResetTokens,
    },
    async signup({ email, password, role, displayName, phoneNumber }) {
      const normalizedEmail = email.toLowerCase();

      if (usersByEmail.has(normalizedEmail)) {
        const error = new Error('Email already in use');
        error.statusCode = 409;
        throw error;
      }

      const user = {
        id: crypto.randomUUID(),
        email: normalizedEmail,
        password,
        role,
        displayName,
        phoneNumber,
        emailVerifiedAt: null,
      };

      usersByEmail.set(normalizedEmail, user);
      usersById.set(user.id, user);

      const emailVerificationToken = createCode();
      emailVerificationTokens.set(emailVerificationToken, normalizedEmail);

      const session = makeSession(toUser(user));
      registerRefreshToken(user.id, session.refreshToken);

      return {
        session,
        emailVerificationToken,
      };
    },
    async verifyEmail({ token }) {
      const email = emailVerificationTokens.get(token);

      if (!email) {
        const error = new Error('Invalid token');
        error.statusCode = 400;
        throw error;
      }

      const user = usersByEmail.get(email);
      user.emailVerifiedAt = new Date().toISOString();
      emailVerificationTokens.delete(token);

      return makeSession(toUser(user));
    },
    async login({ email, password }) {
      const user = usersByEmail.get(email.toLowerCase());

      if (!user || user.password !== password) {
        const error = new Error('Invalid credentials');
        error.statusCode = 401;
        throw error;
      }

      if (!user.emailVerifiedAt) {
        const error = new Error('Email address must be verified');
        error.statusCode = 403;
        throw error;
      }

      const session = makeSession(toUser(user));
      registerRefreshToken(user.id, session.refreshToken);
      return session;
    },
    async refresh({ refreshToken }) {
      const record = refreshTokens.get(refreshToken);

      if (!record || record.revoked) {
        const error = new Error('Invalid refresh token');
        error.statusCode = 401;
        throw error;
      }

      record.revoked = true;
      const user = usersById.get(record.userId);
      const session = makeSession(toUser(user));
      registerRefreshToken(user.id, session.refreshToken);
      return session;
    },
    async logout({ refreshToken }) {
      const record = refreshTokens.get(refreshToken);

      if (!record) {
        const error = new Error('Invalid refresh token');
        error.statusCode = 401;
        throw error;
      }

      record.revoked = true;
      return { ok: true };
    },
    async requestPasswordReset({ email }) {
      const user = usersByEmail.get(email.toLowerCase());
      let passwordResetToken;

      if (user) {
        passwordResetToken = createCode();
        passwordResetTokens.set(passwordResetToken, user.email);
      }

      return {
        ok: true,
        passwordResetToken,
      };
    },
    async resetPassword({ token, password }) {
      const email = passwordResetTokens.get(token);

      if (!email) {
        const error = new Error('Invalid token');
        error.statusCode = 400;
        throw error;
      }

      const user = usersByEmail.get(email);
      user.password = password;
      passwordResetTokens.delete(token);

      const session = makeSession(toUser(user));
      registerRefreshToken(user.id, session.refreshToken);
      return session;
    },
  };

  return service;
}

function createTestApp(authService) {
  return createApp({
    routerOptions: {
      authRouter: createAuthRouter({ authService }),
    },
  });
}

function expectSession(response, expectedEmail, expectedRole) {
  expect(response.statusCode).toBeLessThan(300);
  const parsed = authSessionSchema.safeParse(response.body);
  expect(parsed.success).toBe(true);
  expect(response.body.user.email).toBe(expectedEmail);
  expect(response.body.user.role).toBe(expectedRole);
  expect(response.body.user.displayName).toBeTruthy();
  return response.body;
}

describe('auth routes', () => {
  it('signs up a consumer', async () => {
    const authService = createFakeAuthService();
    const app = createTestApp(authService);

    const response = await request(app).post('/auth/signup').send({
      role: 'consumer',
      email: 'consumer@example.com',
      password: 'password123',
      displayName: 'Consumer One',
      phoneNumber: '+201000000001',
    });

    expectSession(response, 'consumer@example.com', 'consumer');
    expect(response.headers['x-khalty-email-verification-token']).toBeTruthy();
    expect(authService.state.usersByEmail.get('consumer@example.com').role).toBe('consumer');
  });

  it('signs up a chef', async () => {
    const authService = createFakeAuthService();
    const app = createTestApp(authService);

    const response = await request(app).post('/auth/signup').send({
      role: 'chef',
      email: 'chef@example.com',
      password: 'password123',
      displayName: 'Chef One',
    });

    expectSession(response, 'chef@example.com', 'chef');
    expect(response.headers['x-khalty-email-verification-token']).toBeTruthy();
    expect(authService.state.usersByEmail.get('chef@example.com').role).toBe('chef');
  });

  it('rejects duplicate signup attempts', async () => {
    const authService = createFakeAuthService();
    const app = createTestApp(authService);
    const payload = {
      role: 'consumer',
      email: 'duplicate@example.com',
      password: 'password123',
      displayName: 'Duplicate User',
    };

    await request(app).post('/auth/signup').send(payload);
    const response = await request(app).post('/auth/signup').send(payload);

    expect(response.statusCode).toBe(409);
    expect(response.body).toMatchObject({
      error: 'Email already in use',
    });
  });

  it('verifies an email token', async () => {
    const authService = createFakeAuthService();
    const app = createTestApp(authService);

    await request(app).post('/auth/signup').send({
      role: 'consumer',
      email: 'verify@example.com',
      password: 'password123',
      displayName: 'Verify Me',
    });

    const token = [...authService.state.emailVerificationTokens.keys()][0];
    const response = await request(app).post('/auth/verify-email').send({ token });

    const session = expectSession(response, 'verify@example.com', 'consumer');
    expect(session.user.emailVerifiedAt).toBeTruthy();
  });

  it('logs in an existing user', async () => {
    const authService = createFakeAuthService();
    const app = createTestApp(authService);

    await request(app).post('/auth/signup').send({
      role: 'consumer',
      email: 'login@example.com',
      password: 'password123',
      displayName: 'Login User',
    });

    const verifyToken = [...authService.state.emailVerificationTokens.keys()][0];
    await request(app).post('/auth/verify-email').send({ token: verifyToken });

    const response = await request(app).post('/auth/login').send({
      email: 'login@example.com',
      password: 'password123',
    });

    expectSession(response, 'login@example.com', 'consumer');
  });

  it('blocks login before email verification', async () => {
    const authService = createFakeAuthService();
    const app = createTestApp(authService);

    await request(app).post('/auth/signup').send({
      role: 'consumer',
      email: 'pending@example.com',
      password: 'password123',
      displayName: 'Pending User',
    });

    const response = await request(app).post('/auth/login').send({
      email: 'pending@example.com',
      password: 'password123',
    });

    expect(response.statusCode).toBe(403);
    expect(response.body).toMatchObject({
      error: 'Email address must be verified',
    });
  });

  it('rotates refresh tokens', async () => {
    const authService = createFakeAuthService();
    const app = createTestApp(authService);

    const signupResponse = await request(app).post('/auth/signup').send({
      role: 'consumer',
      email: 'refresh@example.com',
      password: 'password123',
      displayName: 'Refresh User',
    });

    const firstRefreshToken = signupResponse.body.refreshToken;
    const response = await request(app).post('/auth/refresh').send({
      refreshToken: firstRefreshToken,
    });

    const session = expectSession(response, 'refresh@example.com', 'consumer');
    expect(session.refreshToken).not.toBe(firstRefreshToken);
  });

  it('logs out a refresh token', async () => {
    const authService = createFakeAuthService();
    const app = createTestApp(authService);

    const signupResponse = await request(app).post('/auth/signup').send({
      role: 'consumer',
      email: 'logout@example.com',
      password: 'password123',
      displayName: 'Logout User',
    });

    const response = await request(app).post('/auth/logout').send({
      refreshToken: signupResponse.body.refreshToken,
    });

    expect(response.statusCode).toBe(200);
    expect(response.body).toEqual({ ok: true });
    expect(authService.state.refreshTokens.get(signupResponse.body.refreshToken).revoked).toBe(true);
  });

  it('creates a password reset token', async () => {
    const authService = createFakeAuthService();
    const app = createTestApp(authService);

    await request(app).post('/auth/signup').send({
      role: 'consumer',
      email: 'reset-request@example.com',
      password: 'password123',
      displayName: 'Reset User',
    });

    const response = await request(app).post('/auth/request-password-reset').send({
      email: 'reset-request@example.com',
    });

    expect(response.statusCode).toBe(200);
    expect(response.body).toEqual({ ok: true });
    expect(response.headers['x-khalty-password-reset-token']).toBeTruthy();
    expect(authService.state.passwordResetTokens.size).toBe(1);
  });

  it('resets a password and returns a new session', async () => {
    const authService = createFakeAuthService();
    const app = createTestApp(authService);

    await request(app).post('/auth/signup').send({
      role: 'consumer',
      email: 'reset@example.com',
      password: 'password123',
      displayName: 'Reset User',
    });

    await request(app).post('/auth/request-password-reset').send({
      email: 'reset@example.com',
    });

    const token = [...authService.state.passwordResetTokens.keys()][0];
    const response = await request(app).post('/auth/reset-password').send({
      token,
      password: 'newpassword123',
    });

    expectSession(response, 'reset@example.com', 'consumer');
    expect(authService.state.usersByEmail.get('reset@example.com').password).toBe('newpassword123');
  });
});
