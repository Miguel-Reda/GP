const BaseModel = require('./BaseModel');

class ConsumerAddress extends BaseModel {
  static get tableName() {
    return 'consumer_addresses';
  }

  static get jsonSchema() {
    return {
  "type": "object",
  "required": [
    "consumer_profile_id",
    "label",
    "recipient_name",
    "address_line_1",
    "city",
    "governorate",
    "location_point"
  ],
  "properties": {
    "id": {
      "type": "string"
    },
    "consumer_profile_id": {
      "type": "string"
    },
    "label": {
      "type": "string"
    },
    "recipient_name": {
      "type": "string"
    },
    "address_line_1": {
      "type": "string"
    },
    "address_line_2": {
      "type": [
        "string",
        "null"
      ]
    },
    "city": {
      "type": "string"
    },
    "governorate": {
      "type": "string"
    },
    "postal_code": {
      "type": [
        "string",
        "null"
      ]
    },
    "delivery_notes": {
      "type": [
        "string",
        "null"
      ]
    },
    "location_point": {
      "type": "string"
    }
  }
};
  }
}

module.exports = ConsumerAddress;
