const BaseModel = require('./BaseModel');

class CartSnapshot extends BaseModel {
  static get tableName() {
    return 'cart_snapshots';
  }

  static get jsonSchema() {
    return {
  "type": "object",
  "required": [
    "consumer_user_id",
    "kitchen_id"
  ],
  "properties": {
    "id": {
      "type": "string"
    },
    "consumer_user_id": {
      "type": "string"
    },
    "kitchen_id": {
      "type": "string"
    },
    "cart_version": {
      "type": "number"
    },
    "items": {
      "type": [
        "object",
        "array",
        "null"
      ]
    },
    "subtotal_amount": {
      "type": "number"
    }
  }
};
  }
}

module.exports = CartSnapshot;
