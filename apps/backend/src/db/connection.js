const knex = require('knex');
const { env } = require('../config/env');

const db = knex({
  client: 'pg',
  connection: env.databaseUrl,
  pool: {
    min: 0,
    max: 10,
  },
  searchPath: ['public'],
});

module.exports = {
  db,
};
