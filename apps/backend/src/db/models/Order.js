const BaseModel = require('./BaseModel');

class Order extends BaseModel {
  static get tableName() {
    return 'orders';
  }

  static get jsonSchema() {
    return {
  "type": "object",
  "required": [
    "consumer_user_id",
    "kitchen_id",
    "consumer_address_id",
    "subtotal_amount",
    "delivery_fee_amount",
    "platform_fee_amount",
    "final_total_amount",
    "delivery_date"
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
    "consumer_address_id": {
      "type": "string"
    },
    "cart_snapshot_id": {
      "type": [
        "string",
        "null"
      ]
    },
    "status": {
      "type": "string"
    },
    "cod_settlement_status": {
      "type": "string"
    },
    "subtotal_amount": {
      "type": "number"
    },
    "delivery_fee_amount": {
      "type": "number"
    },
    "platform_fee_amount": {
      "type": "number"
    },
    "final_total_amount": {
      "type": "number"
    },
    "currency": {
      "type": "string"
    },
    "delivery_date": {
      "type": "string"
    },
    "quote_hash": {
      "type": [
        "string",
        "null"
      ]
    },
    "placed_at": {
      "type": "string"
    },
    "delivered_at": {
      "type": [
        "string",
        "null"
      ]
    },
    "cancelled_at": {
      "type": [
        "string",
        "null"
      ]
    },
    "cancellation_reason": {
      "type": [
        "string",
        "null"
      ]
    }
  }
};
  }
}

module.exports = Order;
