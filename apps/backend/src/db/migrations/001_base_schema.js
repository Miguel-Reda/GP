const TABLES = {
  users: 'users',
  consumerProfiles: 'consumer_profiles',
  consumerAddresses: 'consumer_addresses',
  authTokens: 'auth_tokens',
  chefProfiles: 'chef_profiles',
  kitchens: 'kitchens',
  menuCategories: 'menu_categories',
  menuItems: 'menu_items',
  menuItemIngredients: 'menu_item_ingredients',
  chefCapacityDays: 'chef_capacity_days',
  deliveryFeeTiers: 'delivery_fee_tiers',
  cartSnapshots: 'cart_snapshots',
  favorites: 'favorites',
  idempotencyKeys: 'idempotency_keys',
  orders: 'orders',
  orderItems: 'order_items',
  orderStatusEvents: 'order_status_events',
  reviews: 'reviews',
};

function uuidPrimary(table, knex) {
  table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
}

exports.TABLES = TABLES;

exports.up = async function up(knex) {
  await knex.raw('CREATE EXTENSION IF NOT EXISTS postgis');
  await knex.raw('CREATE EXTENSION IF NOT EXISTS pgcrypto');

  await knex.schema.createTable(TABLES.users, (table) => {
    uuidPrimary(table, knex);
    table.text('email').notNullable().unique();
    table.text('phone_number').unique();
    table.text('password_hash').notNullable();
    table.enu('role', ['consumer', 'chef'], {
      useNative: true,
      enumName: 'user_role',
    }).notNullable();
    table.timestamp('email_verified_at', { useTz: true });
    table.boolean('is_active').notNullable().defaultTo(true);
    table.timestamps(true, true);
  });

  await knex.schema.createTable(TABLES.consumerProfiles, (table) => {
    uuidPrimary(table, knex);
    table
      .uuid('user_id')
      .notNullable()
      .unique()
      .references('id')
      .inTable(TABLES.users)
      .onDelete('CASCADE');
    table.text('display_name').notNullable();
    table.jsonb('preferred_cuisine_tags').notNullable().defaultTo(knex.raw("'[]'::jsonb"));
    table.jsonb('dietary_tags').notNullable().defaultTo(knex.raw("'[]'::jsonb"));
    table.timestamps(true, true);
  });

  await knex.schema.createTable(TABLES.consumerAddresses, (table) => {
    uuidPrimary(table, knex);
    table
      .uuid('consumer_profile_id')
      .notNullable()
      .references('id')
      .inTable(TABLES.consumerProfiles)
      .onDelete('CASCADE');
    table.text('label').notNullable();
    table.text('recipient_name').notNullable();
    table.text('address_line_1').notNullable();
    table.text('address_line_2');
    table.text('city').notNullable();
    table.text('governorate').notNullable();
    table.text('postal_code');
    table.text('delivery_notes');
    table.specificType('location_point', 'geometry(Point, 4326)').notNullable();
    table.timestamps(true, true);
    table.index(['location_point'], 'consumer_addresses_location_point_gix', 'gist');
  });

  await knex.schema.createTable(TABLES.authTokens, (table) => {
    uuidPrimary(table, knex);
    table
      .uuid('user_id')
      .notNullable()
      .references('id')
      .inTable(TABLES.users)
      .onDelete('CASCADE');
    table.text('token_hash').notNullable().unique();
    table
      .enu('token_type', ['refresh', 'email_verification', 'password_reset'], {
        useNative: true,
        enumName: 'auth_token_type',
      })
      .notNullable();
    table.timestamp('expires_at', { useTz: true }).notNullable();
    table.timestamp('revoked_at', { useTz: true });
    table.text('revocation_reason');
    table.timestamp('consumed_at', { useTz: true });
    table.timestamp('last_used_at', { useTz: true });
    table.timestamps(true, true);
    table.index(['user_id', 'token_type']);
  });

  await knex.schema.createTable(TABLES.chefProfiles, (table) => {
    uuidPrimary(table, knex);
    table
      .uuid('user_id')
      .notNullable()
      .unique()
      .references('id')
      .inTable(TABLES.users)
      .onDelete('CASCADE');
    table.text('display_name').notNullable();
    table.text('bio');
    table.jsonb('specialty_tags').notNullable().defaultTo(knex.raw("'[]'::jsonb"));
    table.boolean('is_accepting_orders').notNullable().defaultTo(false);
    table.timestamps(true, true);
  });

  await knex.schema.createTable(TABLES.kitchens, (table) => {
    uuidPrimary(table, knex);
    table
      .uuid('chef_profile_id')
      .notNullable()
      .unique()
      .references('id')
      .inTable(TABLES.chefProfiles)
      .onDelete('CASCADE');
    table.text('name').notNullable();
    table.text('slug').notNullable().unique();
    table.text('description');
    table.specificType('location_point', 'geometry(Point, 4326)').notNullable();
    table.decimal('delivery_radius_km', 6, 2).notNullable();
    table.decimal('minimum_order_amount', 10, 2).notNullable().defaultTo(0);
    table.boolean('is_active').notNullable().defaultTo(true);
    table.timestamps(true, true);
    table.index(['location_point'], 'kitchens_location_point_gix', 'gist');
  });

  await knex.schema.createTable(TABLES.menuCategories, (table) => {
    uuidPrimary(table, knex);
    table.text('name').notNullable().unique();
    table.text('slug').notNullable().unique();
    table.integer('sort_order').notNullable().defaultTo(0);
    table.boolean('is_active').notNullable().defaultTo(true);
    table.timestamps(true, true);
  });

  await knex.schema.createTable(TABLES.menuItems, (table) => {
    uuidPrimary(table, knex);
    table
      .uuid('kitchen_id')
      .notNullable()
      .references('id')
      .inTable(TABLES.kitchens)
      .onDelete('CASCADE');
    table
      .uuid('menu_category_id')
      .notNullable()
      .references('id')
      .inTable(TABLES.menuCategories)
      .onDelete('RESTRICT');
    table.text('name').notNullable();
    table.text('description');
    table.decimal('price_amount', 10, 2).notNullable();
    table.text('currency').notNullable().defaultTo('EGP');
    table.integer('prep_minutes').notNullable().defaultTo(0);
    table.boolean('is_available').notNullable().defaultTo(true);
    table.integer('available_quantity');
    table.timestamps(true, true);
    table.index(['kitchen_id', 'menu_category_id']);
  });

  await knex.schema.createTable(TABLES.menuItemIngredients, (table) => {
    uuidPrimary(table, knex);
    table
      .uuid('menu_item_id')
      .notNullable()
      .references('id')
      .inTable(TABLES.menuItems)
      .onDelete('CASCADE');
    table.text('name').notNullable();
    table.boolean('is_optional').notNullable().defaultTo(false);
    table.integer('sort_order').notNullable().defaultTo(0);
    table.timestamps(true, true);
    table.index(['menu_item_id']);
  });

  await knex.schema.createTable(TABLES.chefCapacityDays, (table) => {
    uuidPrimary(table, knex);
    table
      .uuid('kitchen_id')
      .notNullable()
      .references('id')
      .inTable(TABLES.kitchens)
      .onDelete('CASCADE');
    table.date('capacity_date').notNullable();
    table.integer('max_orders').notNullable();
    table.integer('reserved_orders').notNullable().defaultTo(0);
    table.boolean('is_closed').notNullable().defaultTo(false);
    table.timestamps(true, true);
    table.unique(['kitchen_id', 'capacity_date'], 'chef_capacity_days_kitchen_date_unique');
  });

  await knex.schema.createTable(TABLES.deliveryFeeTiers, (table) => {
    uuidPrimary(table, knex);
    table.decimal('min_distance_km', 6, 2).notNullable();
    table.decimal('max_distance_km', 6, 2);
    table.decimal('fee_amount', 10, 2).notNullable();
    table.text('currency').notNullable().defaultTo('EGP');
    table.integer('sort_order').notNullable().defaultTo(0);
    table.boolean('is_active').notNullable().defaultTo(true);
    table.timestamps(true, true);
    table.index(['min_distance_km', 'max_distance_km']);
  });

  await knex.schema.createTable(TABLES.cartSnapshots, (table) => {
    uuidPrimary(table, knex);
    table
      .uuid('consumer_user_id')
      .notNullable()
      .unique()
      .references('id')
      .inTable(TABLES.users)
      .onDelete('CASCADE');
    table
      .uuid('kitchen_id')
      .notNullable()
      .references('id')
      .inTable(TABLES.kitchens)
      .onDelete('RESTRICT');
    table.integer('cart_version').notNullable().defaultTo(1);
    table.jsonb('items').notNullable().defaultTo(knex.raw("'[]'::jsonb"));
    table.decimal('subtotal_amount', 10, 2).notNullable().defaultTo(0);
    table.timestamps(true, true);
  });

  await knex.schema.createTable(TABLES.favorites, (table) => {
    uuidPrimary(table, knex);
    table
      .uuid('consumer_user_id')
      .notNullable()
      .references('id')
      .inTable(TABLES.users)
      .onDelete('CASCADE');
    table
      .uuid('kitchen_id')
      .notNullable()
      .references('id')
      .inTable(TABLES.kitchens)
      .onDelete('CASCADE');
    table.timestamps(true, true);
    table.unique(['consumer_user_id', 'kitchen_id'], 'favorites_consumer_kitchen_unique');
  });

  await knex.schema.createTable(TABLES.orders, (table) => {
    uuidPrimary(table, knex);
    table
      .uuid('consumer_user_id')
      .notNullable()
      .references('id')
      .inTable(TABLES.users)
      .onDelete('CASCADE');
    table
      .uuid('kitchen_id')
      .notNullable()
      .references('id')
      .inTable(TABLES.kitchens)
      .onDelete('RESTRICT');
    table
      .uuid('consumer_address_id')
      .notNullable()
      .references('id')
      .inTable(TABLES.consumerAddresses)
      .onDelete('RESTRICT');
    table
      .uuid('cart_snapshot_id')
      .references('id')
      .inTable(TABLES.cartSnapshots)
      .onDelete('SET NULL');
    table
      .enu('status', ['pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'], {
        useNative: true,
        enumName: 'order_status',
      })
      .notNullable()
      .defaultTo('pending');
    table
      .enu('cod_settlement_status', ['pending_collection', 'collected', 'reconciled'], {
        useNative: true,
        enumName: 'cod_settlement_status',
      })
      .notNullable()
      .defaultTo('pending_collection');
    table.decimal('subtotal_amount', 10, 2).notNullable();
    table.decimal('delivery_fee_amount', 10, 2).notNullable();
    table.decimal('platform_fee_amount', 10, 2).notNullable();
    table.decimal('final_total_amount', 10, 2).notNullable();
    table.text('currency').notNullable().defaultTo('EGP');
    table.date('delivery_date').notNullable();
    table.text('quote_hash');
    table.timestamp('placed_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('delivered_at', { useTz: true });
    table.timestamp('cancelled_at', { useTz: true });
    table.text('cancellation_reason');
    table.timestamps(true, true);
    table.index(['consumer_user_id', 'status']);
    table.index(['kitchen_id', 'status']);
  });

  await knex.schema.createTable(TABLES.idempotencyKeys, (table) => {
    uuidPrimary(table, knex);
    table
      .uuid('consumer_user_id')
      .notNullable()
      .references('id')
      .inTable(TABLES.users)
      .onDelete('CASCADE');
    table.text('endpoint_name').notNullable();
    table.text('request_key').notNullable();
    table.text('request_hash');
    table
      .uuid('order_id')
      .references('id')
      .inTable(TABLES.orders)
      .onDelete('SET NULL');
    table.timestamp('expires_at', { useTz: true }).notNullable();
    table.timestamp('used_at', { useTz: true });
    table.timestamps(true, true);
    table.unique(['consumer_user_id', 'endpoint_name', 'request_key'], 'idempotency_keys_request_scope_unique');
    table.index(['request_key']);
  });

  await knex.schema.createTable(TABLES.orderItems, (table) => {
    uuidPrimary(table, knex);
    table
      .uuid('order_id')
      .notNullable()
      .references('id')
      .inTable(TABLES.orders)
      .onDelete('CASCADE');
    table
      .uuid('menu_item_id')
      .references('id')
      .inTable(TABLES.menuItems)
      .onDelete('SET NULL');
    table.text('item_name').notNullable();
    table.decimal('unit_price_amount', 10, 2).notNullable();
    table.integer('quantity').notNullable();
    table.decimal('line_total_amount', 10, 2).notNullable();
    table.timestamps(true, true);
    table.index(['order_id']);
  });

  await knex.schema.createTable(TABLES.orderStatusEvents, (table) => {
    uuidPrimary(table, knex);
    table
      .uuid('order_id')
      .notNullable()
      .references('id')
      .inTable(TABLES.orders)
      .onDelete('CASCADE');
    table
      .enu('status', ['pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'], {
        useNative: true,
        enumName: 'order_status_event_status',
      })
      .notNullable();
    table
      .uuid('actor_user_id')
      .references('id')
      .inTable(TABLES.users)
      .onDelete('SET NULL');
    table.text('actor_role');
    table.text('note');
    table.timestamp('occurred_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamps(true, true);
    table.index(['order_id', 'occurred_at']);
  });

  await knex.schema.createTable(TABLES.reviews, (table) => {
    uuidPrimary(table, knex);
    table
      .uuid('order_id')
      .notNullable()
      .references('id')
      .inTable(TABLES.orders)
      .onDelete('CASCADE');
    table
      .uuid('consumer_user_id')
      .notNullable()
      .references('id')
      .inTable(TABLES.users)
      .onDelete('CASCADE');
    table
      .uuid('kitchen_id')
      .notNullable()
      .references('id')
      .inTable(TABLES.kitchens)
      .onDelete('CASCADE');
    table.integer('chef_rating').notNullable();
    table.text('comment');
    table.timestamp('reviewed_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamps(true, true);
    table.unique(['order_id'], 'reviews_order_id_unique');
  });
};

exports.down = async function down(knex) {
  for (const tableName of [
    TABLES.reviews,
    TABLES.orderStatusEvents,
    TABLES.orderItems,
    TABLES.orders,
    TABLES.idempotencyKeys,
    TABLES.favorites,
    TABLES.cartSnapshots,
    TABLES.deliveryFeeTiers,
    TABLES.chefCapacityDays,
    TABLES.menuItemIngredients,
    TABLES.menuItems,
    TABLES.menuCategories,
    TABLES.kitchens,
    TABLES.chefProfiles,
    TABLES.authTokens,
    TABLES.consumerAddresses,
    TABLES.consumerProfiles,
    TABLES.users,
  ]) {
    // eslint-disable-next-line no-await-in-loop
    await knex.schema.dropTableIfExists(tableName);
  }

  await knex.raw('DROP TYPE IF EXISTS order_status_event_status');
  await knex.raw('DROP TYPE IF EXISTS order_status');
  await knex.raw('DROP TYPE IF EXISTS cod_settlement_status');
  await knex.raw('DROP TYPE IF EXISTS auth_token_type');
  await knex.raw('DROP TYPE IF EXISTS user_role');
};
