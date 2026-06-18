const BaseModel = require('./BaseModel');

class PlatformSettings extends BaseModel {
  static get tableName() {
    return 'platform_settings';
  }

  static get jsonSchema() {
    return {
      type: 'object',
      properties: {
        id: { type: 'string' },
        platform_fee_amount: { type: 'number' },
        created_at: { type: 'string' },
        updated_at: { type: 'string' },
      },
    };
  }
}

module.exports = PlatformSettings;
