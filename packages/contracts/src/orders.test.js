const { orderCreateRequestSchema } = require('./orders');

describe('order contract schemas', () => {
  it('rejects invalid order create payloads', () => {
    const result = orderCreateRequestSchema.safeParse({
      kitchenId: 'not-a-uuid',
      consumerAddressId: 'still-bad',
      cartVersion: -1,
      deliveryDate: 'not-a-date',
      quoteHash: '',
      paymentMethod: 'card',
    });

    expect(result.success).toBe(false);
  });
});
