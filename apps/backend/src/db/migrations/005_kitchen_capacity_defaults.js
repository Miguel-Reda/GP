exports.up = async function up(knex) {
  await knex.schema.createTable('kitchen_capacity_defaults', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table
      .uuid('kitchen_id')
      .notNullable()
      .references('id')
      .inTable('kitchens')
      .onDelete('CASCADE');
    table.date('effective_start_date').notNullable();
    table.time('order_cutoff_time').notNullable().defaultTo('23:00:00');
    table.jsonb('per_dish_limits').notNullable().defaultTo(knex.raw("'[]'::jsonb"));
    table.timestamps(true, true);
    table.unique(['kitchen_id', 'effective_start_date'], 'kitchen_capacity_defaults_unique');
    table.index(['kitchen_id', 'effective_start_date'], 'kitchen_capacity_defaults_lookup_idx');
  });
};

exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('kitchen_capacity_defaults');
};
