const TABLES = {
  kitchens: 'kitchens',
};

exports.up = async function up(knex) {
  await knex.schema.alterTable(TABLES.kitchens, (table) => {
    table.decimal('base_delivery_fee_amount', 10, 2);
  });

  await knex(TABLES.kitchens).update({
    base_delivery_fee_amount: knex.ref('minimum_order_amount'),
  });
};

exports.down = async function down(knex) {
  await knex.schema.alterTable(TABLES.kitchens, (table) => {
    table.dropColumn('base_delivery_fee_amount');
  });
};
