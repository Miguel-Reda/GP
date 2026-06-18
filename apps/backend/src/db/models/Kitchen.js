const BaseModel = require('./BaseModel');

class Kitchen extends BaseModel {
  static get tableName() {
    return 'kitchens';
  }

  static get jsonSchema() {
    return {
  "type": "object",
  "required": [
    "chef_profile_id",
    "name",
    "slug",
    "location_point",
    "delivery_radius_km"
  ],
  "properties": {
    "id": {
      "type": "string"
    },
    "chef_profile_id": {
      "type": "string"
    },
    "name": {
      "type": "string"
    },
    "slug": {
      "type": "string"
    },
    "description": {
      "type": [
        "string",
        "null"
      ]
    },
    "location_point": {
      "type": "string"
    },
    "delivery_radius_km": {
      "type": "number"
    },
    "minimum_order_amount": {
      "type": "number"
    },
    "is_active": {
      "type": "boolean"
    }
  }
};
  }
}

module.exports = Kitchen;
