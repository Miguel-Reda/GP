const { db: defaultDb } = require('../../db/connection');
const { createKitchensRepository } = require('../kitchens/repository');
const { groupMenuSections, mapMenuItem, mapPublicMenuItem } = require('./presenter');

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function createMenusService({
  db = defaultDb,
  kitchensRepository = createKitchensRepository({ db }),
} = {}) {
  async function listIngredients(menuItemIds, trx = db) {
    if (menuItemIds.length === 0) {
      return [];
    }

    return trx('menu_item_ingredients')
      .whereIn('menu_item_id', menuItemIds)
      .orderBy([{ column: 'menu_item_id', order: 'asc' }, { column: 'sort_order', order: 'asc' }]);
  }

  async function fetchMenuItemById(menuItemId, trx = db) {
    const item = await trx('menu_items').where({ id: menuItemId }).first();

    if (!item) {
      return null;
    }

    const ingredients = await listIngredients([menuItemId], trx);
    return mapMenuItem(item, ingredients);
  }

  async function requireChefKitchen(userId) {
    const kitchen = await kitchensRepository.findChefKitchenByUserId(userId);

    if (!kitchen) {
      throw createHttpError(404, 'Kitchen was not found');
    }

    return kitchen;
  }

  async function ensureChefOwnedMenuItem(userId, menuItemId, trx = db) {
    const kitchen = await requireChefKitchen(userId);
    const item = await trx('menu_items')
      .where({
        id: menuItemId,
        kitchen_id: kitchen.id,
      })
      .first();

    if (!item) {
      throw createHttpError(404, 'Menu item was not found');
    }

    return { kitchen, item };
  }

  async function getMenuItemById({ menuItemId }) {
    const item = await fetchMenuItemById(menuItemId);

    if (!item) {
      throw createHttpError(404, 'Menu item was not found');
    }

    return item;
  }

  async function listKitchenMenu({ kitchenId }) {
    const items = await db('menu_items as mi')
      .join('menu_categories as mc', 'mc.id', 'mi.menu_category_id')
      .select(
        'mi.*',
        'mc.name as category_name',
        'mc.slug as category_slug',
        'mc.sort_order as category_sort_order'
      )
      .where({
        'mi.kitchen_id': kitchenId,
        'mi.is_available': true,
      })
      .orderBy([
        { column: 'mc.sort_order', order: 'asc' },
        { column: 'mi.created_at', order: 'asc' },
      ]);

    if (!items.length) {
      return {
        kitchenId,
        sections: [],
      };
    }

    const ingredients = await listIngredients(items.map((item) => item.id));

    return {
      kitchenId,
      sections: groupMenuSections(
        items.map((item) =>
          mapPublicMenuItem(
            item,
            ingredients.filter((ingredient) => ingredient.menu_item_id === item.id)
          )
        )
      ),
    };
  }

  async function listChefMenuItems({ userId }) {
    const kitchen = await requireChefKitchen(userId);
    const [items, categories] = await Promise.all([
      db('menu_items as mi')
        .join('menu_categories as mc', 'mc.id', 'mi.menu_category_id')
        .select(
          'mi.*',
          'mc.name as category_name',
          'mc.slug as category_slug',
          'mc.sort_order as category_sort_order'
        )
        .where({ 'mi.kitchen_id': kitchen.id })
        .orderBy([
          { column: 'mc.sort_order', order: 'asc' },
          { column: 'mi.created_at', order: 'asc' },
        ]),
      db('menu_categories')
        .select('id', 'name', 'slug')
        .where({ is_active: true })
        .orderBy('sort_order', 'asc'),
    ]);
    const ingredients = await listIngredients(items.map((item) => item.id));

    return {
      kitchenId: kitchen.id,
      menuItems: items.map((item) =>
        mapMenuItem(
          item,
          ingredients.filter((ingredient) => ingredient.menu_item_id === item.id)
        )
      ),
      categories: categories.map((category) => ({
        id: category.id,
        name: category.name,
        slug: category.slug,
      })),
    };
  }

  async function createMenuItem({ userId, payload }) {
    const kitchen = await requireChefKitchen(userId);

    return db.transaction(async (trx) => {
      const [created] = await trx('menu_items')
        .insert({
          kitchen_id: kitchen.id,
          menu_category_id: payload.menuCategoryId,
          name: payload.name,
          description: payload.description || null,
          price_amount: payload.priceAmount,
          currency: 'EGP',
          prep_minutes: payload.prepMinutes,
          is_available: true,
          available_quantity: payload.availableQuantity ?? null,
          image_url: payload.imageUrl || null,
        })
        .returning(['id']);

      if (payload.ingredients.length > 0) {
        await trx('menu_item_ingredients').insert(
          payload.ingredients.map((ingredient) => ({
            menu_item_id: created.id,
            name: ingredient.name,
            is_optional: ingredient.isOptional,
            sort_order: ingredient.sortOrder,
          }))
        );
      }

      return fetchMenuItemById(created.id, trx);
    });
  }

  async function updateMenuItem({ userId, menuItemId, payload }) {
    await ensureChefOwnedMenuItem(userId, menuItemId);

    return db.transaction(async (trx) => {
      const updates = {
        updated_at: trx.fn.now(),
      };

      if (payload.menuCategoryId !== undefined) updates.menu_category_id = payload.menuCategoryId;
      if (payload.name !== undefined) updates.name = payload.name;
      if (payload.description !== undefined) updates.description = payload.description;
      if (payload.priceAmount !== undefined) updates.price_amount = payload.priceAmount;
      if (payload.prepMinutes !== undefined) updates.prep_minutes = payload.prepMinutes;
      if (payload.availableQuantity !== undefined) updates.available_quantity = payload.availableQuantity;
      if (payload.imageUrl !== undefined) updates.image_url = payload.imageUrl;

      await trx('menu_items').where({ id: menuItemId }).update(updates);

      if (payload.ingredients !== undefined) {
        await trx('menu_item_ingredients').where({ menu_item_id: menuItemId }).del();

        if (payload.ingredients.length > 0) {
          await trx('menu_item_ingredients').insert(
            payload.ingredients.map((ingredient) => ({
              menu_item_id: menuItemId,
              name: ingredient.name,
              is_optional: ingredient.isOptional,
              sort_order: ingredient.sortOrder,
            }))
          );
        }
      }

      return fetchMenuItemById(menuItemId, trx);
    });
  }

  async function updateMenuItemAvailability({ userId, menuItemId, isAvailable }) {
    await ensureChefOwnedMenuItem(userId, menuItemId);
    await db('menu_items').where({ id: menuItemId }).update({
      is_available: isAvailable,
      updated_at: db.fn.now(),
    });

    return fetchMenuItemById(menuItemId);
  }

  async function deleteMenuItem({ userId, menuItemId }) {
    await ensureChefOwnedMenuItem(userId, menuItemId);
    await db('menu_items').where({ id: menuItemId }).del();
  }

  return {
    getMenuItemById,
    listKitchenMenu,
    listChefMenuItems,
    createMenuItem,
    updateMenuItem,
    updateMenuItemAvailability,
    deleteMenuItem,
  };
}

module.exports = {
  createMenusService,
};
