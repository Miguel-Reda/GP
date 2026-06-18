const BaseModel = require('./BaseModel');

class DeliveryFeeTier extends BaseModel {
  static get tableName() {
    return 'delivery_fee_tiers';
  }

  static get jsonSchema() {
    return {
  "type": "object",
  "required": [
    "min_distance_km",
    "fee_amount"
  ],
  "properties": {
    "id": {
      "type": "string"
    },
    "min_distance_km": {
      "type": "number"
    },
    "max_distance_km": {
      "type": [
        "number",
        "null"
      ]
    },
    "fee_amount": {
      "type": "number"
    },
    "currency": {
      "type": "string"
    },
    "sort_order": {
      "type": "number"
    },
    "is_active": {
      "type": "boolean"
    }
  }
};
  }
}

module.exports = DeliveryFeeTier;
