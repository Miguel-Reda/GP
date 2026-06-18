const { reviewRequestSchema } = require('./reviews');

describe('review contract schemas', () => {
  it('accepts order feedback tags and per-item ratings', () => {
    const result = reviewRequestSchema.safeParse({
      orderId: '86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d',
      chefRating: 5,
      comment: 'Food arrived warm and packed neatly.',
      feedbackTags: ['Warm delivery', 'Fresh food'],
      itemRatings: [
        {
          menuItemId: '1a30f778-068c-4990-b5a0-d4aab24196e2',
          rating: 5,
        },
      ],
    });

    expect(result.success).toBe(true);
  });
});
