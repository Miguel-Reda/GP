const { db: defaultDb } = require('../../db/connection');

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function mapChefProfile(profile) {
  return {
    userId: profile.user_id,
    displayName: profile.display_name,
    email: profile.email,
    phoneNumber: profile.phone_number || null,
    bio: profile.bio || null,
    specialtyTags: profile.specialty_tags || [],
    isAcceptingOrders: Boolean(profile.is_accepting_orders),
  };
}

function createChefProfilesService({ db = defaultDb } = {}) {
  async function getProfile({ userId }) {
    const profile = await db('chef_profiles as cp')
      .join('users as u', 'u.id', 'cp.user_id')
      .select('cp.*', 'u.email', 'u.phone_number')
      .where('cp.user_id', userId)
      .first();

    if (!profile) {
      throw createHttpError(404, 'Chef profile was not found');
    }

    return mapChefProfile(profile);
  }

  async function updateProfile({ userId, payload }) {
    const updates = {
      updated_at: db.fn.now(),
    };

    if (payload.displayName !== undefined) {
      updates.display_name = payload.displayName;
    }

    if (payload.bio !== undefined) {
      updates.bio = payload.bio;
    }

    if (payload.specialtyTags !== undefined) {
      updates.specialty_tags = JSON.stringify(payload.specialtyTags);
    }

    if (payload.isAcceptingOrders !== undefined) {
      updates.is_accepting_orders = payload.isAcceptingOrders;
    }

    const profile = await db.transaction(async (trx) => {
      if (payload.phoneNumber !== undefined) {
        await trx('users')
          .where({ id: userId })
          .update({
            phone_number: payload.phoneNumber || null,
            updated_at: trx.fn.now(),
          });
      }

      const [updatedProfile] = await trx('chef_profiles').where({ user_id: userId }).update(updates, ['*']);

      if (!updatedProfile) {
        return null;
      }

      return trx('chef_profiles as cp')
        .join('users as u', 'u.id', 'cp.user_id')
        .select('cp.*', 'u.email', 'u.phone_number')
        .where('cp.user_id', userId)
        .first();
    });

    if (!profile) {
      throw createHttpError(404, 'Chef profile was not found');
    }

    return mapChefProfile(profile);
  }

  return {
    getProfile,
    updateProfile,
  };
}

module.exports = {
  createChefProfilesService,
};
