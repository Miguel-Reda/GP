const { z } = require('zod');
const { isoDateTimeSchema, uuidSchema } = require('./primitives');

const authRoleSchema = z.enum(['consumer', 'chef']);
const authEmailSchema = z.string().email();
const authPasswordSchema = z.string().min(8).max(128);
const authOneTimeCodeSchema = z.string().regex(/^\d{6}$/);

const authUserSchema = z.strictObject({
  id: uuidSchema,
  email: authEmailSchema,
  role: authRoleSchema,
  displayName: z.string().trim().min(1).max(120),
  phoneNumber: z.string().trim().min(7).max(20).optional(),
  emailVerifiedAt: isoDateTimeSchema.nullable().optional(),
});

const authSessionSchema = z.strictObject({
  tokenType: z.literal('Bearer'),
  accessToken: z.string().min(16),
  refreshToken: z.string().min(16),
  expiresInSeconds: z.number().int().positive(),
  user: authUserSchema,
});

const authSignupRequestSchema = z.strictObject({
  role: authRoleSchema,
  email: authEmailSchema,
  password: authPasswordSchema,
  displayName: z.string().trim().min(2).max(120),
  phoneNumber: z.string().trim().min(7).max(20).optional(),
});

const authLoginRequestSchema = z.strictObject({
  email: authEmailSchema,
  password: authPasswordSchema,
});

const authVerifyEmailRequestSchema = z.strictObject({
  token: authOneTimeCodeSchema,
});

const authRefreshRequestSchema = z.strictObject({
  refreshToken: z.string().min(16),
});

const authLogoutRequestSchema = z.strictObject({
  refreshToken: z.string().min(16),
});

const authRequestPasswordResetRequestSchema = z.strictObject({
  email: authEmailSchema,
});

const authResetPasswordRequestSchema = z.strictObject({
  token: authOneTimeCodeSchema,
  password: authPasswordSchema,
});

module.exports = {
  authRoleSchema,
  authEmailSchema,
  authPasswordSchema,
  authOneTimeCodeSchema,
  authUserSchema,
  authSessionSchema,
  authSignupRequestSchema,
  authLoginRequestSchema,
  authVerifyEmailRequestSchema,
  authRefreshRequestSchema,
  authLogoutRequestSchema,
  authRequestPasswordResetRequestSchema,
  authResetPasswordRequestSchema,
};
