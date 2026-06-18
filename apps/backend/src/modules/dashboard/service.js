const { db: defaultDb } = require('../../db/connection');

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function roundMoney(value) {
  return Math.round(Number(value) * 100) / 100;
}

function roundRating(value) {
  return Math.round(Number(value) * 100) / 100;
}

function getDateKey(date, timeZone = 'Africa/Cairo') {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const byType = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${byType.year}-${byType.month}-${byType.day}`;
}

function createDashboardRepository({ db = defaultDb } = {}) {
  return {
    async findKitchenByChefUserId(userId) {
      return db('kitchens as k')
        .join('chef_profiles as cp', 'cp.id', 'k.chef_profile_id')
        .select('k.id', 'k.name')
        .where('cp.user_id', userId)
        .first();
    },
    async listOrdersForKitchen(kitchenId) {
      return db('orders')
        .select('status', 'final_total_amount', 'cod_settlement_status', 'delivered_at')
        .where({ kitchen_id: kitchenId });
    },
    async listReviewsForKitchen(kitchenId) {
      return db('reviews').select('chef_rating').where({ kitchen_id: kitchenId });
    },
  };
}

function createDashboardService({
  repository = createDashboardRepository(),
  clock = () => new Date(),
} = {}) {
  async function getChefDashboard({ userId }) {
    const kitchen = await repository.findKitchenByChefUserId(userId);

    if (!kitchen) {
      throw createHttpError(404, 'Kitchen was not found');
    }

    const [orders, reviews] = await Promise.all([
      repository.listOrdersForKitchen(kitchen.id),
      repository.listReviewsForKitchen(kitchen.id),
    ]);

    const now = clock();
    const todayKey = getDateKey(now);
    const weekKeys = new Set(
      Array.from({ length: 7 }, (_, index) => getDateKey(new Date(now.getTime() - index * 24 * 60 * 60 * 1000)))
    );

    const summary = {
      kitchenId: kitchen.id,
      kitchenName: kitchen.name,
      pendingOrdersCount: 0,
      confirmedOrdersCount: 0,
      preparingOrdersCount: 0,
      outForDeliveryOrdersCount: 0,
      deliveredOrdersCount: 0,
      cancelledOrdersCount: 0,
      reviewCount: reviews.length,
      averageRating: 0,
      todayRevenueAmount: 0,
      weekRevenueAmount: 0,
      pendingCodAmount: 0,
      currency: 'EGP',
      generatedAt: now.toISOString(),
    };

    for (const order of orders) {
      if (order.status === 'pending') summary.pendingOrdersCount += 1;
      if (order.status === 'confirmed') summary.confirmedOrdersCount += 1;
      if (order.status === 'preparing') summary.preparingOrdersCount += 1;
      if (order.status === 'out_for_delivery') summary.outForDeliveryOrdersCount += 1;
      if (order.status === 'delivered') summary.deliveredOrdersCount += 1;
      if (order.status === 'cancelled') summary.cancelledOrdersCount += 1;

      const finalTotalAmount = roundMoney(order.final_total_amount);

      if (
        order.status === 'out_for_delivery' ||
        (order.status === 'delivered' && order.cod_settlement_status === 'pending_collection')
      ) {
        summary.pendingCodAmount = roundMoney(summary.pendingCodAmount + finalTotalAmount);
      }

      if (order.status !== 'delivered' || !order.delivered_at) {
        continue;
      }

      const deliveredKey = getDateKey(new Date(order.delivered_at));

      if (deliveredKey === todayKey) {
        summary.todayRevenueAmount = roundMoney(summary.todayRevenueAmount + finalTotalAmount);
      }

      if (weekKeys.has(deliveredKey)) {
        summary.weekRevenueAmount = roundMoney(summary.weekRevenueAmount + finalTotalAmount);
      }
    }

    if (reviews.length > 0) {
      const totalRating = reviews.reduce((sum, review) => sum + Number(review.chef_rating), 0);
      summary.averageRating = roundRating(totalRating / reviews.length);
    }

    return summary;
  }

  return {
    getChefDashboard,
  };
}

module.exports = {
  createDashboardRepository,
  createDashboardService,
};
