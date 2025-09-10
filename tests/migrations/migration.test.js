const { expect } = require('chai');
const knex = require('knex');
const knexfile = require('../../knexfile');

describe('Database Migrations', function() {
  let db;
  
  // Use a test database configuration
  const testConfig = {
    ...knexfile.development,
    connection: {
      ...knexfile.development.connection,
      database: 'podio_test'
    }
  };

  before(async function() {
    this.timeout(10000);
    
    // Create test database connection
    db = knex(testConfig);
    
    // Ensure clean state
    await db.migrate.rollback(undefined, true);
  });

  after(async function() {
    if (db) {
      await db.destroy();
    }
  });

  describe('Migration Up', function() {
    it('should run migrations successfully', async function() {
      this.timeout(10000);
      
      const [batch, migrations] = await db.migrate.latest();
      
      expect(batch).to.be.a('number');
      expect(migrations).to.be.an('array');
      expect(migrations.length).to.be.greaterThan(0);
    });

    it('should create all required tables', async function() {
      const tables = ['users', 'algorithms', 'filters', 'social_accounts', 'preferences', 'feeds'];
      
      for (const tableName of tables) {
        const exists = await db.schema.hasTable(tableName);
        expect(exists).to.be.true;
      }
    });

    it('should create all required columns', async function() {
      // Test USERS table columns
      const userColumns = ['id', 'username', 'password_hash', 'created_at', 'updated_at'];
      for (const column of userColumns) {
        const exists = await db.schema.hasColumn('users', column);
        expect(exists).to.be.true;
      }

      // Test SOCIAL_ACCOUNTS table columns
      const socialAccountColumns = ['id', 'user_id', 'platform', 'access_token', 'refresh_token', 'token_expires_at', 'platform_data'];
      for (const column of socialAccountColumns) {
        const exists = await db.schema.hasColumn('social_accounts', column);
        expect(exists).to.be.true;
      }

      // Test FEEDS table columns
      const feedColumns = ['id', 'social_account_id', 'content', 'timestamp', 'platform_post_id', 'metadata'];
      for (const column of feedColumns) {
        const exists = await db.schema.hasColumn('feeds', column);
        expect(exists).to.be.true;
      }

      // Test PREFERENCES table columns
      const preferenceColumns = ['id', 'user_id', 'algorithm_id', 'filter_id', 'settings'];
      for (const column of preferenceColumns) {
        const exists = await db.schema.hasColumn('preferences', column);
        expect(exists).to.be.true;
      }

      // Test ALGORITHMS table columns
      const algorithmColumns = ['id', 'code', 'name', 'description'];
      for (const column of algorithmColumns) {
        const exists = await db.schema.hasColumn('algorithms', column);
        expect(exists).to.be.true;
      }

      // Test FILTERS table columns
      const filterColumns = ['id', 'keyword', 'action', 'name', 'description'];
      for (const column of filterColumns) {
        const exists = await db.schema.hasColumn('filters', column);
        expect(exists).to.be.true;
      }
    });

    it('should create all required indexes', async function() {
      // Get all indexes for each table
      const usersIndexes = await db.raw(`
        SELECT indexname FROM pg_indexes 
        WHERE tablename = 'users' AND schemaname = 'public'
      `);
      const indexNames = usersIndexes.rows.map(row => row.indexname);
      
      expect(indexNames).to.include('idx_users_username');
      expect(indexNames).to.include('users_username_unique');
      expect(indexNames).to.include('users_pkey');
    });

    it('should enforce foreign key constraints', async function() {
      // Insert test user
      const [userId] = await db('users').insert({
        username: 'testuser',
        password_hash: 'hashed_password'
      }).returning('id');

      // Insert social account
      const [socialAccountId] = await db('social_accounts').insert({
        user_id: userId,
        platform: 'twitter',
        access_token: 'test_token'
      }).returning('id');

      // Verify foreign key relationship
      const socialAccount = await db('social_accounts').where('id', socialAccountId).first();
      expect(socialAccount.user_id).to.equal(userId);

      // Test cascade delete
      await db('users').where('id', userId).del();
      const deletedSocialAccount = await db('social_accounts').where('id', socialAccountId).first();
      expect(deletedSocialAccount).to.be.undefined;
    });

    it('should enforce unique constraints', async function() {
      // Insert user with unique username
      await db('users').insert({
        username: 'uniqueuser',
        password_hash: 'hashed_password'
      });

      // Try to insert another user with same username
      try {
        await db('users').insert({
          username: 'uniqueuser',
          password_hash: 'another_password'
        });
        expect.fail('Should have thrown unique constraint error');
      } catch (error) {
        expect(error.message).to.include('duplicate key value');
      }
    });

    it('should enforce enum constraints', async function() {
      // Insert test user
      const [userId] = await db('users').insert({
        username: 'enumtestuser',
        password_hash: 'hashed_password'
      }).returning('id');

      // Test valid platform enum
      await db('social_accounts').insert({
        user_id: userId,
        platform: 'twitter',
        access_token: 'test_token'
      });

      // Test invalid platform enum
      try {
        await db('social_accounts').insert({
          user_id: userId,
          platform: 'invalid_platform',
          access_token: 'test_token'
        });
        expect.fail('Should have thrown enum constraint error');
      } catch (error) {
        expect(error.message).to.include('invalid input value for enum');
      }

      // Test valid filter action enum
      await db('filters').insert({
        keyword: 'test',
        action: 'include'
      });

      // Test invalid filter action enum
      try {
        await db('filters').insert({
          keyword: 'test2',
          action: 'invalid_action'
        });
        expect.fail('Should have thrown enum constraint error');
      } catch (error) {
        expect(error.message).to.include('invalid input value for enum');
      }
    });

    it('should handle JSON columns correctly', async function() {
      // Insert test user
      const [userId] = await db('users').insert({
        username: 'jsonuser',
        password_hash: 'hashed_password'
      }).returning('id');

      // Insert social account with JSON data
      const platformData = { profile_id: '12345', followers: 1000 };
      const [socialAccountId] = await db('social_accounts').insert({
        user_id: userId,
        platform: 'twitter',
        access_token: 'test_token',
        platform_data: JSON.stringify(platformData)
      }).returning('id');

      // Retrieve and verify JSON data
      const socialAccount = await db('social_accounts').where('id', socialAccountId).first();
      const retrievedData = JSON.parse(socialAccount.platform_data);
      expect(retrievedData).to.deep.equal(platformData);

      // Test preferences settings JSON
      const settings = { theme: 'dark', notifications: true };
      await db('preferences').insert({
        user_id: userId,
        settings: JSON.stringify(settings)
      });

      const preference = await db('preferences').where('user_id', userId).first();
      const retrievedSettings = JSON.parse(preference.settings);
      expect(retrievedSettings).to.deep.equal(settings);
    });

    it('should set default timestamps', async function() {
      const beforeInsert = new Date();
      
      const [userId] = await db('users').insert({
        username: 'timestampuser',
        password_hash: 'hashed_password'
      }).returning('id');

      const afterInsert = new Date();
      
      const user = await db('users').where('id', userId).first();
      const createdAt = new Date(user.created_at);
      const updatedAt = new Date(user.updated_at);
      
      expect(createdAt).to.be.at.least(beforeInsert);
      expect(createdAt).to.be.at.most(afterInsert);
      expect(updatedAt).to.be.at.least(beforeInsert);
      expect(updatedAt).to.be.at.most(afterInsert);
    });
  });

  describe('Migration Rollback', function() {
    it('should rollback migrations successfully', async function() {
      this.timeout(10000);
      
      // Ensure migrations are up
      await db.migrate.latest();
      
      // Rollback migrations
      const [batch, migrations] = await db.migrate.rollback();
      
      expect(batch).to.be.a('number');
      expect(migrations).to.be.an('array');
    });

    it('should remove all tables after rollback', async function() {
      this.timeout(10000);
      
      // Ensure migrations are up
      await db.migrate.latest();
      
      // Rollback all migrations
      await db.migrate.rollback(undefined, true);
      
      const tables = ['users', 'algorithms', 'filters', 'social_accounts', 'preferences', 'feeds'];
      
      for (const tableName of tables) {
        const exists = await db.schema.hasTable(tableName);
        expect(exists).to.be.false;
      }
    });

    it('should handle multiple rollback and migrate cycles', async function() {
      this.timeout(15000);
      
      // Test multiple cycles
      for (let i = 0; i < 3; i++) {
        await db.migrate.latest();
        const exists = await db.schema.hasTable('users');
        expect(exists).to.be.true;
        
        await db.migrate.rollback(undefined, true);
        const existsAfterRollback = await db.schema.hasTable('users');
        expect(existsAfterRollback).to.be.false;
      }
    });
  });

  describe('Data Integrity', function() {
    beforeEach(async function() {
      await db.migrate.latest();
    });

    afterEach(async function() {
      await db.migrate.rollback(undefined, true);
    });

    it('should maintain referential integrity with complex operations', async function() {
      // Create test data
      const [userId] = await db('users').insert({
        username: 'integrityuser',
        password_hash: 'hashed_password'
      }).returning('id');

      const [algorithmId] = await db('algorithms').insert({
        code: 'function() { return true; }',
        name: 'Test Algorithm'
      }).returning('id');

      const [filterId] = await db('filters').insert({
        keyword: 'test',
        action: 'include'
      }).returning('id');

      const [socialAccountId] = await db('social_accounts').insert({
        user_id: userId,
        platform: 'twitter',
        access_token: 'test_token'
      }).returning('id');

      await db('preferences').insert({
        user_id: userId,
        algorithm_id: algorithmId,
        filter_id: filterId,
        settings: JSON.stringify({ active: true })
      });

      await db('feeds').insert({
        social_account_id: socialAccountId,
        content: 'Test feed content',
        platform_post_id: 'post123'
      });

      // Verify all relationships exist
      const userCount = await db('users').count('* as count').first();
      const socialAccountCount = await db('social_accounts').count('* as count').first();
      const preferenceCount = await db('preferences').count('* as count').first();
      const feedCount = await db('feeds').count('* as count').first();

      expect(parseInt(userCount.count)).to.equal(1);
      expect(parseInt(socialAccountCount.count)).to.equal(1);
      expect(parseInt(preferenceCount.count)).to.equal(1);
      expect(parseInt(feedCount.count)).to.equal(1);

      // Test cascade delete
      await db('users').where('id', userId).del();

      // Verify cascaded deletes
      const socialAccountCountAfter = await db('social_accounts').count('* as count').first();
      const preferenceCountAfter = await db('preferences').count('* as count').first();
      const feedCountAfter = await db('feeds').count('* as count').first();

      expect(parseInt(socialAccountCountAfter.count)).to.equal(0);
      expect(parseInt(preferenceCountAfter.count)).to.equal(0);
      expect(parseInt(feedCountAfter.count)).to.equal(0);
    });
  });
});