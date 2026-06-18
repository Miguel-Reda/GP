const { db: defaultDb } = require('../../db/connection');
const { buildPointRaw } = require('../kitchens/repository');

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function findConsumerProfileId(db, userId) {
  const profile = await db('consumer_profiles').where({ user_id: userId }).first();
  return profile ? profile.id : null;
}

function buildAddressSelect(db) {
  return [
    'id',
    'consumer_profile_id',
    'label',
    'recipient_name',
    'address_line_1',
    'address_line_2',
    'city',
    'governorate',
    'postal_code',
    'delivery_notes',
    'created_at',
    'updated_at',
    db.raw('ST_Y(location_point::geometry) as latitude'),
    db.raw('ST_X(location_point::geometry) as longitude'),
  ];
}

function mapAddress(record) {
  return {
    id: record.id,
    consumerProfileId: record.consumer_profile_id,
    label: record.label,
    recipientName: record.recipient_name,
    addressLine1: record.address_line_1,
    ...(record.address_line_2 ? { addressLine2: record.address_line_2 } : {}),
    city: record.city,
    governorate: record.governorate,
    ...(record.postal_code ? { postalCode: record.postal_code } : {}),
    ...(record.delivery_notes ? { deliveryNotes: record.delivery_notes } : {}),
    coordinates: {
      latitude: Number(record.latitude),
      longitude: Number(record.longitude),
    },
    createdAt: new Date(record.created_at).toISOString(),
    updatedAt: new Date(record.updated_at).toISOString(),
  };
}

function createAddressesService({ db = defaultDb } = {}) {
  async function listAddresses({ userId }) {
    const consumerProfileId = await findConsumerProfileId(db, userId);

    if (!consumerProfileId) {
      throw createHttpError(404, 'Consumer profile was not found');
    }

    const addresses = await db('consumer_addresses')
      .select(buildAddressSelect(db))
      .where({ consumer_profile_id: consumerProfileId })
      .orderBy('created_at', 'asc');

    return {
      addresses: addresses.map(mapAddress),
    };
  }

  async function createAddress({ userId, payload }) {
    const consumerProfileId = await findConsumerProfileId(db, userId);

    if (!consumerProfileId) {
      throw createHttpError(404, 'Consumer profile was not found');
    }

    const [created] = await db('consumer_addresses')
      .insert({
        consumer_profile_id: consumerProfileId,
        label: payload.label,
        recipient_name: payload.recipientName,
        address_line_1: payload.addressLine1,
        address_line_2: payload.addressLine2 || null,
        city: payload.city,
        governorate: payload.governorate,
        postal_code: payload.postalCode || null,
        delivery_notes: payload.deliveryNotes || null,
        location_point: buildPointRaw(db, payload.coordinates),
      })
      .returning(['id']);

    const address = await db('consumer_addresses')
      .select(buildAddressSelect(db))
      .where({ id: created.id })
      .first();

    return mapAddress(address);
  }

  async function updateAddress({ userId, addressId, payload }) {
    const consumerProfileId = await findConsumerProfileId(db, userId);

    if (!consumerProfileId) {
      throw createHttpError(404, 'Consumer profile was not found');
    }

    const updates = {
      updated_at: db.fn.now(),
    };

    if (payload.label !== undefined) updates.label = payload.label;
    if (payload.recipientName !== undefined) updates.recipient_name = payload.recipientName;
    if (payload.addressLine1 !== undefined) updates.address_line_1 = payload.addressLine1;
    if (payload.addressLine2 !== undefined) updates.address_line_2 = payload.addressLine2;
    if (payload.city !== undefined) updates.city = payload.city;
    if (payload.governorate !== undefined) updates.governorate = payload.governorate;
    if (payload.postalCode !== undefined) updates.postal_code = payload.postalCode;
    if (payload.deliveryNotes !== undefined) updates.delivery_notes = payload.deliveryNotes;
    if (payload.coordinates !== undefined) updates.location_point = buildPointRaw(db, payload.coordinates);

    const updated = await db('consumer_addresses')
      .where({
        id: addressId,
        consumer_profile_id: consumerProfileId,
      })
      .update(updates);

    if (!updated) {
      throw createHttpError(404, 'Address was not found');
    }

    const address = await db('consumer_addresses')
      .select(buildAddressSelect(db))
      .where({ id: addressId })
      .first();

    return mapAddress(address);
  }

  async function deleteAddress({ userId, addressId }) {
    const consumerProfileId = await findConsumerProfileId(db, userId);

    if (!consumerProfileId) {
      throw createHttpError(404, 'Consumer profile was not found');
    }

    const [{ count }] = await db('consumer_addresses')
      .where({ consumer_profile_id: consumerProfileId })
      .count({ count: '*' });

    if (Number(count) <= 1) {
      throw createHttpError(409, 'At least one address is required.');
    }

    const deleted = await db('consumer_addresses')
      .where({
        id: addressId,
        consumer_profile_id: consumerProfileId,
      })
      .del();

    if (!deleted) {
      throw createHttpError(404, 'Address was not found');
    }

    return {
      ok: true,
      addressId,
    };
  }

  return {
    listAddresses,
    createAddress,
    updateAddress,
    deleteAddress,
  };
}

module.exports = {
  createAddressesService,
};
