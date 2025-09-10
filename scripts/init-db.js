#!/usr/bin/env node

const knex = require('knex');
const config = require('../knexfile');
const fs = require('fs');
const path = require('path');

const environment = process.env.NODE_ENV || 'development';
const dbConfig = config[environment];

async function initializeDatabase() {
  console.log(`Initializing database for ${environment} environment...`);
  
  try {
    const db = knex(dbConfig);
    
    console.log('Setting transaction isolation level...');
    await db.raw('SET SESSION CHARACTERISTICS AS TRANSACTION ISOLATION LEVEL READ COMMITTED');
    
    console.log('Running migrations...');
    await db.migrate.latest();
    
    console.log('Checking if database roles need to be created...');
    const rolesScript = fs.readFileSync(
      path.join(__dirname, '../db/sql/create_roles.sql'), 
      'utf8'
    );
    
    console.log('Creating database roles (this may fail if roles already exist - that\'s normal)...');
    try {
      await db.raw(rolesScript);
      console.log('Database roles created successfully.');
    } catch (error) {
      console.log('Some roles may already exist:', error.message);
    }
    
    console.log('Database initialization completed successfully!');
    
    await db.destroy();
    
  } catch (error) {
    console.error('Database initialization failed:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  initializeDatabase();
}

module.exports = initializeDatabase;