exports.up = async function up(knex) {
  await knex.schema.createTable('platform_settings', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.decimal('platform_fee_amount', 10, 2).notNullable().defaultTo(15);
    table.timestamps(true, true);
  });

  await knex('platform_settings').insert({
    platform_fee_amount: 15,
  });
};

exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('platform_settings');
};
