exports.up = async function up(knex) {
  await knex.schema.alterTable('reviews', (table) => {
    table.jsonb('feedback_tags').notNullable().defaultTo(knex.raw("'[]'::jsonb"));
  });

  await knex.schema.createTable('review_item_ratings', (table) => {
    table.uuid('review_id').notNullable().references('id').inTable('reviews').onDelete('CASCADE');
    table.uuid('menu_item_id').references('id').inTable('menu_items').onDelete('SET NULL');
    table.integer('rating').notNullable();
    table.timestamps(true, true);
    table.unique(['review_id', 'menu_item_id'], 'review_item_ratings_review_item_unique');
    table.index(['menu_item_id']);
  });
};

exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('review_item_ratings');

  await knex.schema.alterTable('reviews', (table) => {
    table.dropColumn('feedback_tags');
  });
};
