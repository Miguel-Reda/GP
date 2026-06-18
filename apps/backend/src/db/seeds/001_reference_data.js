const { TABLES } = require('../migrations/001_base_schema');

const menuCategories = [
  { name: 'Trays', slug: 'trays', sort_order: 1 },
  { name: 'Chicken', slug: 'chicken', sort_order: 2 },
  { name: 'Dessert', slug: 'dessert', sort_order: 3 },
  { name: 'Grills', slug: 'grills', sort_order: 4 },
  { name: 'Breakfast', slug: 'breakfast', sort_order: 5 },
];

const deliveryFeeTiers = [
  { min_distance_km: 0, max_distance_km: 2, fee_amount: 15, sort_order: 1 },
  { min_distance_km: 2, max_distance_km: 5, fee_amount: 25, sort_order: 2 },
  { min_distance_km: 5, max_distance_km: 8, fee_amount: 35, sort_order: 3 },
  { min_distance_km: 8, max_distance_km: 12, fee_amount: 45, sort_order: 4 },
  { min_distance_km: 12, max_distance_km: null, fee_amount: 60, sort_order: 5 },
];

exports.seed = async function seed(knex) {
  await knex('platform_settings').del();
  await knex(TABLES.deliveryFeeTiers).del();
  await knex(TABLES.menuCategories).del();

  await knex(TABLES.menuCategories).insert(menuCategories);
  await knex(TABLES.deliveryFeeTiers).insert(deliveryFeeTiers);
  await knex('platform_settings').insert({
    id: knex.raw('gen_random_uuid()'),
    platform_fee_amount: 15,
  });
};

exports.menuCategories = menuCategories;
exports.deliveryFeeTiers = deliveryFeeTiers;
