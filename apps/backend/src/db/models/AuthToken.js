const BaseModel = require('./BaseModel');

class AuthToken extends BaseModel {
  static get tableName() {
    return 'auth_tokens';
  }

  static get jsonSchema() {
    return {
  "type": "object",
  "required": [
    "user_id",
    "token_hash",
    "token_type",
    "expires_at"
  ],
  "properties": {
    "id": {
      "type": "string"
    },
    "user_id": {
      "type": "string"
    },
    "token_hash": {
      "type": "string"
    },
    "token_type": {
      "type": "string"
    },
    "expires_at": {
      "type": "string"
    },
    "revoked_at": {
      "type": [
        "string",
        "null"
      ]
    },
    "revocation_reason": {
      "type": [
        "string",
        "null"
      ]
    },
    "consumed_at": {
      "type": [
        "string",
        "null"
      ]
    },
    "last_used_at": {
      "type": [
        "string",
        "null"
      ]
    }
  }
};
  }
}

module.exports = AuthToken;
