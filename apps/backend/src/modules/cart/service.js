const { db: defaultDb } = require('../../db/connection');
const { buildDishImageUrl } = require('../consumer-profiles/presenter');

function createHttpError(statusCode, message, code, details) {
  const error = new Error(message);
  error.statusCode = statusCode;
  if (code) {
    error.code = code;
  }
  if (details) {
    error.details = details;
  }
  return error;
}

function mapCart(record) {
  if (!record) {
    return null;
  }

  const items = Array.isArray(record.items) ? record.items : [];

  return {
    id: record.id,
    consumerUserId: record.consumer_user_id,
    kitchenId: record.kitchen_id,
    cartVersion: Number(record.cart_version),
    items: items.map((item) => ({
      ...item,
      imageUrl: item.imageUrl || buildDishImageUrl(item.menuItemId || item.menu_item_id || item.itemName),
    })),
    subtotalAmount: Number(record.subtotal_amount),
    currency: 'EGP',
  };
}

function createCartService({ db = defaultDb } = {}) {
  async function getSnapshot(userId, trx = db) {
    return trx('cart_snapshots').where({ consumer_user_id: userId }).first();
  }

  async function getKitchenName(kitchenId, trx = db) {
    if (!kitchenId) {
      return null;
    }

    const record = await trx('kitchens').select('name').where({ id: kitchenId }).first();
    return record?.name || null;
  }

  async function priceItems(kitchenId, requestedItems, trx = db) {
    const ids = requestedItems.map((item) => item.menuItemId);
    const menuItems = await trx('menu_items')
      .select('id', 'name', 'price_amount', 'currency')
      .where({ kitchen_id: kitchenId })
      .whereIn('id', ids);

    if (menuItems.length !== ids.length) {
      throw createHttpError(400, 'One or more menu items are invalid for this kitchen');
    }

    const byId = new Map(menuItems.map((item) => [item.id, item]));
    const items = requestedItems.map((item) => {
      const menuItem = byId.get(item.menuItemId);
      return {
        menuItemId: item.menuItemId,
        itemName: menuItem.name,
        unitPriceAmount: Number(menuItem.price_amount),
        quantity: item.quantity,
        ...(item.note ? { note: item.note } : {}),
        imageUrl: buildDishImageUrl(menuItem.id),
      };
    });

    const subtotalAmount = items.reduce((sum, item) => sum + item.unitPriceAmount * item.quantity, 0);

    return {
      items,
      subtotalAmount,
      currency: 'EGP',
    };
  }

  async function getCart({ userId }) {
    const snapshot = await getSnapshot(userId);
    const cart = mapCart(snapshot);

    if (cart?.kitchenId) {
      cart.kitchenName = await getKitchenName(cart.kitchenId);
    }

    return {
      cart: cart || null,
    };
  }

  async function updateCart({ userId, payload }) {
    const snapshot = await getSnapshot(userId);
    const currentVersion = snapshot ? Number(snapshot.cart_version) : null;

    if (payload.operation === 'clear') {
      if (!snapshot) {
        return { cart: null };
      }

      if (payload.cartVersion !== currentVersion) {
        throw createHttpError(409, 'Cart version changed. Refresh cart.', 'CART_VERSION_CONFLICT');
      }

      await db('cart_snapshots').where({ consumer_user_id: userId }).del();
      return { cart: null };
    }

    if (
      snapshot &&
      snapshot.kitchen_id !== payload.kitchenId &&
      Array.isArray(snapshot.items) &&
      snapshot.items.length > 0
    ) {
      throw createHttpError(
        409,
        'Clear current cart before adding items from another kitchen.',
        'CART_KITCHEN_CONFLICT',
        {
          currentKitchenId: snapshot.kitchen_id,
        }
      );
    }

    if (snapshot && payload.cartVersion !== currentVersion) {
      throw createHttpError(409, 'Cart version changed. Refresh cart.', 'CART_VERSION_CONFLICT');
    }

    if (!snapshot && payload.cartVersion !== 1) {
      throw createHttpError(409, 'Cart version changed. Refresh cart.', 'CART_VERSION_CONFLICT');
    }

    const priced = await priceItems(payload.kitchenId, payload.items);
    const nextVersion = snapshot ? currentVersion + 1 : 1;

    if (snapshot) {
      await db('cart_snapshots')
        .where({ id: snapshot.id })
        .update({
          kitchen_id: payload.kitchenId,
          cart_version: nextVersion,
          items: JSON.stringify(priced.items),
          subtotal_amount: priced.subtotalAmount,
          updated_at: db.fn.now(),
        });
    } else {
      await db('cart_snapshots').insert({
        consumer_user_id: userId,
        kitchen_id: payload.kitchenId,
        cart_version: nextVersion,
        items: JSON.stringify(priced.items),
        subtotal_amount: priced.subtotalAmount,
      });
    }

    return getCart({ userId });
  }

  return {
    getCart,
    updateCart,
  };
}

module.exports = {
  createCartService,
};
