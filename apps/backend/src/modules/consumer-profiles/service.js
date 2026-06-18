const { createPreferencesService } = require('../preferences/service');
const { createKitchensService } = require('../kitchens/service');
const { createConsumerProfilesRepository } = require('./repository');
const {
  buildCategoryIcon,
  buildDishImageUrl,
  buildFallbackRating,
} = require('./presenter');

function createHttpError(statusCode, message, code) {
  const error = new Error(message);
  error.statusCode = statusCode;
  if (code) {
    error.code = code;
  }
  return error;
}

function mapProfile(record) {
  if (!record) {
    return null;
  }

  return {
    userId: record.user_id,
    displayName: record.display_name,
    email: record.email,
    ...(record.phone_number ? { phoneNumber: record.phone_number } : {}),
    emailVerifiedAt: record.email_verified_at ? new Date(record.email_verified_at).toISOString() : null,
  };
}

function createConsumerProfilesService({
  preferencesService = createPreferencesService(),
  kitchensService = createKitchensService(),
  repository = createConsumerProfilesRepository(),
} = {}) {
  const homeCategoryOrder = ['trays', 'chicken', 'dessert', 'grills'];

  async function getProfile({ userId }) {
    const profile = await repository.findProfileByUserId(userId);

    if (!profile) {
      throw createHttpError(404, 'Consumer profile was not found');
    }

    return mapProfile(profile);
  }

  async function resolveLocation({ userId, latitude, longitude }) {
    if (latitude !== undefined && longitude !== undefined) {
      return {
        latitude,
        longitude,
        label: 'Current location',
      };
    }

    const primaryAddress = await repository.findPrimaryAddressByUserId(userId);

    if (primaryAddress) {
      return {
        latitude: Number(primaryAddress.latitude),
        longitude: Number(primaryAddress.longitude),
        label: [primaryAddress.city, primaryAddress.governorate].filter(Boolean).join(', ') || primaryAddress.label,
      };
    }

    return {
      latitude: 29.9619,
      longitude: 31.2566,
      label: 'Maadi, Cairo',
    };
  }

  async function getHome({ userId, latitude, longitude, radiusKm = 10 }) {
    const location = await resolveLocation({ userId, latitude, longitude });
    const [preferences, nearby] = await Promise.all([
      preferencesService.getPreferences({ userId }),
      kitchensService.listNearby({ latitude: location.latitude, longitude: location.longitude, radiusKm }),
    ]);

    const kitchenIds = nearby.kitchens.map((kitchen) => kitchen.id);
    const [featuredMenuItems, categories, signals] = await Promise.all([
      repository.listFeaturedMenuItems(kitchenIds),
      repository.listHomeCategories(kitchenIds),
      repository.getRecommendationSignals(userId),
    ]);

    const preferencesTags = [
      ...(preferences.preferredCuisineTags || []),
      ...(preferences.dietaryTags || []),
    ].map((tag) => tag.toLowerCase());

    const now = new Date();

    const scoredDishes = featuredMenuItems.map((item, index) => {
      let score = 0;

      // 1. Favorite kitchen
      if (signals.favoriteKitchenIds.includes(item.kitchen_id)) {
        score += 20;
      }

      // 2. Previous order
      if (signals.orderedMenuItemIds.includes(item.id)) {
        score += 15;
      }

      // 3. Items rating
      const rating = signals.itemRatings[item.id];
      if (rating !== undefined) {
        score += rating * 2;
      } else {
        score += 8; // default equivalent to 4 stars
      }

      // 4. Profile tags match
      const searchableText = `${item.name} ${item.description || ''} ${item.category_name}`.toLowerCase();
      for (const tag of preferencesTags) {
        if (searchableText.includes(tag)) {
          score += 5;
        }
      }

      // 5. New dishes bonus
      const createdAt = new Date(item.created_at);
      const daysSinceCreation = (now - createdAt) / (1000 * 60 * 60 * 24);
      if (daysSinceCreation <= 14) {
        score += 5;
      }

      const matchingKitchen = nearby.kitchens.find((kitchen) => kitchen.id === item.kitchen_id);
      return {
        id: item.id,
        kitchenId: item.kitchen_id,
        name: item.name,
        kitchenName: item.kitchen_name,
        description: item.description || null,
        priceAmount: Number(item.price_amount),
        currency: item.currency,
        rating: matchingKitchen?.averageRating || buildFallbackRating(item.id),
        imageUrl: buildDishImageUrl(item.id, index),
        categoryLabel: item.category_name,
        _score: score,
      };
    });

    const featuredDishes = scoredDishes
      .sort((a, b) => b._score - a._score)
      .slice(0, 5)
      .map((item) => {
        const { _score, ...rest } = item;
        return rest;
      });

    return {
      consumerUserId: userId,
      preferences,
      currentLocationLabel: location.label,
      quickCategories: homeCategoryOrder
        .map((slug) => categories.find((category) => category.slug === slug))
        .filter(Boolean)
        .slice(0, 4)
        .map((category) => ({
          label: category.name,
          slug: category.slug,
          icon: buildCategoryIcon(category.slug, category.name),
        })),
      featuredDishes,
      selectedKitchen: nearby.kitchens[0] || null,
      nearbyKitchens: nearby.kitchens,
    };
  }

  async function updateProfile({ userId, payload }) {
    try {
      const profile = await repository.updateProfileByUserId({ userId, payload });

      if (!profile) {
        throw createHttpError(404, 'Consumer profile was not found');
      }

      return mapProfile(profile);
    } catch (error) {
      if (error?.code === '23505') {
        throw createHttpError(409, 'Email already in use', 'EMAIL_IN_USE');
      }

      throw error;
    }
  }

  return {
    getProfile,
    getHome,
    updateProfile,
  };
}

module.exports = {
  createConsumerProfilesService,
};
