const primitives = require('./primitives');
const auth = require('./auth');
const consumerProfiles = require('./consumer-profiles');
const addresses = require('./addresses');
const orders = require('./orders');
const cart = require('./cart');
const kitchens = require('./kitchens');
const menus = require('./menus');
const pricing = require('./pricing');
const reviews = require('./reviews');
const chefOperations = require('./chef-operations');
const errors = require('./errors');

module.exports = {
  primitives,
  auth,
  consumerProfiles,
  addresses,
  orders,
  cart,
  kitchens,
  menus,
  pricing,
  reviews,
  chefOperations,
  errors,
};
