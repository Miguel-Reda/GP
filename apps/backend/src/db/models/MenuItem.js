const BaseModel = require('./BaseModel');

class MenuItem extends BaseModel {
  static get tableName() {
    return 'menu_items';
  }

  static get jsonSchema() {
    return {
  "type": "object",
  "required": [
    "kitchen_id",
    "menu_category_id",
    "name",
    "price_amount"
  ],
  "properties": {
    "id": {
      "type": "string"
    },
    "kitchen_id": {
      "type": "string"
    },
    "menu_category_id": {
      "type": "string"
    },
    "name": {
      "type": "string"
    },
    "description": {
      "type": [
        "string",
        "null"
      ]
    },
    "price_amount": {
      "type": "number"
    },
    "currency": {
      "type": "string"
    },
    "prep_minutes": {
      "type": "number"
    },
    "is_available": {
      "type": "boolean"
    },
    "available_quantity": {
      "type": [
        "number",
        "null"
      ]
    }
  }
};
  }
}

module.exports = MenuItem;
