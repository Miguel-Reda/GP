const { db: defaultDb } = require('../../db/connection');

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function normalizePreferences(record) {
  return {
    preferredCuisineTags: record.preferred_cuisine_tags || [],
    dietaryTags: record.dietary_tags || [],
  };
}

function createPreferencesService({ db = defaultDb } = {}) {
  async function getPreferences({ userId }) {
    const profile = await db('consumer_profiles').where({ user_id: userId }).first();

    if (!profile) {
      throw createHttpError(404, 'Consumer profile was not found');
    }

    return normalizePreferences(profile);
  }

  async function updatePreferences({ userId, payload }) {
    const [profile] = await db('consumer_profiles')
      .where({ user_id: userId })
      .update(
        {
          preferred_cuisine_tags: JSON.stringify(payload.preferredCuisineTags),
          dietary_tags: JSON.stringify(payload.dietaryTags),
          updated_at: db.fn.now(),
        },
        ['*']
      );

    if (!profile) {
      throw createHttpError(404, 'Consumer profile was not found');
    }

    return normalizePreferences(profile);
  }

  return {
    getPreferences,
    updatePreferences,
  };
}

module.exports = {
  createPreferencesService,
};
