const knex = require('knex');
const knexfile = require('./knexfile');

const environment = process.env.NODE_ENV || 'development';
const config = knexfile[environment];

// Initialize Knex with connection pooling and proper settings
const db = knex({
  ...config,
  // Additional connection pool settings
  pool: {
    ...config.pool,
    // Connection validation query
    afterCreate: function (conn, done) {
      // Set transaction isolation level for all connections
      conn.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED', function (err) {
        if (err) {
          done(err, conn);
        } else {
          // Test the connection
          conn.query('SELECT 1', function (err) {
            done(err, conn);
          });
        }
      });
    }
  }
});

// Graceful shutdown
process.on('SIGTERM', () => {
  db.destroy();
});

process.on('SIGINT', () => {
  db.destroy();
});

module.exports = db;