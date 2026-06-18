const { buildDishImageUrl } = require('../consumer-profiles/presenter');

function mapIngredient(record) {
  return {
    name: record.name,
    isOptional: Boolean(record.is_optional),
    sortOrder: Number(record.sort_order),
  };
}

function mapMenuItem(record, ingredients) {
  return {
    id: record.id,
    kitchenId: record.kitchen_id,
    menuCategoryId: record.menu_category_id,
    name: record.name,
    description: record.description || null,
    priceAmount: Number(record.price_amount),
    currency: record.currency,
    prepMinutes: Number(record.prep_minutes),
    isAvailable: Boolean(record.is_available),
    availableQuantity: record.available_quantity === null ? null : Number(record.available_quantity),
    categoryName: record.category_name || undefined,
    categorySlug: record.category_slug || undefined,
    imageUrl: record.image_url || buildDishImageUrl(record.id),
    ingredients: ingredients.map(mapIngredient),
  };
}

function mapPublicMenuItem(record, ingredients) {
  return {
    ...mapMenuItem(record, ingredients),
    categoryLabel: record.category_name,
    categorySlug: record.category_slug,
    imageUrl: record.image_url || buildDishImageUrl(record.id),
  };
}

function groupMenuSections(items) {
  const sections = [];
  const bySlug = new Map();

  for (const item of items) {
    if (!bySlug.has(item.categorySlug)) {
      const section = {
        categoryLabel: item.categoryLabel,
        categorySlug: item.categorySlug,
        items: [],
      };
      bySlug.set(item.categorySlug, section);
      sections.push(section);
    }

    bySlug.get(item.categorySlug).items.push(item);
  }

  return sections.map((section) => ({
    ...section,
    itemCount: section.items.length,
  }));
}

module.exports = {
  groupMenuSections,
  mapMenuItem,
  mapPublicMenuItem,
};
