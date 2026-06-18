const BaseModel = require('./BaseModel');

class ChefCapacityDay extends BaseModel {
  static get tableName() {
    return 'chef_capacity_days';
  }

  static get jsonSchema() {
    return {
  "type": "object",
  "required": [
    "kitchen_id",
    "capacity_date",
    "max_orders"
  ],
  "properties": {
    "id": {
      "type": "string"
    },
    "kitchen_id": {
      "type": "string"
    },
    "capacity_date": {
      "type": "string"
    },
    "max_orders": {
      "type": "number"
    },
    "reserved_orders": {
      "type": "number"
    },
    "is_closed": {
      "type": "boolean"
    }
  }
};
  }
}

module.exports = ChefCapacityDay;
