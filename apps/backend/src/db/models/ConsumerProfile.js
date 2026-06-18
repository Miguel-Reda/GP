const BaseModel = require('./BaseModel');

class ConsumerProfile extends BaseModel {
  static get tableName() {
    return 'consumer_profiles';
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
    "preferred_cuisine_tags": {
      "type": [
        "object",
        "array",
        "null"
      ]
    },
    "dietary_tags": {
      "type": [
        "object",
        "array",
        "null"
      ]
    }
  }
};
  }
}

module.exports = ConsumerProfile;
