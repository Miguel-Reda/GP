const path = require('path');
const dotenv = require('dotenv');
const { z } = require('zod');

dotenv.config({
  path: path.resolve(__dirname, '../../../../.env'),
});

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().optional(),
  PGHOST: z.string().default('127.0.0.1'),
  PGPORT: z.coerce.number().int().positive().default(55432),
  PGDATABASE: z.string().default('khalty'),
  PGUSER: z.string().default('khalty'),
  PGPASSWORD: z.string().default('khalty'),
  REDIS_URL: z.string().default('redis://127.0.0.1:6380'),
  AUTH_ACCESS_TOKEN_SECRET: z.string().min(16).default('khalty-dev-access-token-secret'),
  PRICING_QUOTE_TTL_SECONDS: z.coerce.number().int().positive().default(600),
  AUTH_ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().positive().default(900),
  AUTH_REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(30),
  AUTH_EMAIL_VERIFICATION_TTL_HOURS: z.coerce.number().int().positive().default(24),
  AUTH_PASSWORD_RESET_TTL_HOURS: z.coerce.number().int().positive().default(24),
  OPENAI_API_KEY: z.string().min(1).optional(),
  OPENAI_SHOPPING_LIST_MODEL: z.string().min(1).default('gpt-5-nano'),
  ADMIN_EMAIL: z.string().email().default('admin@khalty.com'),
  ADMIN_PASSWORD: z.string().min(6).default('admin123'),
  ADMIN_COOKIE_SECRET: z.string().min(32).default('khalty-admin-access-token-secret'),
});

const parsed = envSchema.parse(process.env);

const databaseUrl =
  parsed.DATABASE_URL ??
  new URL(`postgresql://${parsed.PGUSER}:${parsed.PGPASSWORD}@${parsed.PGHOST}:${parsed.PGPORT}/${parsed.PGDATABASE}`).toString();

module.exports = {
  env: {
    nodeEnv: parsed.NODE_ENV,
    port: parsed.PORT,
    databaseUrl,
    redisUrl: parsed.REDIS_URL,
    authAccessTokenSecret: parsed.AUTH_ACCESS_TOKEN_SECRET,
    pricingQuoteTtlSeconds: parsed.PRICING_QUOTE_TTL_SECONDS,
    authAccessTokenTtlSeconds: parsed.AUTH_ACCESS_TOKEN_TTL_SECONDS,
    authRefreshTokenTtlDays: parsed.AUTH_REFRESH_TOKEN_TTL_DAYS,
    authEmailVerificationTtlHours: parsed.AUTH_EMAIL_VERIFICATION_TTL_HOURS,
    authPasswordResetTtlHours: parsed.AUTH_PASSWORD_RESET_TTL_HOURS,
    openAiApiKey: parsed.OPENAI_API_KEY,
    openAiShoppingListModel: parsed.OPENAI_SHOPPING_LIST_MODEL,
    adminEmail: parsed.ADMIN_EMAIL,
    adminPassword: parsed.ADMIN_PASSWORD,
    adminCookieSecret: parsed.ADMIN_COOKIE_SECRET,
  },
};
