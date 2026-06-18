const BaseModel = require('./BaseModel');

class MenuItemIngredient extends BaseModel {
  static get tableName() {
    return 'menu_item_ingredients';
  }

  static get jsonSchema() {
    return {
  "type": "object",
  "required": [
    "menu_item_id",
    "name"
  ],
  "properties": {
    "id": {
      "type": "string"
    },
    "menu_item_id": {
      "type": "string"
    },
    "name": {
      "type": "string"
    },
    "is_optional": {
      "type": "boolean"
    },
    "sort_order": {
      "type": "number"
    }
  }
};
  }
}

module.exports = MenuItemIngredient;
