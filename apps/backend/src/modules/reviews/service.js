const { db: defaultDb } = require('../../db/connection');

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function createReviewsService({ db = defaultDb } = {}) {
  async function createReview({ userId, orderId, payload }) {
    const order = await db('orders')
      .where({
        id: orderId,
        consumer_user_id: userId,
      })
      .first();

    if (!order) {
      throw createHttpError(404, 'Order was not found');
    }

    if (order.status !== 'delivered') {
      throw createHttpError(409, 'Reviews are only allowed for delivered orders');
    }

    const existing = await db('reviews').where({ order_id: orderId }).first();

    if (existing) {
      throw createHttpError(409, 'A review already exists for this order');
    }

    const review = await db.transaction(async (trx) => {
      const [created] = await trx('reviews')
        .insert({
          order_id: orderId,
          consumer_user_id: userId,
          kitchen_id: order.kitchen_id,
          chef_rating: payload.chefRating,
          comment: payload.comment || null,
          feedback_tags: JSON.stringify(payload.feedbackTags || []),
        })
        .returning('*');

      const itemRatings = payload.itemRatings || [];
      let insertedItemRatings = [];

      if (itemRatings.length > 0) {
        const orderMenuItemIds = new Set(
          await trx('order_items')
            .where({ order_id: orderId })
            .whereIn(
              'menu_item_id',
              itemRatings.map((itemRating) => itemRating.menuItemId)
            )
            .pluck('menu_item_id')
        );
        const rows = itemRatings
          .filter((itemRating) => orderMenuItemIds.has(itemRating.menuItemId))
          .map((itemRating) => ({
            review_id: created.id,
            menu_item_id: itemRating.menuItemId,
            rating: itemRating.rating,
          }));

        insertedItemRatings = rows.map((row) => ({
          menuItemId: row.menu_item_id,
          rating: row.rating,
        }));

        if (rows.length > 0) {
          await trx('review_item_ratings').insert(rows);
        }
      }

      return {
        ...created,
        itemRatings: insertedItemRatings,
      };
    });

    return {
      id: review.id,
      orderId: review.order_id,
      consumerUserId: review.consumer_user_id,
      kitchenId: review.kitchen_id,
      chefRating: Number(review.chef_rating),
      comment: review.comment || null,
      feedbackTags: Array.isArray(review.feedback_tags) ? review.feedback_tags : JSON.parse(review.feedback_tags || '[]'),
      itemRatings: review.itemRatings,
    };
  }

  return {
    createReview,
  };
}

module.exports = {
  createReviewsService,
};
