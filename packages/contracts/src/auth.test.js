const { authSignupRequestSchema } = require('./auth');

describe('auth contract schemas', () => {
  it('rejects invalid signup payloads', () => {
    const result = authSignupRequestSchema.safeParse({
      email: 'not-an-email',
      password: '123',
      role: 'consumer',
    });

    expect(result.success).toBe(false);
  });
});
