const BaseModel = require('./BaseModel');

class ChefProfile extends BaseModel {
  static get tableName() {
    return 'chef_profiles';
  }

  static get jsonSchema() {
    return {
  "type": "object",
  "required": [
    "user_id",
    "display_name"
  ],
  "properties": {
    "id": {
      "type": "string"
    },
    "user_id": {
      "type": "string"
    },
    "display_name": {
      "type": "string"
    },
    "bio": {
      "type": [
        "string",
        "null"
      ]
    },
    "specialty_tags": {
      "type": [
        "object",
        "array",
        "null"
      ]
    },
    "is_accepting_orders": {
      "type": "boolean"
    }
  }
};
  }
}

module.exports = ChefProfile;
