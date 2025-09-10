const { expect } = require('chai');
const knex = require('knex');
const knexfile = require('../../knexfile');

describe('Database Performance Tests', function() {
  let db;
  
  const testConfig = {
    ...knexfile.development,
    connection: {
      ...knexfile.development.connection,
      database: 'podio_test'
    }
  };

  before(async function() {
    this.timeout(30000);
    
    db = knex(testConfig);
    await db.migrate.rollback(undefined, true);
    await db.migrate.latest();
  });

  after(async function() {
    if (db) {
      await db.destroy();
    }
  });

  describe('Index Performance', function() {
    let userId, socialAccountId;

    before(async function() {
      this.timeout(30000);
      
      // Create test user
      [userId] = await db('users').insert({
        username: 'perfuser',
        password_hash: 'hashed_password'
      }).returning('id');

      // Create social account
      [socialAccountId] = await db('social_accounts').insert({
        user_id: userId,
        platform: 'twitter',
        access_token: 'test_token'
      }).returning('id');

      // Insert bulk feed data for performance testing
      const feedData = [];
      const batchSize = 1000;
      
      for (let i = 0; i < batchSize; i++) {
        feedData.push({
          social_account_id: socialAccountId,
          content: `Test content ${i}`,
          timestamp: new Date(Date.now() + i * 1000),
          platform_post_id: `post_${i}`
        });
      }

      await db('feeds').insert(feedData);
    });

    it('should perform fast username lookups', async function() {
      const startTime = Date.now();
      
      const user = await db('users').where('username', 'perfuser').first();
      
      const endTime = Date.now();
      const queryTime = endTime - startTime;
      
      expect(user).to.not.be.undefined;
      expect(queryTime).to.be.lessThan(100); // Should be very fast with index
    });

    it('should perform fast timestamp-based feed queries', async function() {
      const startTime = Date.now();
      
      const feeds = await db('feeds')
        .where('social_account_id', socialAccountId)
        .orderBy('timestamp', 'desc')
        .limit(10);
      
      const endTime = Date.now();
      const queryTime = endTime - startTime;
      
      expect(feeds).to.have.length(10);
      expect(queryTime).to.be.lessThan(50); // Should be fast with composite index
    });

    it('should perform fast account platform queries', async function() {
      const startTime = Date.now();
      
      const accounts = await db('social_accounts')
        .where('user_id', userId)
        .where('platform', 'twitter');
      
      const endTime = Date.now();
      const queryTime = endTime - startTime;
      
      expect(accounts).to.have.length(1);
      expect(queryTime).to.be.lessThan(50); // Should be fast with composite index
    });

    it('should perform efficient pagination queries', async function() {
      const pageSize = 50;
      const startTime = Date.now();
      
      const feeds = await db('feeds')
        .where('social_account_id', socialAccountId)
        .orderBy('timestamp', 'desc')
        .limit(pageSize)
        .offset(100);
      
      const endTime = Date.now();
      const queryTime = endTime - startTime;
      
      expect(feeds).to.have.length(pageSize);
      expect(queryTime).to.be.lessThan(100); // Pagination should be reasonably fast
    });
  });

  describe('Bulk Operations Performance', function() {
    it('should handle bulk inserts efficiently', async function() {
      this.timeout(10000);
      
      const [userId] = await db('users').insert({
        username: 'bulkuser',
        password_hash: 'hashed_password'
      }).returning('id');

      const [socialAccountId] = await db('social_accounts').insert({
        user_id: userId,
        platform: 'facebook',
        access_token: 'bulk_token'
      }).returning('id');

      const bulkData = [];
      const batchSize = 500;
      
      for (let i = 0; i < batchSize; i++) {
        bulkData.push({
          social_account_id: socialAccountId,
          content: `Bulk content ${i}`,
          platform_post_id: `bulk_post_${i}`
        });
      }

      const startTime = Date.now();
      await db('feeds').insert(bulkData);
      const endTime = Date.now();
      
      const insertTime = endTime - startTime;
      const timePerRecord = insertTime / batchSize;
      
      expect(timePerRecord).to.be.lessThan(10); // Should be less than 10ms per record
    });

    it('should handle bulk updates efficiently', async function() {
      this.timeout(10000);
      
      const startTime = Date.now();
      
      const updateCount = await db('feeds')
        .where('content', 'like', 'Bulk content%')
        .update({ 
          metadata: JSON.stringify({ updated: true, timestamp: new Date() })
        });
      
      const endTime = Date.now();
      const updateTime = endTime - startTime;
      
      expect(updateCount).to.be.greaterThan(0);
      expect(updateTime).to.be.lessThan(1000); // Bulk update should be under 1 second
    });
  });

  describe('Complex Query Performance', function() {
    before(async function() {
      this.timeout(30000);
      
      // Create additional test data for complex queries
      for (let u = 0; u < 10; u++) {
        const [userId] = await db('users').insert({
          username: `complexuser${u}`,
          password_hash: 'hashed_password'
        }).returning('id');

        const platforms = ['twitter', 'facebook', 'instagram'];
        for (const platform of platforms) {
          const [socialAccountId] = await db('social_accounts').insert({
            user_id: userId,
            platform: platform,
            access_token: `token_${platform}_${u}`
          }).returning('id');

          // Add some feeds for each account
          for (let f = 0; f < 20; f++) {
            await db('feeds').insert({
              social_account_id: socialAccountId,
              content: `User ${u} ${platform} content ${f}`,
              platform_post_id: `${platform}_${u}_${f}`
            });
          }
        }
      }
    });

    it('should perform complex joins efficiently', async function() {
      this.timeout(5000);
      
      const startTime = Date.now();
      
      const results = await db('feeds')
        .join('social_accounts', 'feeds.social_account_id', 'social_accounts.id')
        .join('users', 'social_accounts.user_id', 'users.id')
        .select(
          'users.username',
          'social_accounts.platform',
          'feeds.content',
          'feeds.timestamp'
        )
        .where('social_accounts.platform', 'twitter')
        .orderBy('feeds.timestamp', 'desc')
        .limit(50);
      
      const endTime = Date.now();
      const queryTime = endTime - startTime;
      
      expect(results).to.have.length(50);
      expect(queryTime).to.be.lessThan(200); // Complex join should be reasonably fast
    });

    it('should perform aggregation queries efficiently', async function() {
      const startTime = Date.now();
      
      const stats = await db('feeds')
        .join('social_accounts', 'feeds.social_account_id', 'social_accounts.id')
        .select('social_accounts.platform')
        .count('feeds.id as feed_count')
        .groupBy('social_accounts.platform');
      
      const endTime = Date.now();
      const queryTime = endTime - startTime;
      
      expect(stats).to.have.length.greaterThan(0);
      expect(queryTime).to.be.lessThan(500); // Aggregation should be reasonably fast
    });
  });

  describe('Connection Pool Performance', function() {
    it('should handle concurrent connections efficiently', async function() {
      this.timeout(10000);
      
      const concurrentQueries = 20;
      const promises = [];
      
      const startTime = Date.now();
      
      for (let i = 0; i < concurrentQueries; i++) {
        promises.push(
          db('users').select('*').limit(10)
        );
      }
      
      const results = await Promise.all(promises);
      
      const endTime = Date.now();
      const totalTime = endTime - startTime;
      const averageTime = totalTime / concurrentQueries;
      
      expect(results).to.have.length(concurrentQueries);
      expect(averageTime).to.be.lessThan(100); // Average query time should be reasonable
    });
  });

  describe('Memory and Resource Usage', function() {
    it('should not leak connections during stress test', async function() {
      this.timeout(10000);
      
      const initialPoolSize = db.client.pool.numUsed();
      
      // Perform many operations
      for (let i = 0; i < 100; i++) {
        await db('users').select('id').limit(1);
      }
      
      // Allow pool to settle
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const finalPoolSize = db.client.pool.numUsed();
      
      // Pool size should not have grown significantly
      expect(finalPoolSize - initialPoolSize).to.be.lessThan(5);
    });
  });
});