const { cartUpdatePayloadSchema } = require('./cart');

describe('cart contract schemas', () => {
  it('rejects invalid cart update payloads', () => {
    const result = cartUpdatePayloadSchema.safeParse({
      kitchenId: 'not-a-uuid',
      cartVersion: 0,
      items: [{ menuItemId: 'also-bad', quantity: 0 }],
    });

    expect(result.success).toBe(false);
  });
});
