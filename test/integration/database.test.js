/**
 * Integration tests for database functionality
 * Tests migrations, rollback, connection pool, and constraint validation
 */

const { expect } = require('chai');
const knex = require('knex');
const knexConfig = require('../../knexfile');
const { pool, checkHealth, getTableCounts } = require('../../src/config/database');

describe('Database Integration Tests', function () {
  // Increase timeout for database operations
  this.timeout(30000);

  let db;

  before(async function () {
    // Use test environment configuration
    const config = knexConfig[process.env.NODE_ENV || 'development'];
    db = knex(config);
  });

  after(async function () {
    // Close all connections
    await db.destroy();
    await pool.end();
  });

  describe('Migration Tests', function () {
    it('should run all migrations successfully', async function () {
      await db.migrate.latest();
      const [currentVersion] = await db.migrate.currentVersion();
      expect(currentVersion).to.not.equal('none');
    });

    it('should verify all tables exist', async function () {
      const tables = await db.raw(`
        SELECT table_name
        FROM information_schema.tables
        WHERE table_schema = 'public'
        AND table_type = 'BASE TABLE'
        ORDER BY table_name
      `);

      const tableNames = tables.rows.map((row) => row.table_name);

      expect(tableNames).to.include('users');
      expect(tableNames).to.include('recordings');
      expect(tableNames).to.include('transcripts');
      expect(tableNames).to.include('commitments');
      expect(tableNames).to.include('events');
      expect(tableNames).to.include('knowledge_base');
      expect(tableNames).to.include('sessions');
      expect(tableNames).to.include('audit_logs');
      expect(tableNames).to.include('knex_migrations');
    });

    it('should verify required extensions are installed', async function () {
      const extensions = await db.raw(`
        SELECT extname FROM pg_extension WHERE extname IN ('uuid-ossp', 'pgcrypto', 'vector')
      `);

      const extNames = extensions.rows.map((row) => row.extname);
      expect(extNames).to.include('uuid-ossp');
      expect(extNames).to.include('pgcrypto');
      expect(extNames).to.include('vector');
    });
  });

  describe('Migration Rollback Tests', function () {
    it('should rollback last migration batch', async function () {
      const [versionBefore] = await db.migrate.currentVersion();
      await db.migrate.rollback();
      const [versionAfter] = await db.migrate.currentVersion();

      // Version should change after rollback
      expect(versionBefore).to.not.equal(versionAfter);

      // Re-run migrations for other tests
      await db.migrate.latest();
    });

    it('should be able to re-run migrations after rollback', async function () {
      await db.migrate.rollback();
      await db.migrate.latest();

      const [currentVersion] = await db.migrate.currentVersion();
      expect(currentVersion).to.not.equal('none');
    });
  });

  describe('Connection Pool Tests', function () {
    it('should successfully connect to database', async function () {
      const health = await checkHealth();
      expect(health.status).to.equal('healthy');
      expect(health.latency).to.be.a('number');
      expect(health.latency).to.be.greaterThan(0);
    });

    it('should maintain pool statistics', async function () {
      const health = await checkHealth();
      expect(health.pool).to.have.property('total');
      expect(health.pool).to.have.property('idle');
      expect(health.pool).to.have.property('waiting');
    });

    it('should handle multiple concurrent connections', async function () {
      const promises = [];
      for (let i = 0; i < 20; i++) {
        promises.push(
          pool.query('SELECT NOW() as current_time')
        );
      }

      const results = await Promise.all(promises);
      expect(results).to.have.lengthOf(20);
      results.forEach((result) => {
        expect(result.rows).to.have.lengthOf(1);
        expect(result.rows[0]).to.have.property('current_time');
      });
    });

    it('should respect connection timeout', async function () {
      const startTime = Date.now();

      try {
        // Attempt to acquire more connections than the pool maximum
        const promises = [];
        for (let i = 0; i < 50; i++) {
          promises.push(
            pool.query('SELECT pg_sleep(0.1)')
          );
        }
        await Promise.all(promises);
      } catch (error) {
        const elapsed = Date.now() - startTime;
        // Should fail or complete within reasonable time
        expect(elapsed).to.be.lessThan(10000);
      }
    });
  });

  describe('Constraint Validation Tests', function () {
    beforeEach(async function () {
      // Clean up test data before each test
      await db('audit_logs').del();
      await db('sessions').del();
      await db('events').del();
      await db('commitments').del();
      await db('transcripts').del();
      await db('recordings').del();
      await db('users').del();
    });

    it('should enforce unique email constraint on users', async function () {
      const testUser = {
        email: 'test@example.com',
        password_hash: 'hashed_password',
        email_verified: false,
      };

      await db('users').insert(testUser);

      try {
        await db('users').insert(testUser);
        expect.fail('Should have thrown unique constraint violation');
      } catch (error) {
        expect(error.code).to.equal('23505'); // Unique violation
      }
    });

    it('should enforce foreign key constraint on recordings', async function () {
      try {
        await db('recordings').insert({
          stream_id: 'test-stream',
          user_id: '00000000-0000-0000-0000-000000000999', // Non-existent user
          status: 'started',
        });
        expect.fail('Should have thrown foreign key constraint violation');
      } catch (error) {
        expect(error.code).to.equal('23503'); // Foreign key violation
      }
    });

    it('should cascade delete recordings when user is deleted', async function () {
      const [user] = await db('users')
        .insert({
          email: 'cascade-test@example.com',
          password_hash: 'hashed_password',
        })
        .returning('*');

      const [recording] = await db('recordings')
        .insert({
          stream_id: 'cascade-test',
          user_id: user.id,
          status: 'started',
        })
        .returning('*');

      await db('users').where({ id: user.id }).del();

      const deletedRecording = await db('recordings').where({ id: recording.id }).first();
      expect(deletedRecording).to.be.undefined;
    });

    it('should enforce time range constraint on events', async function () {
      const [user] = await db('users')
        .insert({
          email: 'event-test@example.com',
          password_hash: 'hashed_password',
        })
        .returning('*');

      const [recording] = await db('recordings')
        .insert({
          stream_id: 'event-test',
          user_id: user.id,
          status: 'started',
        })
        .returning('*');

      try {
        await db('events').insert({
          recording_id: recording.id,
          title: 'Invalid Event',
          start_time: new Date('2025-01-10T14:00:00Z'),
          end_time: new Date('2025-01-10T12:00:00Z'), // End before start
        });
        expect.fail('Should have thrown check constraint violation');
      } catch (error) {
        expect(error.code).to.equal('23514'); // Check violation
      }
    });

    it('should prevent modification of audit logs', async function () {
      const [log] = await db('audit_logs')
        .insert({
          event_type: 'user_created',
          entity_type: 'user',
          description: 'Test audit log',
        })
        .returning('*');

      try {
        await db('audit_logs').where({ id: log.id }).update({
          description: 'Modified description',
        });
        expect.fail('Should have thrown trigger error');
      } catch (error) {
        expect(error.message).to.include('immutable');
      }
    });

    it('should prevent deletion of audit logs', async function () {
      const [log] = await db('audit_logs')
        .insert({
          event_type: 'user_created',
          entity_type: 'user',
          description: 'Test audit log',
        })
        .returning('*');

      try {
        await db('audit_logs').where({ id: log.id }).del();
        expect.fail('Should have thrown trigger error');
      } catch (error) {
        expect(error.message).to.include('immutable');
      }
    });

    it('should automatically set completed_at when commitment is completed', async function () {
      const [user] = await db('users')
        .insert({
          email: 'commitment-test@example.com',
          password_hash: 'hashed_password',
        })
        .returning('*');

      const [recording] = await db('recordings')
        .insert({
          stream_id: 'commitment-test',
          user_id: user.id,
          status: 'started',
        })
        .returning('*');

      const [commitment] = await db('commitments')
        .insert({
          recording_id: recording.id,
          content: 'Test commitment',
          status: 'pending',
        })
        .returning('*');

      expect(commitment.completed_at).to.be.null;

      const [updated] = await db('commitments')
        .where({ id: commitment.id })
        .update({ status: 'completed' })
        .returning('*');

      expect(updated.completed_at).to.not.be.null;
      expect(new Date(updated.completed_at)).to.be.instanceOf(Date);
    });

    it('should automatically update updated_at timestamp', async function () {
      const [user] = await db('users')
        .insert({
          email: 'timestamp-test@example.com',
          password_hash: 'hashed_password',
        })
        .returning('*');

      const originalUpdatedAt = new Date(user.updated_at);

      // Wait a moment to ensure timestamp difference
      await new Promise((resolve) => setTimeout(resolve, 1000));

      const [updated] = await db('users')
        .where({ id: user.id })
        .update({ email_verified: true })
        .returning('*');

      const newUpdatedAt = new Date(updated.updated_at);
      expect(newUpdatedAt.getTime()).to.be.greaterThan(originalUpdatedAt.getTime());
    });
  });

  describe('Full-Text Search Tests', function () {
    before(async function () {
      // Insert test data with transcripts
      const [user] = await db('users')
        .insert({
          email: 'search-test@example.com',
          password_hash: 'hashed_password',
        })
        .returning('*');

      const [recording] = await db('recordings')
        .insert({
          stream_id: 'search-test',
          user_id: user.id,
          status: 'stopped',
        })
        .returning('*');

      await db('transcripts').insert([
        {
          recording_id: recording.id,
          content: 'PostgreSQL is a powerful database system',
          language: 'en',
          confidence_score: 0.95,
        },
        {
          recording_id: recording.id,
          content: 'JavaScript is a popular programming language',
          language: 'en',
          confidence_score: 0.92,
        },
      ]);
    });

    it('should perform full-text search on transcript content', async function () {
      const results = await db('transcripts')
        .whereRaw("content_tsvector @@ plainto_tsquery('english', 'PostgreSQL database')")
        .select('*');

      expect(results).to.have.lengthOf(1);
      expect(results[0].content).to.include('PostgreSQL');
    });
  });

  describe('JSONB Query Tests', function () {
    it('should query JSONB metadata in knowledge_base', async function () {
      await db('knowledge_base').insert({
        content: 'Test knowledge entry',
        metadata: JSON.stringify({ tags: ['test', 'database'], category: 'technical' }),
      });

      const results = await db('knowledge_base')
        .whereRaw("metadata @> ?", [JSON.stringify({ category: 'technical' })])
        .select('*');

      expect(results.length).to.be.greaterThan(0);
      const metadata = JSON.parse(results[0].metadata);
      expect(metadata.category).to.equal('technical');
    });
  });

  describe('Health Check Tests', function () {
    it('should return healthy status', async function () {
      const health = await checkHealth();
      expect(health.status).to.equal('healthy');
    });

    it('should return table counts', async function () {
      const counts = await getTableCounts();
      expect(counts).to.be.an('object');
      expect(counts).to.have.property('users');
      expect(counts).to.have.property('recordings');
    });
  });
});
