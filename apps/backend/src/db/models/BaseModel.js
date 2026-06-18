const { Model } = require('objection');
const { db } = require('../connection');

Model.knex(db);

class BaseModel extends Model {
  
}

module.exports = BaseModel;
