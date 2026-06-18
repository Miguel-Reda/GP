const BaseModel = require('./BaseModel');

class MenuCategory extends BaseModel {
  static get tableName() {
    return 'menu_categories';
  }

  static get jsonSchema() {
    return {
  "type": "object",
  "required": [
    "name",
    "slug"
  ],
  "properties": {
    "id": {
      "type": "string"
    },
    "name": {
      "type": "string"
    },
    "slug": {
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

module.exports = MenuCategory;
