const BaseModel = require('./BaseModel');

class IdempotencyKey extends BaseModel {
  static get tableName() {
    return 'idempotency_keys';
  }

  static get jsonSchema() {
    return {
  "type": "object",
  "required": [
    "consumer_user_id",
    "endpoint_name",
    "request_key",
    "expires_at"
  ],
  "properties": {
    "id": {
      "type": "string"
    },
    "consumer_user_id": {
      "type": "string"
    },
    "endpoint_name": {
      "type": "string"
    },
    "request_key": {
      "type": "string"
    },
    "request_hash": {
      "type": [
        "string",
        "null"
      ]
    },
    "order_id": {
      "type": [
        "string",
        "null"
      ]
    },
    "expires_at": {
      "type": "string"
    },
    "used_at": {
      "type": [
        "string",
        "null"
      ]
    }
  }
};
  }
}

module.exports = IdempotencyKey;
