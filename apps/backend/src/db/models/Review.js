const BaseModel = require('./BaseModel');

class Review extends BaseModel {
  static get tableName() {
    return 'reviews';
  }

  static get jsonSchema() {
    return {
  "type": "object",
  "required": [
    "order_id",
    "consumer_user_id",
    "kitchen_id",
    "chef_rating"
  ],
  "properties": {
    "id": {
      "type": "string"
    },
    "order_id": {
      "type": "string"
    },
    "consumer_user_id": {
      "type": "string"
    },
    "kitchen_id": {
      "type": "string"
    },
    "chef_rating": {
      "type": "number"
    },
    "comment": {
      "type": [
        "string",
        "null"
      ]
    },
    "reviewed_at": {
      "type": "string"
    }
  }
};
  }
}

module.exports = Review;
