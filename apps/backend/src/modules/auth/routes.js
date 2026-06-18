const express = require('express');
const {
  authSignupRequestSchema,
  authLoginRequestSchema,
  authVerifyEmailRequestSchema,
  authRefreshRequestSchema,
  authLogoutRequestSchema,
  authRequestPasswordResetRequestSchema,
  authResetPasswordRequestSchema,
} = require('@khalty/contracts/auth');
const { createAuthService } = require('./service');

function validationError(result) {
  const error = new Error('Invalid request payload');
  error.statusCode = 400;
  error.code = 'VALIDATION_ERROR';
  error.details = {
    fieldErrors: result.error.issues.map((issue) => ({
      field: issue.path.join('.') || 'body',
      message: issue.message,
      code: issue.code,
    })),
  };
  return error;
}

function parseBody(schema, body) {
  const result = schema.safeParse(body);

  if (!result.success) {
    throw validationError(result);
  }

  return result.data;
}

function createAuthRouter({ authService = createAuthService() } = {}) {
  const router = express.Router();

  router.post('/signup', async (req, res, next) => {
    try {
      const payload = parseBody(authSignupRequestSchema, req.body);
      const result = await authService.signup(payload);

      if (result.emailVerificationToken) {
        res.set('X-Khalty-Email-Verification-Token', result.emailVerificationToken);
      }

      res.status(201).json(result.session || result);
    } catch (error) {
      next(error);
    }
  });

  router.post('/verify-email', async (req, res, next) => {
    try {
      const payload = parseBody(authVerifyEmailRequestSchema, req.body);
      const session = await authService.verifyEmail(payload);
      res.status(200).json(session);
    } catch (error) {
      next(error);
    }
  });

  router.post('/login', async (req, res, next) => {
    try {
      const payload = parseBody(authLoginRequestSchema, req.body);
      const session = await authService.login(payload);
      res.status(200).json(session);
    } catch (error) {
      next(error);
    }
  });

  router.post('/refresh', async (req, res, next) => {
    try {
      const payload = parseBody(authRefreshRequestSchema, req.body);
      const session = await authService.refresh(payload);
      res.status(200).json(session);
    } catch (error) {
      next(error);
    }
  });

  router.post('/logout', async (req, res, next) => {
    try {
      const payload = parseBody(authLogoutRequestSchema, req.body);
      const result = await authService.logout(payload);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.post('/request-password-reset', async (req, res, next) => {
    try {
      const payload = parseBody(authRequestPasswordResetRequestSchema, req.body);
      const result = await authService.requestPasswordReset(payload);

      if (result.passwordResetToken) {
        res.set('X-Khalty-Password-Reset-Token', result.passwordResetToken);
      }

      res.status(200).json({ ok: true });
    } catch (error) {
      next(error);
    }
  });

  router.post('/reset-password', async (req, res, next) => {
    try {
      const payload = parseBody(authResetPasswordRequestSchema, req.body);
      const session = await authService.resetPassword(payload);
      res.status(200).json(session);
    } catch (error) {
      next(error);
    }
  });

  return router;
}

module.exports = {
  createAuthRouter,
};
