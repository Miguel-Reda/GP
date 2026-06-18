const BaseModel = require('./BaseModel');

class OrderStatusEvent extends BaseModel {
  static get tableName() {
    return 'order_status_events';
  }

  static get jsonSchema() {
    return {
  "type": "object",
  "required": [
    "order_id",
    "status"
  ],
  "properties": {
    "id": {
      "type": "string"
    },
    "order_id": {
      "type": "string"
    },
    "status": {
      "type": "string"
    },
    "actor_user_id": {
      "type": [
        "string",
        "null"
      ]
    },
    "actor_role": {
      "type": [
        "string",
        "null"
      ]
    },
    "note": {
      "type": [
        "string",
        "null"
      ]
    },
    "occurred_at": {
      "type": "string"
    }
  }
};
  }
}

module.exports = OrderStatusEvent;
