const TABLES = {
  kitchens: 'kitchens',
};

exports.up = async function up(knex) {
  await knex.schema.alterTable(TABLES.kitchens, (table) => {
    table.text('address_line_1');
  });
};

exports.down = async function down(knex) {
  await knex.schema.alterTable(TABLES.kitchens, (table) => {
    table.dropColumn('address_line_1');
  });
};
