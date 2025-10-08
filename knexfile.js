// Knex.js configuration for database migrations
require('dotenv').config();

const path = require('path');

// Base configuration shared across all environments
const baseConfig = {
  client: 'postgresql',
  migrations: {
    directory: path.join(__dirname, 'migrations'),
    tableName: 'knex_migrations',
    extension: 'js',
    loadExtensions: ['.js'],
  },
  seeds: {
    directory: path.join(__dirname, 'seeds'),
    extension: 'js',
    loadExtensions: ['.js'],
  },
  pool: {
    min: 2,
    max: 10,
    acquireTimeoutMillis: 30000,
    idleTimeoutMillis: 30000,
  },
};

module.exports = {
  development: {
    ...baseConfig,
    connection: {
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432', 10),
      database: process.env.DB_NAME || 'recording_app_db',
      user: process.env.DB_MIGRATION_USER || 'migration_user',
      password: process.env.DB_MIGRATION_PASSWORD,
      charset: 'utf8',
    },
    debug: true,
    asyncStackTraces: true,
  },

  staging: {
    ...baseConfig,
    connection: {
      host: process.env.DB_HOST,
      port: parseInt(process.env.DB_PORT || '5432', 10),
      database: process.env.DB_NAME,
      user: process.env.DB_MIGRATION_USER,
      password: process.env.DB_MIGRATION_PASSWORD,
      charset: 'utf8',
      ssl: {
        rejectUnauthorized: true,
      },
    },
    pool: {
      min: 2,
      max: 10,
      acquireTimeoutMillis: 60000,
      idleTimeoutMillis: 30000,
    },
    debug: false,
  },

  production: {
    ...baseConfig,
    connection: {
      host: process.env.DB_HOST,
      port: parseInt(process.env.DB_PORT || '5432', 10),
      database: process.env.DB_NAME,
      user: process.env.DB_MIGRATION_USER,
      password: process.env.DB_MIGRATION_PASSWORD,
      charset: 'utf8',
      ssl: {
        rejectUnauthorized: true,
      },
    },
    pool: {
      min: 2,
      max: 10,
      acquireTimeoutMillis: 60000,
      idleTimeoutMillis: 30000,
    },
    debug: false,
    asyncStackTraces: false,
  },
};
