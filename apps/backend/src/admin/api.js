const express = require('express');
const { db } = require('../db/connection');
const { sharedSessionMiddleware, requireAdminAuth } = require('./session');

const MAX_TREND_DAYS = 366;

function parseRange(query) {
  let endDate = query.endDate ? new Date(query.endDate) : new Date();
  if (Number.isNaN(endDate.getTime())) {
    endDate = new Date();
  }
  endDate.setHours(23, 59, 59, 999);

  let startDate = query.startDate ? new Date(query.startDate) : new Date();
  if (Number.isNaN(startDate.getTime())) {
    startDate = new Date();
  }
  if (!query.startDate) {
    startDate.setDate(startDate.getDate() - 7);
  }
  startDate.setHours(0, 0, 0, 0);

  if (startDate > endDate) {
    const tmp = new Date(endDate);
    tmp.setDate(tmp.getDate() - 7);
    tmp.setHours(0, 0, 0, 0);
    startDate = tmp;
  }

  const durationMs = endDate.getTime() - startDate.getTime();
  const prevStartDate = new Date(startDate.getTime() - durationMs);

  return { startDate, endDate, prevStartDate, durationMs };
}

function calcCumulativeGrowth(total, startCount) {
  if (startCount <= 0) {
    return total - startCount > 0 ? 100 : 0;
  }
  return Number((((total - startCount) / startCount) * 100).toFixed(1));
}

function calcActivityGrowth(curr, prev) {
  if (prev <= 0) {
    return curr > 0 ? 100 : 0;
  }
  return Number((((curr - prev) / prev) * 100).toFixed(1));
}

function csvEscape(value) {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function rowsToCsv(rows, columns) {
  const header = columns.map((c) => csvEscape(c.label)).join(',');
  const body = rows
    .map((row) => columns.map((c) => csvEscape(c.value(row))).join(','))
    .join('\n');
  return body ? `${header}\n${body}\n` : `${header}\n`;
}

function sendCsv(res, filename, csv) {
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.status(200).send(csv);
}

function createAdminApiRouter() {
  const router = express.Router();

  router.use(sharedSessionMiddleware);
  router.use(requireAdminAuth);

  router.get('/dashboard-stats', async (req, res, next) => {
    try {
      const { startDate, endDate, prevStartDate } = parseRange(req.query);

      const [
        totalUsersRow,
        startUsersRow,
        newUsersRow,
        prevNewUsersRow,
        totalKitchensRow,
        startKitchensRow,
        currentOrdersRow,
        prevOrdersRow,
        totalPeriodOrdersRow,
        prevTotalPeriodOrdersRow,
        cancelledPeriodRow,
        prevCancelledPeriodRow,
        platformRevRow,
        prevPlatformRevRow,
        deliveryRevRow,
        prevDeliveryRevRow,
        finalTotalRow,
        prevFinalTotalRow,
        statusBreakdownRaw,
        userRolesRaw,
        topKitchens,
        topChefs,
        topCategories,
        topGovernorates,
        activeChefsRow,
        ratingAggRow,
        recentReviewsRaw,
        dailyOrdersRaw,
      ] = await Promise.all([
        db('users').where('created_at', '<=', endDate).count('id as count').first(),
        db('users').where('created_at', '<', startDate).count('id as count').first(),
        db('users')
          .where('created_at', '>=', startDate)
          .where('created_at', '<=', endDate)
          .count('id as count')
          .first(),
        db('users')
          .where('created_at', '>=', prevStartDate)
          .where('created_at', '<', startDate)
          .count('id as count')
          .first(),
        db('kitchens')
          .where('is_active', true)
          .where('created_at', '<=', endDate)
          .count('id as count')
          .first(),
        db('kitchens')
          .where('is_active', true)
          .where('created_at', '<', startDate)
          .count('id as count')
          .first(),
        db('orders')
          .where('status', 'delivered')
          .where('placed_at', '>=', startDate)
          .where('placed_at', '<=', endDate)
          .count('id as count')
          .first(),
        db('orders')
          .where('status', 'delivered')
          .where('placed_at', '>=', prevStartDate)
          .where('placed_at', '<', startDate)
          .count('id as count')
          .first(),
        db('orders')
          .where('placed_at', '>=', startDate)
          .where('placed_at', '<=', endDate)
          .count('id as count')
          .first(),
        db('orders')
          .where('placed_at', '>=', prevStartDate)
          .where('placed_at', '<', startDate)
          .count('id as count')
          .first(),
        db('orders')
          .where('status', 'cancelled')
          .where('placed_at', '>=', startDate)
          .where('placed_at', '<=', endDate)
          .count('id as count')
          .first(),
        db('orders')
          .where('status', 'cancelled')
          .where('placed_at', '>=', prevStartDate)
          .where('placed_at', '<', startDate)
          .count('id as count')
          .first(),
        db('orders')
          .where('status', 'delivered')
          .where('placed_at', '>=', startDate)
          .where('placed_at', '<=', endDate)
          .sum('platform_fee_amount as sum')
          .first(),
        db('orders')
          .where('status', 'delivered')
          .where('placed_at', '>=', prevStartDate)
          .where('placed_at', '<', startDate)
          .sum('platform_fee_amount as sum')
          .first(),
        db('orders')
          .where('status', 'delivered')
          .where('placed_at', '>=', startDate)
          .where('placed_at', '<=', endDate)
          .sum('delivery_fee_amount as sum')
          .first(),
        db('orders')
          .where('status', 'delivered')
          .where('placed_at', '>=', prevStartDate)
          .where('placed_at', '<', startDate)
          .sum('delivery_fee_amount as sum')
          .first(),
        db('orders')
          .where('status', 'delivered')
          .where('placed_at', '>=', startDate)
          .where('placed_at', '<=', endDate)
          .sum('final_total_amount as sum')
          .first(),
        db('orders')
          .where('status', 'delivered')
          .where('placed_at', '>=', prevStartDate)
          .where('placed_at', '<', startDate)
          .sum('final_total_amount as sum')
          .first(),
        db('orders')
          .where('placed_at', '>=', startDate)
          .where('placed_at', '<=', endDate)
          .select('status')
          .count('id as count')
          .groupBy('status'),
        db('users')
          .where('created_at', '<=', endDate)
          .select('role')
          .count('id as count')
          .groupBy('role'),
        db('orders')
          .join('kitchens', 'orders.kitchen_id', 'kitchens.id')
          .where('orders.status', 'delivered')
          .where('orders.placed_at', '>=', startDate)
          .where('orders.placed_at', '<=', endDate)
          .select('kitchens.name as name')
          .count('orders.id as completedOrders')
          .sum('orders.final_total_amount as revenue')
          .groupBy('kitchens.id', 'kitchens.name')
          .orderBy('revenue', 'desc')
          .limit(5),
        db('orders')
          .join('kitchens', 'orders.kitchen_id', 'kitchens.id')
          .join('chef_profiles', 'kitchens.chef_profile_id', 'chef_profiles.id')
          .where('orders.status', 'delivered')
          .where('orders.placed_at', '>=', startDate)
          .where('orders.placed_at', '<=', endDate)
          .select('chef_profiles.display_name as chefName', 'kitchens.name as kitchenName')
          .count('orders.id as completedOrders')
          .sum('orders.final_total_amount as revenue')
          .groupBy('chef_profiles.id', 'chef_profiles.display_name', 'kitchens.id', 'kitchens.name')
          .orderBy('revenue', 'desc')
          .limit(5),
        db('order_items')
          .join('orders', 'order_items.order_id', 'orders.id')
          .leftJoin('menu_items', 'order_items.menu_item_id', 'menu_items.id')
          .leftJoin('menu_categories', 'menu_items.menu_category_id', 'menu_categories.id')
          .where('orders.status', 'delivered')
          .where('orders.placed_at', '>=', startDate)
          .where('orders.placed_at', '<=', endDate)
          .select(db.raw("coalesce(menu_categories.name, 'Uncategorised') as name"))
          .sum('order_items.quantity as unitsSold')
          .sum('order_items.line_total_amount as revenue')
          .groupBy('menu_categories.name')
          .orderBy('revenue', 'desc')
          .limit(5),
        db('orders')
          .join('consumer_addresses', 'orders.consumer_address_id', 'consumer_addresses.id')
          .where('orders.status', 'delivered')
          .where('orders.placed_at', '>=', startDate)
          .where('orders.placed_at', '<=', endDate)
          .select('consumer_addresses.governorate as governorate')
          .count('orders.id as ordersCount')
          .sum('orders.final_total_amount as revenue')
          .groupBy('consumer_addresses.governorate')
          .orderBy('revenue', 'desc')
          .limit(5),
        db('orders')
          .where('status', 'delivered')
          .where('placed_at', '>=', startDate)
          .where('placed_at', '<=', endDate)
          .countDistinct('kitchen_id as count')
          .first(),
        db('reviews')
          .where('reviewed_at', '>=', startDate)
          .where('reviewed_at', '<=', endDate)
          .select(db.raw('avg(chef_rating)::float as avgRating'), db.raw('count(id)::int as total')),
        db('reviews')
          .leftJoin('kitchens', 'reviews.kitchen_id', 'kitchens.id')
          .where('reviews.reviewed_at', '>=', startDate)
          .where('reviews.reviewed_at', '<=', endDate)
          .select(
            'reviews.id as id',
            'reviews.chef_rating as rating',
            'reviews.comment as comment',
            'reviews.reviewed_at as reviewedAt',
            'kitchens.name as kitchenName'
          )
          .orderBy('reviews.reviewed_at', 'desc')
          .limit(5),
        db('orders')
          .where('status', 'delivered')
          .where('placed_at', '>=', startDate)
          .where('placed_at', '<=', endDate)
          .select('placed_at', 'final_total_amount', 'platform_fee_amount', 'delivery_fee_amount'),
      ]);

      const totalUsers = Number(totalUsersRow?.count || 0);
      const startUsers = Number(startUsersRow?.count || 0);
      const usersIncreaseRate = calcCumulativeGrowth(totalUsers, startUsers);

      const newUsers = Number(newUsersRow?.count || 0);
      const prevNewUsers = Number(prevNewUsersRow?.count || 0);
      const newUsersGrowth = calcActivityGrowth(newUsers, prevNewUsers);

      const totalKitchens = Number(totalKitchensRow?.count || 0);
      const startKitchens = Number(startKitchensRow?.count || 0);
      const kitchensIncreaseRate = calcCumulativeGrowth(totalKitchens, startKitchens);

      const completedOrders = Number(currentOrdersRow?.count || 0);
      const prevCompletedOrders = Number(prevOrdersRow?.count || 0);
      const ordersIncreaseRate = calcActivityGrowth(completedOrders, prevCompletedOrders);

      const totalPeriodOrders = Number(totalPeriodOrdersRow?.count || 0);
      const prevTotalPeriodOrders = Number(prevTotalPeriodOrdersRow?.count || 0);
      const cancelledPeriod = Number(cancelledPeriodRow?.count || 0);
      const prevCancelledPeriod = Number(prevCancelledPeriodRow?.count || 0);

      const cancellationRate =
        totalPeriodOrders > 0
          ? Number(((cancelledPeriod / totalPeriodOrders) * 100).toFixed(1))
          : 0;
      const prevCancellationRate =
        prevTotalPeriodOrders > 0
          ? Number(((prevCancelledPeriod / prevTotalPeriodOrders) * 100).toFixed(1))
          : 0;

      const platformRevenue = Number(platformRevRow?.sum || 0);
      const prevPlatformRevenue = Number(prevPlatformRevRow?.sum || 0);
      const platformRevenueIncreaseRate = calcActivityGrowth(platformRevenue, prevPlatformRevenue);

      const deliveryRevenue = Number(deliveryRevRow?.sum || 0);
      const prevDeliveryRevenue = Number(prevDeliveryRevRow?.sum || 0);
      const deliveryRevenueIncreaseRate = calcActivityGrowth(deliveryRevenue, prevDeliveryRevenue);

      const totalFinalTotal = Number(finalTotalRow?.sum || 0);
      const prevFinalTotal = Number(prevFinalTotalRow?.sum || 0);
      const aov =
        completedOrders > 0 ? Number((totalFinalTotal / completedOrders).toFixed(2)) : 0;
      const aovComparePeriod =
        prevCompletedOrders > 0
          ? Number((prevFinalTotal / prevCompletedOrders).toFixed(2))
          : 0;
      const aovGrowth = calcActivityGrowth(aov, aovComparePeriod);

      const orderStatusBreakdown = {
        pending: 0,
        confirmed: 0,
        preparing: 0,
        out_for_delivery: 0,
        delivered: 0,
        cancelled: 0,
      };
      statusBreakdownRaw.forEach((row) => {
        if (Object.prototype.hasOwnProperty.call(orderStatusBreakdown, row.status)) {
          orderStatusBreakdown[row.status] = Number(row.count);
        }
      });

      const userRoles = { consumer: 0, chef: 0 };
      userRolesRaw.forEach((row) => {
        if (Object.prototype.hasOwnProperty.call(userRoles, row.role)) {
          userRoles[row.role] = Number(row.count);
        }
      });

      const formattedTopKitchens = topKitchens.map((k) => ({
        name: k.name,
        completedOrders: Number(k.completedOrders || 0),
        revenue: Number(k.revenue || 0),
      }));

      const formattedTopChefs = topChefs.map((row) => ({
        chefName: row.chefName,
        kitchenName: row.kitchenName,
        completedOrders: Number(row.completedOrders || 0),
        revenue: Number(row.revenue || 0),
      }));

      const formattedTopCategories = topCategories.map((row) => ({
        name: row.name,
        unitsSold: Number(row.unitsSold || 0),
        revenue: Number(row.revenue || 0),
      }));

      const formattedTopGovernorates = topGovernorates.map((row) => ({
        governorate: row.governorate,
        ordersCount: Number(row.ordersCount || 0),
        revenue: Number(row.revenue || 0),
      }));

      const ratingAgg = Array.isArray(ratingAggRow) ? ratingAggRow[0] : ratingAggRow;
      const averageRating = ratingAgg?.avgrating
        ? Number(Number(ratingAgg.avgrating).toFixed(2))
        : 0;
      const totalReviews = Number(ratingAgg?.total || 0);

      const recentReviews = recentReviewsRaw.map((row) => ({
        id: row.id,
        rating: Number(row.rating || 0),
        comment: row.comment,
        reviewedAt: row.reviewedAt,
        kitchenName: row.kitchenName,
      }));

      const activeChefs = Number(activeChefsRow?.count || 0);

      const dailyTrend = [];
      const tempDate = new Date(startDate);
      let loopLimit = 0;
      while (tempDate <= endDate && loopLimit < MAX_TREND_DAYS) {
        const dateStr = tempDate.toISOString().split('T')[0];
        dailyTrend.push({
          date: dateStr,
          ordersCount: 0,
          revenue: 0,
          platformRevenue: 0,
          deliveryRevenue: 0,
        });
        tempDate.setDate(tempDate.getDate() + 1);
        loopLimit += 1;
      }

      dailyOrdersRaw.forEach((order) => {
        const orderDateStr = new Date(order.placed_at).toISOString().split('T')[0];
        const day = dailyTrend.find((t) => t.date === orderDateStr);
        if (day) {
          day.ordersCount += 1;
          day.revenue += Number(order.final_total_amount || 0);
          day.platformRevenue += Number(order.platform_fee_amount || 0);
          day.deliveryRevenue += Number(order.delivery_fee_amount || 0);
        }
      });

      dailyTrend.forEach((day) => {
        day.revenue = Number(day.revenue.toFixed(2));
        day.platformRevenue = Number(day.platformRevenue.toFixed(2));
        day.deliveryRevenue = Number(day.deliveryRevenue.toFixed(2));
      });

      res.status(200).json({
        range: {
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString(),
          previousStartDate: prevStartDate.toISOString(),
        },
        users: { total: totalUsers, increaseRate: usersIncreaseRate },
        kitchens: { totalActive: totalKitchens, increaseRate: kitchensIncreaseRate },
        orders: { completed: completedOrders, increaseRate: ordersIncreaseRate },
        platformRevenue: { total: platformRevenue, increaseRate: platformRevenueIncreaseRate },
        deliveryRevenue: { total: deliveryRevenue, increaseRate: deliveryRevenueIncreaseRate },
        extra: {
          aov,
          aovComparePeriod,
          aovGrowth,
          orderStatusBreakdown,
          userRoles,
          topKitchens: formattedTopKitchens,
          topChefs: formattedTopChefs,
          topCategories: formattedTopCategories,
          topGovernorates: formattedTopGovernorates,
          newUsers: { current: newUsers, previous: prevNewUsers, growth: newUsersGrowth },
          cancellationRate: {
            current: cancellationRate,
            previous: prevCancellationRate,
            currentCount: cancelledPeriod,
            totalOrders: totalPeriodOrders,
          },
          activeChefs,
          ratings: {
            averageRating,
            totalReviews,
            recent: recentReviews,
          },
          dailyTrend,
        },
      });
    } catch (error) {
      next(error);
    }
  });

  router.get('/export/orders.csv', async (req, res, next) => {
    try {
      const { startDate, endDate } = parseRange(req.query);
      const rows = await db('orders')
        .leftJoin('kitchens', 'orders.kitchen_id', 'kitchens.id')
        .leftJoin('users', 'orders.consumer_user_id', 'users.id')
        .leftJoin('consumer_addresses', 'orders.consumer_address_id', 'consumer_addresses.id')
        .where('orders.placed_at', '>=', startDate)
        .where('orders.placed_at', '<=', endDate)
        .select(
          'orders.id as id',
          'orders.status as status',
          'orders.placed_at as placedAt',
          'orders.delivered_at as deliveredAt',
          'orders.delivery_date as deliveryDate',
          'orders.subtotal_amount as subtotal',
          'orders.delivery_fee_amount as deliveryFee',
          'orders.platform_fee_amount as platformFee',
          'orders.final_total_amount as finalTotal',
          'orders.currency as currency',
          'kitchens.name as kitchenName',
          'users.email as consumerEmail',
          'consumer_addresses.city as city',
          'consumer_addresses.governorate as governorate'
        )
        .orderBy('orders.placed_at', 'desc');

      const csv = rowsToCsv(rows, [
        { label: 'Order ID', value: (r) => r.id },
        { label: 'Status', value: (r) => r.status },
        { label: 'Placed At', value: (r) => (r.placedAt ? new Date(r.placedAt).toISOString() : '') },
        { label: 'Delivered At', value: (r) => (r.deliveredAt ? new Date(r.deliveredAt).toISOString() : '') },
        { label: 'Delivery Date', value: (r) => r.deliveryDate },
        { label: 'Kitchen', value: (r) => r.kitchenName },
        { label: 'Consumer Email', value: (r) => r.consumerEmail },
        { label: 'City', value: (r) => r.city },
        { label: 'Governorate', value: (r) => r.governorate },
        { label: 'Subtotal', value: (r) => r.subtotal },
        { label: 'Delivery Fee', value: (r) => r.deliveryFee },
        { label: 'Platform Fee', value: (r) => r.platformFee },
        { label: 'Final Total', value: (r) => r.finalTotal },
        { label: 'Currency', value: (r) => r.currency },
      ]);

      sendCsv(res, `orders-${req.query.startDate || 'recent'}-${req.query.endDate || 'today'}.csv`, csv);
    } catch (error) {
      next(error);
    }
  });

  router.get('/export/users.csv', async (req, res, next) => {
    try {
      const { startDate, endDate } = parseRange(req.query);
      const rows = await db('users')
        .leftJoin('consumer_profiles', 'consumer_profiles.user_id', 'users.id')
        .leftJoin('chef_profiles', 'chef_profiles.user_id', 'users.id')
        .where('users.created_at', '>=', startDate)
        .where('users.created_at', '<=', endDate)
        .select(
          'users.id as id',
          'users.email as email',
          'users.role as role',
          'users.is_active as isActive',
          'users.email_verified_at as emailVerifiedAt',
          'users.created_at as createdAt',
          'consumer_profiles.display_name as consumerName',
          'chef_profiles.display_name as chefName'
        )
        .orderBy('users.created_at', 'desc');

      const csv = rowsToCsv(rows, [
        { label: 'User ID', value: (r) => r.id },
        { label: 'Email', value: (r) => r.email },
        { label: 'Role', value: (r) => r.role },
        { label: 'Active', value: (r) => (r.isActive ? 'yes' : 'no') },
        { label: 'Email Verified At', value: (r) => (r.emailVerifiedAt ? new Date(r.emailVerifiedAt).toISOString() : '') },
        { label: 'Created At', value: (r) => (r.createdAt ? new Date(r.createdAt).toISOString() : '') },
        { label: 'Display Name', value: (r) => r.consumerName || r.chefName || '' },
      ]);

      sendCsv(res, `users-${req.query.startDate || 'recent'}-${req.query.endDate || 'today'}.csv`, csv);
    } catch (error) {
      next(error);
    }
  });

  router.get('/export/kitchens.csv', async (req, res, next) => {
    try {
      const rows = await db('kitchens')
        .leftJoin('chef_profiles', 'kitchens.chef_profile_id', 'chef_profiles.id')
        .leftJoin('users', 'chef_profiles.user_id', 'users.id')
        .select(
          'kitchens.id as id',
          'kitchens.name as name',
          'kitchens.slug as slug',
          'kitchens.is_active as isActive',
          'kitchens.delivery_radius_km as deliveryRadiusKm',
          'kitchens.minimum_order_amount as minimumOrderAmount',
          'kitchens.created_at as createdAt',
          'chef_profiles.display_name as chefName',
          'users.email as chefEmail'
        )
        .orderBy('kitchens.created_at', 'desc');

      const csv = rowsToCsv(rows, [
        { label: 'Kitchen ID', value: (r) => r.id },
        { label: 'Name', value: (r) => r.name },
        { label: 'Slug', value: (r) => r.slug },
        { label: 'Active', value: (r) => (r.isActive ? 'yes' : 'no') },
        { label: 'Delivery Radius (km)', value: (r) => r.deliveryRadiusKm },
        { label: 'Minimum Order', value: (r) => r.minimumOrderAmount },
        { label: 'Chef Name', value: (r) => r.chefName },
        { label: 'Chef Email', value: (r) => r.chefEmail },
        { label: 'Created At', value: (r) => (r.createdAt ? new Date(r.createdAt).toISOString() : '') },
      ]);

      sendCsv(res, 'kitchens.csv', csv);
    } catch (error) {
      next(error);
    }
  });

  return router;
}

module.exports = { createAdminApiRouter };
