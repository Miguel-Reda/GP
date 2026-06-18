const express = require('express');
const { createAuthRouter } = require('../modules/auth/routes');
const { createConsumerProfilesRouter } = require('../modules/consumer-profiles/routes');
const { createPreferencesRouter } = require('../modules/preferences/routes');
const { createChefProfilesRouter } = require('../modules/chef-profiles/routes');
const { createKitchensRouter } = require('../modules/kitchens/routes');
const { createMenusRouter } = require('../modules/menus/routes');
const { createCapacityRouter } = require('../modules/capacity/routes');
const { createAddressesRouter } = require('../modules/addresses/routes');
const { createCartRouter } = require('../modules/cart/routes');
const { createFavoritesRouter } = require('../modules/favorites/routes');
const { createPricingRouter } = require('../modules/pricing/routes');
const { createOrdersRouter } = require('../modules/orders/routes');
const { createReviewsRouter } = require('../modules/reviews/routes');
const { createDashboardRouter } = require('../modules/dashboard/routes');
const { createChefOperationsRouter } = require('../modules/chef-operations/routes');

function createRouter({
  authRouter = createAuthRouter(),
  consumerProfilesRouter = createConsumerProfilesRouter(),
  preferencesRouter = createPreferencesRouter(),
  chefProfilesRouter = createChefProfilesRouter(),
  kitchensRouter = createKitchensRouter(),
  menusRouter = createMenusRouter(),
  capacityRouter = createCapacityRouter(),
  addressesRouter = createAddressesRouter(),
  cartRouter = createCartRouter(),
  favoritesRouter = createFavoritesRouter(),
  pricingRouter = createPricingRouter(),
  ordersRouter = createOrdersRouter(),
  reviewsRouter = createReviewsRouter(),
  dashboardRouter = createDashboardRouter(),
  chefOperationsRouter = createChefOperationsRouter(),
} = {}) {
  const router = express.Router();

  router.get('/health', (_req, res) => {
    res.status(200).json({ ok: true });
  });

  router.use('/auth', authRouter);
  router.use(consumerProfilesRouter);
  router.use(preferencesRouter);
  router.use(chefProfilesRouter);
  router.use(kitchensRouter);
  router.use(menusRouter);
  router.use(capacityRouter);
  router.use(addressesRouter);
  router.use(cartRouter);
  router.use(favoritesRouter);
  router.use(pricingRouter);
  router.use(ordersRouter);
  router.use(reviewsRouter);
  router.use(dashboardRouter);
  router.use(chefOperationsRouter);

  return router;
}

module.exports = {
  createRouter,
};
