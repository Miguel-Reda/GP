const BaseModel = require('./BaseModel');

class Favorite extends BaseModel {
  static get tableName() {
    return 'favorites';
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
    }
  }
};
  }
}

module.exports = Favorite;
