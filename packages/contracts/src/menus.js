const { z } = require('zod');
const { moneySchema, uuidSchema } = require('./primitives');

const imageSourceSchema = z.string().trim().min(1);

const menuIngredientSchema = z.strictObject({
  name: z.string().trim().min(1).max(120),
  isOptional: z.boolean().default(false),
  sortOrder: z.number().int().nonnegative().default(0),
});

const menuItemSchema = z.strictObject({
  id: uuidSchema,
  kitchenId: uuidSchema,
  menuCategoryId: uuidSchema,
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().min(1).max(500).nullable().optional(),
  priceAmount: moneySchema,
  currency: z.string().length(3),
  prepMinutes: z.number().int().nonnegative(),
  isAvailable: z.boolean(),
  availableQuantity: z.number().int().positive().nullable().optional(),
  categoryName: z.string().trim().min(1).max(120).optional(),
  categorySlug: z.string().trim().min(1).max(120).optional(),
  imageUrl: imageSourceSchema.nullable().optional(),
  ingredients: z.array(menuIngredientSchema).default([]),
});

const menuItemCreateRequestSchema = z.strictObject({
  menuCategoryId: uuidSchema,
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().min(1).max(500).optional(),
  priceAmount: moneySchema,
  prepMinutes: z.number().int().nonnegative().default(0),
  availableQuantity: z.number().int().positive().optional(),
  imageUrl: imageSourceSchema.optional(),
  ingredients: z.array(menuIngredientSchema).default([]),
});

const menuItemUpdateRequestSchema = z
  .strictObject({
    menuCategoryId: uuidSchema.optional(),
    name: z.string().trim().min(1).max(120).optional(),
    description: z.string().trim().min(1).max(500).optional(),
    priceAmount: moneySchema.optional(),
    prepMinutes: z.number().int().nonnegative().optional(),
    availableQuantity: z.number().int().positive().nullable().optional(),
    imageUrl: imageSourceSchema.nullable().optional(),
    ingredients: z.array(menuIngredientSchema).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one menu item field is required.',
  });

const menuAvailabilityUpdateRequestSchema = z.strictObject({
  isAvailable: z.boolean(),
});

const chefMenuItemsResponseSchema = z.strictObject({
  kitchenId: uuidSchema,
  menuItems: z.array(menuItemSchema),
  categories: z
    .array(
      z.strictObject({
        id: uuidSchema,
        name: z.string().trim().min(1).max(120),
        slug: z.string().trim().min(1).max(120),
      })
    )
    .optional(),
});

module.exports = {
  menuIngredientSchema,
  menuItemSchema,
  menuItemCreateRequestSchema,
  menuItemUpdateRequestSchema,
  menuAvailabilityUpdateRequestSchema,
  chefMenuItemsResponseSchema,
};
