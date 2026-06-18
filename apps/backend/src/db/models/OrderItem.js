const BaseModel = require('./BaseModel');

class OrderItem extends BaseModel {
  static get tableName() {
    return 'order_items';
  }

  static get jsonSchema() {
    return {
  "type": "object",
  "required": [
    "order_id",
    "item_name",
    "unit_price_amount",
    "quantity",
    "line_total_amount"
  ],
  "properties": {
    "id": {
      "type": "string"
    },
    "order_id": {
      "type": "string"
    },
    "menu_item_id": {
      "type": [
        "string",
        "null"
      ]
    },
    "item_name": {
      "type": "string"
    },
    "unit_price_amount": {
      "type": "number"
    },
    "quantity": {
      "type": "number"
    },
    "line_total_amount": {
      "type": "number"
    }
  }
};
  }
}

module.exports = OrderItem;
