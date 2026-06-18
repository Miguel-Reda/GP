const { TABLES } = require('../migrations/001_base_schema');
const { hashPassword } = require('../../modules/auth/tokens');

function buildPoint(knex, latitude, longitude) {
  return knex.raw('ST_SetSRID(ST_MakePoint(?, ?), 4326)', [longitude, latitude]);
}

function createDateOffset(days, hours = 12, minutes = 0) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(hours, minutes, 0, 0);
  return date;
}

function toIso(value) {
  return value.toISOString();
}

exports.seed = async function seed(knex) {
  await knex(TABLES.reviews).del();
  await knex(TABLES.orderStatusEvents).del();
  await knex(TABLES.orderItems).del();
  await knex(TABLES.orders).del();
  await knex(TABLES.idempotencyKeys).del();
  await knex(TABLES.favorites).del();
  await knex(TABLES.cartSnapshots).del();
  await knex(TABLES.chefCapacityDays).del();
  await knex(TABLES.menuItemIngredients).del();
  await knex(TABLES.menuItems).del();
  await knex(TABLES.kitchens).del();
  await knex(TABLES.chefProfiles).del();
  await knex(TABLES.consumerAddresses).del();
  await knex(TABLES.consumerProfiles).del();
  await knex(TABLES.authTokens).del();
  await knex(TABLES.users).del();

  const ids = {
    consumerUser: '00000000-0000-4000-8000-000000000101',
    guestUser: '00000000-0000-4000-8000-000000000102',
    consumerProfile: '00000000-0000-4000-8000-000000000201',
    guestProfile: '00000000-0000-4000-8000-000000000202',
    addressHome: '00000000-0000-4000-8000-000000000301',
    addressWork: '00000000-0000-4000-8000-000000000302',
    guestAddress: '00000000-0000-4000-8000-000000000303',
    chefUsers: {
      amina: '00000000-0000-4000-8000-000000000401',
      nadia: '00000000-0000-4000-8000-000000000402',
      layla: '00000000-0000-4000-8000-000000000403',
      mariam: '00000000-0000-4000-8000-000000000404',
      hassan: '00000000-0000-4000-8000-000000000405',
      yasmine: '00000000-0000-4000-8000-000000000406',
    },
    chefProfiles: {
      amina: '00000000-0000-4000-8000-000000000501',
      nadia: '00000000-0000-4000-8000-000000000502',
      layla: '00000000-0000-4000-8000-000000000503',
      mariam: '00000000-0000-4000-8000-000000000504',
      hassan: '00000000-0000-4000-8000-000000000505',
      yasmine: '00000000-0000-4000-8000-000000000506',
    },
    kitchens: {
      bayt: '00000000-0000-4000-8000-000000000601',
      nana: '00000000-0000-4000-8000-000000000602',
      morning: '00000000-0000-4000-8000-000000000603',
      warda: '00000000-0000-4000-8000-000000000604',
      samak: '00000000-0000-4000-8000-000000000605',
      feteer: '00000000-0000-4000-8000-000000000606',
    },
    items: {
      baytMixedGrill: '00000000-0000-4000-8000-000000000701',
      baytMahshi: '00000000-0000-4000-8000-000000000702',
      baytChickenRice: '00000000-0000-4000-8000-000000000703',
      baytKonafa: '00000000-0000-4000-8000-000000000704',
      nanaMixedGrill: '00000000-0000-4000-8000-000000000705',
      nanaMahshi: '00000000-0000-4000-8000-000000000706',
      nanaChicken: '00000000-0000-4000-8000-000000000707',
      nanaBreadPudding: '00000000-0000-4000-8000-000000000708',
      morningBreakfast: '00000000-0000-4000-8000-000000000709',
      morningRoastChicken: '00000000-0000-4000-8000-000000000710',
      morningDateCake: '00000000-0000-4000-8000-000000000711',
      wardaSampler: '00000000-0000-4000-8000-000000000712',
      wardaBasbousa: '00000000-0000-4000-8000-000000000713',
      samakFishTray: '00000000-0000-4000-8000-000000000714',
      samakShrimpRice: '00000000-0000-4000-8000-000000000715',
      feteerSmokedTurkey: '00000000-0000-4000-8000-000000000716',
      feteerCheeseHoney: '00000000-0000-4000-8000-000000000717',
    },
    favorites: {
      bayt: '00000000-0000-4000-8000-000000000801',
      nana: '00000000-0000-4000-8000-000000000802',
    },
    cart: '00000000-0000-4000-8000-000000000901',
    orders: {
      currentPreparing: '00000000-0000-4000-8000-000000001001',
      currentOnTheWay: '00000000-0000-4000-8000-000000001002',
      currentDelivered: '00000000-0000-4000-8000-000000001003',
      reviewBayt: '00000000-0000-4000-8000-000000001004',
      reviewNana: '00000000-0000-4000-8000-000000001005',
      reviewMorning: '00000000-0000-4000-8000-000000001006',
      reviewWarda: '00000000-0000-4000-8000-000000001007',
    },
  };

  const menuCategories = await knex(TABLES.menuCategories).select('id', 'slug');
  const categoryIdBySlug = Object.fromEntries(menuCategories.map((category) => [category.slug, category.id]));

  await knex(TABLES.users).insert([
    {
      id: ids.consumerUser,
      email: 'halim@khalty.app',
      phone_number: '+201001234567',
      password_hash: hashPassword('Password123!'),
      role: 'consumer',
      email_verified_at: createDateOffset(-14, 9, 0),
      is_active: true,
    },
    {
      id: ids.guestUser,
      email: 'rana@khalty.app',
      phone_number: '+201001234568',
      password_hash: hashPassword('Password123!'),
      role: 'consumer',
      email_verified_at: createDateOffset(-18, 10, 15),
      is_active: true,
    },
    {
      id: ids.chefUsers.amina,
      email: 'amina@khalty.app',
      phone_number: '+201001234571',
      password_hash: hashPassword('Password123!'),
      role: 'chef',
      email_verified_at: createDateOffset(-40, 9, 30),
      is_active: true,
    },
    {
      id: ids.chefUsers.nadia,
      email: 'nadia@khalty.app',
      phone_number: '+201001234572',
      password_hash: hashPassword('Password123!'),
      role: 'chef',
      email_verified_at: createDateOffset(-40, 9, 45),
      is_active: true,
    },
    {
      id: ids.chefUsers.layla,
      email: 'layla@khalty.app',
      phone_number: '+201001234573',
      password_hash: hashPassword('Password123!'),
      role: 'chef',
      email_verified_at: createDateOffset(-39, 11, 0),
      is_active: true,
    },
    {
      id: ids.chefUsers.mariam,
      email: 'mariam@khalty.app',
      phone_number: '+201001234574',
      password_hash: hashPassword('Password123!'),
      role: 'chef',
      email_verified_at: createDateOffset(-41, 10, 0),
      is_active: true,
    },
    {
      id: ids.chefUsers.hassan,
      email: 'hassan@khalty.app',
      phone_number: '+201001234575',
      password_hash: hashPassword('Password123!'),
      role: 'chef',
      email_verified_at: createDateOffset(-38, 12, 0),
      is_active: true,
    },
    {
      id: ids.chefUsers.yasmine,
      email: 'yasmine@khalty.app',
      phone_number: '+201001234576',
      password_hash: hashPassword('Password123!'),
      role: 'chef',
      email_verified_at: createDateOffset(-36, 12, 30),
      is_active: true,
    },
  ]);

  await knex(TABLES.consumerProfiles).insert([
    {
      id: ids.consumerProfile,
      user_id: ids.consumerUser,
      display_name: 'Halim Samy',
      preferred_cuisine_tags: JSON.stringify(['Egyptian', 'Grills']),
      dietary_tags: JSON.stringify(['Halal']),
    },
    {
      id: ids.guestProfile,
      user_id: ids.guestUser,
      display_name: 'Rana Adel',
      preferred_cuisine_tags: JSON.stringify(['Comfort food']),
      dietary_tags: JSON.stringify(['Vegetarian']),
    },
  ]);

  await knex(TABLES.consumerAddresses).insert([
    {
      id: ids.addressHome,
      consumer_profile_id: ids.consumerProfile,
      label: 'Home',
      recipient_name: 'Halim Samy',
      address_line_1: '14 Street, Building 8',
      city: 'Maadi',
      governorate: 'Cairo',
      location_point: buildPoint(knex, 29.9619, 31.2566),
    },
    {
      id: ids.addressWork,
      consumer_profile_id: ids.consumerProfile,
      label: 'Work',
      recipient_name: 'Halim Samy',
      address_line_1: '15 Street, Building 10',
      city: 'Maadi',
      governorate: 'Cairo',
      location_point: buildPoint(knex, 29.9652, 31.2599),
    },
    {
      id: ids.guestAddress,
      consumer_profile_id: ids.guestProfile,
      label: 'Home',
      recipient_name: 'Rana Adel',
      address_line_1: '23 Street, Building 4',
      city: 'Maadi',
      governorate: 'Cairo',
      location_point: buildPoint(knex, 29.9691, 31.2521),
    },
  ]);

  await knex(TABLES.chefProfiles).insert([
    { id: ids.chefProfiles.amina, user_id: ids.chefUsers.amina, display_name: 'Chef Amina', bio: 'Stuffed vegetables, grills, and big family trays.', specialty_tags: JSON.stringify(['Trays', 'Grills']), is_accepting_orders: true },
    { id: ids.chefProfiles.nadia, user_id: ids.chefUsers.nadia, display_name: 'Chef Nadia', bio: 'Comfort trays, stuffed favorites, and warm late-night boxes.', specialty_tags: JSON.stringify(['Comfort food', 'Chicken']), is_accepting_orders: true },
    { id: ids.chefProfiles.layla, user_id: ids.chefUsers.layla, display_name: 'Chef Layla', bio: 'Breakfast trays and slow-roasted chicken for weekday lunches.', specialty_tags: JSON.stringify(['Breakfast', 'Chicken']), is_accepting_orders: true },
    { id: ids.chefProfiles.mariam, user_id: ids.chefUsers.mariam, display_name: 'Chef Mariam', bio: 'Dessert boxes and classic basbousa with seasonal bakes.', specialty_tags: JSON.stringify(['Dessert']), is_accepting_orders: true },
    { id: ids.chefProfiles.hassan, user_id: ids.chefUsers.hassan, display_name: 'Chef Hassan', bio: 'Seafood trays and rice pots with Alexandrian seasoning.', specialty_tags: JSON.stringify(['Trays']), is_accepting_orders: true },
    { id: ids.chefProfiles.yasmine, user_id: ids.chefUsers.yasmine, display_name: 'Chef Yasmine', bio: 'Savory feteer and sweet baked layers for next-day sharing.', specialty_tags: JSON.stringify(['Breakfast', 'Dessert']), is_accepting_orders: true },
  ]);

  await knex(TABLES.kitchens).insert([
    {
      id: ids.kitchens.bayt,
      chef_profile_id: ids.chefProfiles.amina,
      name: 'Bayt El Mahshi',
      slug: 'bayt-el-mahshi',
      description: 'Family trays, stuffed vegetables, and mixed grills for next-day delivery.',
      location_point: buildPoint(knex, 29.986, 31.2554),
      delivery_radius_km: 9,
      minimum_order_amount: 140,
      is_active: true,
    },
    {
      id: ids.kitchens.nana,
      chef_profile_id: ids.chefProfiles.nadia,
      name: "Nana's Oven",
      slug: 'nanas-oven',
      description: 'Comfort trays, stuffed favorites, and warm late-night boxes.',
      location_point: buildPoint(knex, 29.9835, 31.269),
      delivery_radius_km: 10,
      minimum_order_amount: 140,
      is_active: true,
    },
    {
      id: ids.kitchens.morning,
      chef_profile_id: ids.chefProfiles.layla,
      name: 'Morning Table',
      slug: 'morning-table',
      description: 'Breakfast trays, roast chicken, and bright lunch boxes.',
      location_point: buildPoint(knex, 29.972, 31.2465),
      delivery_radius_km: 8,
      minimum_order_amount: 130,
      is_active: true,
    },
    {
      id: ids.kitchens.warda,
      chef_profile_id: ids.chefProfiles.mariam,
      name: 'Warda Sweets',
      slug: 'warda-sweets',
      description: 'Dessert boxes, basbousa slabs, and add-on sweets for tomorrow.',
      location_point: buildPoint(knex, 29.9698, 31.2598),
      delivery_radius_km: 8,
      minimum_order_amount: 120,
      is_active: true,
    },
    {
      id: ids.kitchens.samak,
      chef_profile_id: ids.chefProfiles.hassan,
      name: 'Dawet Samak',
      slug: 'dawet-samak',
      description: 'Fish trays, shrimp rice, and seafood sides for family lunch.',
      location_point: buildPoint(knex, 29.9521, 31.2448),
      delivery_radius_km: 9,
      minimum_order_amount: 170,
      is_active: true,
    },
    {
      id: ids.kitchens.feteer,
      chef_profile_id: ids.chefProfiles.yasmine,
      name: 'Feteer & Fire',
      slug: 'feteer-and-fire',
      description: 'Savory and sweet feteer baked for next-day gatherings.',
      location_point: buildPoint(knex, 29.9574, 31.2365),
      delivery_radius_km: 9,
      minimum_order_amount: 150,
      is_active: true,
    },
  ]);

  await knex(TABLES.chefCapacityDays).insert([
    { kitchen_id: ids.kitchens.bayt, capacity_date: createDateOffset(1).toISOString().slice(0, 10), max_orders: 16, reserved_orders: 3, is_closed: false },
    { kitchen_id: ids.kitchens.nana, capacity_date: createDateOffset(1).toISOString().slice(0, 10), max_orders: 14, reserved_orders: 2, is_closed: false },
    { kitchen_id: ids.kitchens.morning, capacity_date: createDateOffset(1).toISOString().slice(0, 10), max_orders: 12, reserved_orders: 1, is_closed: false },
  ]);

  await knex(TABLES.menuItems).insert([
    { id: ids.items.baytMixedGrill, kitchen_id: ids.kitchens.bayt, menu_category_id: categoryIdBySlug.trays, name: 'Mixed grill tray', description: 'Tray for two with kofta, chicken, rice, and grilled vegetables.', price_amount: 220, currency: 'EGP', prep_minutes: 60, is_available: true, available_quantity: 8 },
    { id: ids.items.baytMahshi, kitchen_id: ids.kitchens.bayt, menu_category_id: categoryIdBySlug.trays, name: 'Mahshi box', description: 'A compact comfort box with stuffed vegetables and spiced rice.', price_amount: 170, currency: 'EGP', prep_minutes: 45, is_available: true, available_quantity: 12 },
    { id: ids.items.baytChickenRice, kitchen_id: ids.kitchens.bayt, menu_category_id: categoryIdBySlug.chicken, name: 'Chicken rice tray', description: 'Golden chicken pieces over aromatic rice with toasted nuts.', price_amount: 190, currency: 'EGP', prep_minutes: 50, is_available: true, available_quantity: 10 },
    { id: ids.items.baytKonafa, kitchen_id: ids.kitchens.bayt, menu_category_id: categoryIdBySlug.dessert, name: 'Konafa cups', description: 'Crisp konafa nests with cream filling and pistachio.', price_amount: 95, currency: 'EGP', prep_minutes: 25, is_available: true, available_quantity: 14 },
    { id: ids.items.nanaMixedGrill, kitchen_id: ids.kitchens.nana, menu_category_id: categoryIdBySlug.trays, name: 'Mixed grill tray', description: 'Tray for two with kofta, chicken, rice, and grilled vegetables.', price_amount: 220, currency: 'EGP', prep_minutes: 60, is_available: true, available_quantity: 6 },
    { id: ids.items.nanaMahshi, kitchen_id: ids.kitchens.nana, menu_category_id: categoryIdBySlug.trays, name: 'Mahshi box', description: 'A compact comfort box with stuffed vegetables and spiced rice.', price_amount: 170, currency: 'EGP', prep_minutes: 45, is_available: true, available_quantity: 8 },
    { id: ids.items.nanaChicken, kitchen_id: ids.kitchens.nana, menu_category_id: categoryIdBySlug.chicken, name: 'Creamy chicken bake', description: 'Creamy baked chicken with herb rice and roasted onions.', price_amount: 180, currency: 'EGP', prep_minutes: 55, is_available: true, available_quantity: 9 },
    { id: ids.items.nanaBreadPudding, kitchen_id: ids.kitchens.nana, menu_category_id: categoryIdBySlug.dessert, name: 'Bread pudding', description: 'Warm cinnamon bread pudding with caramel sauce.', price_amount: 85, currency: 'EGP', prep_minutes: 20, is_available: true, available_quantity: 10 },
    { id: ids.items.morningBreakfast, kitchen_id: ids.kitchens.morning, menu_category_id: categoryIdBySlug.breakfast, name: 'Breakfast tray', description: 'Eggs, cheese, olives, and warm baladi bread for two.', price_amount: 105, currency: 'EGP', prep_minutes: 25, is_available: true, available_quantity: 10 },
    { id: ids.items.morningRoastChicken, kitchen_id: ids.kitchens.morning, menu_category_id: categoryIdBySlug.chicken, name: 'Roast chicken lunch', description: 'Slow roast chicken with buttery rice and seasonal salad.', price_amount: 155, currency: 'EGP', prep_minutes: 45, is_available: true, available_quantity: 10 },
    { id: ids.items.morningDateCake, kitchen_id: ids.kitchens.morning, menu_category_id: categoryIdBySlug.dessert, name: 'Date cake slice box', description: 'Soft date cake with tahini drizzle and sesame.', price_amount: 72, currency: 'EGP', prep_minutes: 18, is_available: true, available_quantity: 18 },
    { id: ids.items.wardaSampler, kitchen_id: ids.kitchens.warda, menu_category_id: categoryIdBySlug.dessert, name: 'Dessert sampler', description: 'Basbousa, kunafa, and pistachio bites in one box.', price_amount: 145, currency: 'EGP', prep_minutes: 20, is_available: true, available_quantity: 16 },
    { id: ids.items.wardaBasbousa, kitchen_id: ids.kitchens.warda, menu_category_id: categoryIdBySlug.dessert, name: 'Basbousa slab', description: 'Buttery basbousa baked with coconut and syrup.', price_amount: 120, currency: 'EGP', prep_minutes: 22, is_available: true, available_quantity: 12 },
    { id: ids.items.samakFishTray, kitchen_id: ids.kitchens.samak, menu_category_id: categoryIdBySlug.grills, name: 'Charred fish tray', description: 'Oven-charred fish fillets with lemon rice and tahini.', price_amount: 230, currency: 'EGP', prep_minutes: 55, is_available: true, available_quantity: 7 },
    { id: ids.items.samakShrimpRice, kitchen_id: ids.kitchens.samak, menu_category_id: categoryIdBySlug.trays, name: 'Shrimp rice pot', description: 'Spiced rice pot with shrimp and roasted peppers.', price_amount: 210, currency: 'EGP', prep_minutes: 50, is_available: true, available_quantity: 9 },
    { id: ids.items.feteerSmokedTurkey, kitchen_id: ids.kitchens.feteer, menu_category_id: categoryIdBySlug.breakfast, name: 'Smoked turkey feteer', description: 'Layered savory feteer with smoked turkey and cheese.', price_amount: 165, currency: 'EGP', prep_minutes: 35, is_available: true, available_quantity: 10 },
    { id: ids.items.feteerCheeseHoney, kitchen_id: ids.kitchens.feteer, menu_category_id: categoryIdBySlug.dessert, name: 'Cheese and honey feteer', description: 'Sweet flaky feteer with local honey and soft cheese.', price_amount: 150, currency: 'EGP', prep_minutes: 35, is_available: true, available_quantity: 10 },
  ]);

  await knex(TABLES.menuItemIngredients).insert([
    { menu_item_id: ids.items.baytMixedGrill, name: 'Kofta', sort_order: 1, is_optional: false },
    { menu_item_id: ids.items.baytMixedGrill, name: 'Chicken', sort_order: 2, is_optional: false },
    { menu_item_id: ids.items.baytMixedGrill, name: 'Rice', sort_order: 3, is_optional: false },
    { menu_item_id: ids.items.baytMahshi, name: 'Stuffed vine leaves', sort_order: 1, is_optional: false },
    { menu_item_id: ids.items.baytMahshi, name: 'Stuffed peppers', sort_order: 2, is_optional: false },
    { menu_item_id: ids.items.nanaMixedGrill, name: 'Kofta', sort_order: 1, is_optional: false },
    { menu_item_id: ids.items.nanaMahshi, name: 'Stuffed vegetables', sort_order: 1, is_optional: false },
    { menu_item_id: ids.items.wardaSampler, name: 'Basbousa', sort_order: 1, is_optional: false },
    { menu_item_id: ids.items.wardaSampler, name: 'Kunafa', sort_order: 2, is_optional: false },
    { menu_item_id: ids.items.samakFishTray, name: 'Sea bass', sort_order: 1, is_optional: false },
  ]);

  await knex(TABLES.favorites).insert([
    { id: ids.favorites.bayt, consumer_user_id: ids.consumerUser, kitchen_id: ids.kitchens.bayt },
    { id: ids.favorites.nana, consumer_user_id: ids.consumerUser, kitchen_id: ids.kitchens.nana },
  ]);

  await knex(TABLES.cartSnapshots).insert({
    id: ids.cart,
    consumer_user_id: ids.consumerUser,
    kitchen_id: ids.kitchens.bayt,
    cart_version: 3,
    items: JSON.stringify([
      {
        menuItemId: ids.items.baytMixedGrill,
        itemName: 'Mixed grill tray',
        unitPriceAmount: 220,
        quantity: 1,
      },
      {
        menuItemId: ids.items.baytMahshi,
        itemName: 'Mahshi box',
        unitPriceAmount: 170,
        quantity: 1,
      },
    ]),
    subtotal_amount: 390,
  });

  await knex(TABLES.orders).insert([
    {
      id: ids.orders.currentPreparing,
      consumer_user_id: ids.consumerUser,
      kitchen_id: ids.kitchens.bayt,
      consumer_address_id: ids.addressHome,
      status: 'preparing',
      cod_settlement_status: 'pending_collection',
      subtotal_amount: 225,
      delivery_fee_amount: 25,
      platform_fee_amount: 15,
      final_total_amount: 265,
      currency: 'EGP',
      delivery_date: createDateOffset(1).toISOString().slice(0, 10),
      quote_hash: 'seed-order-preparing',
      placed_at: createDateOffset(0, 19, 40),
    },
    {
      id: ids.orders.currentOnTheWay,
      consumer_user_id: ids.consumerUser,
      kitchen_id: ids.kitchens.nana,
      consumer_address_id: ids.addressHome,
      status: 'out_for_delivery',
      cod_settlement_status: 'pending_collection',
      subtotal_amount: 140,
      delivery_fee_amount: 25,
      platform_fee_amount: 15,
      final_total_amount: 180,
      currency: 'EGP',
      delivery_date: createDateOffset(0).toISOString().slice(0, 10),
      quote_hash: 'seed-order-on-the-way',
      placed_at: createDateOffset(0, 18, 55),
    },
    {
      id: ids.orders.currentDelivered,
      consumer_user_id: ids.consumerUser,
      kitchen_id: ids.kitchens.morning,
      consumer_address_id: ids.addressHome,
      status: 'delivered',
      cod_settlement_status: 'collected',
      subtotal_amount: 105,
      delivery_fee_amount: 25,
      platform_fee_amount: 15,
      final_total_amount: 145,
      currency: 'EGP',
      delivery_date: createDateOffset(-3).toISOString().slice(0, 10),
      quote_hash: 'seed-order-delivered',
      placed_at: createDateOffset(-3, 10, 25),
      delivered_at: createDateOffset(-3, 12, 10),
    },
    {
      id: ids.orders.reviewBayt,
      consumer_user_id: ids.guestUser,
      kitchen_id: ids.kitchens.bayt,
      consumer_address_id: ids.guestAddress,
      status: 'delivered',
      cod_settlement_status: 'collected',
      subtotal_amount: 220,
      delivery_fee_amount: 25,
      platform_fee_amount: 15,
      final_total_amount: 260,
      currency: 'EGP',
      delivery_date: createDateOffset(-6).toISOString().slice(0, 10),
      quote_hash: 'seed-review-bayt',
      placed_at: createDateOffset(-6, 18, 0),
      delivered_at: createDateOffset(-6, 20, 0),
    },
    {
      id: ids.orders.reviewNana,
      consumer_user_id: ids.guestUser,
      kitchen_id: ids.kitchens.nana,
      consumer_address_id: ids.guestAddress,
      status: 'delivered',
      cod_settlement_status: 'collected',
      subtotal_amount: 170,
      delivery_fee_amount: 25,
      platform_fee_amount: 15,
      final_total_amount: 210,
      currency: 'EGP',
      delivery_date: createDateOffset(-8).toISOString().slice(0, 10),
      quote_hash: 'seed-review-nana',
      placed_at: createDateOffset(-8, 17, 30),
      delivered_at: createDateOffset(-8, 19, 15),
    },
    {
      id: ids.orders.reviewMorning,
      consumer_user_id: ids.guestUser,
      kitchen_id: ids.kitchens.morning,
      consumer_address_id: ids.guestAddress,
      status: 'delivered',
      cod_settlement_status: 'collected',
      subtotal_amount: 155,
      delivery_fee_amount: 25,
      platform_fee_amount: 15,
      final_total_amount: 195,
      currency: 'EGP',
      delivery_date: createDateOffset(-10).toISOString().slice(0, 10),
      quote_hash: 'seed-review-morning',
      placed_at: createDateOffset(-10, 13, 20),
      delivered_at: createDateOffset(-10, 15, 30),
    },
    {
      id: ids.orders.reviewWarda,
      consumer_user_id: ids.guestUser,
      kitchen_id: ids.kitchens.warda,
      consumer_address_id: ids.guestAddress,
      status: 'delivered',
      cod_settlement_status: 'collected',
      subtotal_amount: 145,
      delivery_fee_amount: 15,
      platform_fee_amount: 15,
      final_total_amount: 175,
      currency: 'EGP',
      delivery_date: createDateOffset(-12).toISOString().slice(0, 10),
      quote_hash: 'seed-review-warda',
      placed_at: createDateOffset(-12, 15, 10),
      delivered_at: createDateOffset(-12, 16, 40),
    },
  ]);

  await knex(TABLES.orderItems).insert([
    { order_id: ids.orders.currentPreparing, menu_item_id: ids.items.baytChickenRice, item_name: 'Chicken rice tray', unit_price_amount: 225, quantity: 1, line_total_amount: 225 },
    { order_id: ids.orders.currentOnTheWay, menu_item_id: ids.items.nanaChicken, item_name: 'Creamy chicken bake', unit_price_amount: 140, quantity: 1, line_total_amount: 140 },
    { order_id: ids.orders.currentDelivered, menu_item_id: ids.items.morningBreakfast, item_name: 'Breakfast tray', unit_price_amount: 105, quantity: 1, line_total_amount: 105 },
    { order_id: ids.orders.reviewBayt, menu_item_id: ids.items.baytMixedGrill, item_name: 'Mixed grill tray', unit_price_amount: 220, quantity: 1, line_total_amount: 220 },
    { order_id: ids.orders.reviewNana, menu_item_id: ids.items.nanaMahshi, item_name: 'Mahshi box', unit_price_amount: 170, quantity: 1, line_total_amount: 170 },
    { order_id: ids.orders.reviewMorning, menu_item_id: ids.items.morningRoastChicken, item_name: 'Roast chicken lunch', unit_price_amount: 155, quantity: 1, line_total_amount: 155 },
    { order_id: ids.orders.reviewWarda, menu_item_id: ids.items.wardaSampler, item_name: 'Dessert sampler', unit_price_amount: 145, quantity: 1, line_total_amount: 145 },
  ]);

  await knex(TABLES.orderStatusEvents).insert([
    { order_id: ids.orders.currentPreparing, status: 'pending', actor_user_id: ids.consumerUser, actor_role: 'consumer', note: 'Order placed', occurred_at: createDateOffset(0, 19, 40) },
    { order_id: ids.orders.currentPreparing, status: 'confirmed', actor_user_id: ids.chefUsers.amina, actor_role: 'chef', note: 'Chef Amina accepted the order', occurred_at: createDateOffset(0, 19, 55) },
    { order_id: ids.orders.currentPreparing, status: 'preparing', actor_user_id: ids.chefUsers.amina, actor_role: 'chef', note: 'Cooking started at 7:58 PM', occurred_at: createDateOffset(0, 19, 58) },
    { order_id: ids.orders.currentOnTheWay, status: 'pending', actor_user_id: ids.consumerUser, actor_role: 'consumer', note: 'Order placed', occurred_at: createDateOffset(0, 18, 55) },
    { order_id: ids.orders.currentOnTheWay, status: 'confirmed', actor_user_id: ids.chefUsers.nadia, actor_role: 'chef', note: 'Chef Nadia accepted the order', occurred_at: createDateOffset(0, 19, 2) },
    { order_id: ids.orders.currentOnTheWay, status: 'preparing', actor_user_id: ids.chefUsers.nadia, actor_role: 'chef', note: 'Packed and sealed', occurred_at: createDateOffset(0, 19, 11) },
    { order_id: ids.orders.currentOnTheWay, status: 'out_for_delivery', actor_user_id: ids.chefUsers.nadia, actor_role: 'chef', note: 'Left the kitchen at 7:14 PM', occurred_at: createDateOffset(0, 19, 14) },
    { order_id: ids.orders.currentDelivered, status: 'pending', actor_user_id: ids.consumerUser, actor_role: 'consumer', note: 'Order placed', occurred_at: createDateOffset(-3, 10, 25) },
    { order_id: ids.orders.currentDelivered, status: 'confirmed', actor_user_id: ids.chefUsers.layla, actor_role: 'chef', note: 'Chef Layla accepted the order', occurred_at: createDateOffset(-3, 10, 40) },
    { order_id: ids.orders.currentDelivered, status: 'preparing', actor_user_id: ids.chefUsers.layla, actor_role: 'chef', note: 'Started cooking at 10:50 AM', occurred_at: createDateOffset(-3, 10, 50) },
    { order_id: ids.orders.currentDelivered, status: 'out_for_delivery', actor_user_id: ids.chefUsers.layla, actor_role: 'chef', note: 'Left the kitchen at 11:45 AM', occurred_at: createDateOffset(-3, 11, 45) },
    { order_id: ids.orders.currentDelivered, status: 'delivered', actor_user_id: ids.chefUsers.layla, actor_role: 'chef', note: 'Arrived at 12:10 PM', occurred_at: createDateOffset(-3, 12, 10) },
  ]);

  await knex(TABLES.reviews).insert([
    { order_id: ids.orders.reviewBayt, consumer_user_id: ids.guestUser, kitchen_id: ids.kitchens.bayt, chef_rating: 5, comment: 'The tray felt homemade in the best way.' },
    { order_id: ids.orders.reviewNana, consumer_user_id: ids.guestUser, kitchen_id: ids.kitchens.nana, chef_rating: 4, comment: 'Great comfort food and very warm packaging.' },
    { order_id: ids.orders.reviewMorning, consumer_user_id: ids.guestUser, kitchen_id: ids.kitchens.morning, chef_rating: 5, comment: 'Fresh and bright breakfast box.' },
    { order_id: ids.orders.reviewWarda, consumer_user_id: ids.guestUser, kitchen_id: ids.kitchens.warda, chef_rating: 5, comment: 'Perfect dessert balance.' },
  ]);
};
