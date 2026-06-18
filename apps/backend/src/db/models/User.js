const BaseModel = require('./BaseModel');

class User extends BaseModel {
  static get tableName() {
    return 'users';
  }

  static get jsonSchema() {
    return {
  "type": "object",
  "required": [
    "email",
    "password_hash",
    "role"
  ],
  "properties": {
    "id": {
      "type": "string"
    },
    "email": {
      "type": "string"
    },
    "phone_number": {
      "type": [
        "string",
        "null"
      ]
    },
    "password_hash": {
      "type": "string"
    },
    "role": {
      "type": "string"
    },
    "email_verified_at": {
      "type": [
        "string",
        "null"
      ]
    },
    "is_active": {
      "type": "boolean"
    }
  }
};
  }
}

module.exports = User;
