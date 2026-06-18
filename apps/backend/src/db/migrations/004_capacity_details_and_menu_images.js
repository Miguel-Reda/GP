exports.up = async function up(knex) {
  await knex.schema.alterTable('chef_capacity_days', (table) => {
    table.time('order_cutoff_time').notNullable().defaultTo('23:00:00');
    table.jsonb('per_dish_limits').notNullable().defaultTo(knex.raw("'[]'::jsonb"));
  });

  await knex('chef_capacity_days')
    .whereNull('order_cutoff_time')
    .update({
      order_cutoff_time: '23:00:00',
      per_dish_limits: knex.raw("coalesce(per_dish_limits, '[]'::jsonb)"),
    });

  await knex.schema.alterTable('menu_items', (table) => {
    table.text('image_url');
  });
};

exports.down = async function down(knex) {
  await knex.schema.alterTable('menu_items', (table) => {
    table.dropColumn('image_url');
  });

  await knex.schema.alterTable('chef_capacity_days', (table) => {
    table.dropColumn('per_dish_limits');
    table.dropColumn('order_cutoff_time');
  });
};
