exports.up = async function up(knex) {
  await knex.schema.alterTable('order_items', (table) => {
    table.text('note');
  });
};

exports.down = async function down(knex) {
  await knex.schema.alterTable('order_items', (table) => {
    table.dropColumn('note');
  });
};
