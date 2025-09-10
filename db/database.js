const knex = require('knex');
const config = require('../knexfile')[process.env.NODE_ENV || 'development'];

const db = knex(config);

db.raw('SET SESSION CHARACTERISTICS AS TRANSACTION ISOLATION LEVEL READ COMMITTED')
  .then(() => {
    console.log('Database transaction isolation level set to READ COMMITTED');
  })
  .catch((err) => {
    console.error('Error setting transaction isolation level:', err);
  });

module.exports = db;