const path = require('path');
const { env } = require('./src/config/env');

const baseConfig = {
  client: 'pg',
  connection: env.databaseUrl,
  migrations: {
    directory: path.join(__dirname, 'src/db/migrations'),
    extension: 'js',
  },
  seeds: {
    directory: path.join(__dirname, 'src/db/seeds'),
  },
  pool: {
    min: 0,
    max: 10,
  },
};

module.exports = {
  development: baseConfig,
  test: baseConfig,
  production: baseConfig,
};
