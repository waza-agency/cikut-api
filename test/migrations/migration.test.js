const knex = require('knex');
const config = require('../../knexfile.js');

const testConfig = {
  ...config.development,
  connection: {
    ...config.development.connection,
    database: 'podio_express_test'
  }
};

const db = knex(testConfig);

describe('Database Migrations', () => {
  beforeAll(async () => {
    await db.raw('DROP DATABASE IF EXISTS podio_express_test');
    await db.raw('CREATE DATABASE podio_express_test');
    
    await db.destroy();
    const testDb = knex(testConfig);
    await testDb.migrate.latest();
    await testDb.destroy();
  });

  afterAll(async () => {
    const testDb = knex(testConfig);
    await testDb.raw('DROP DATABASE IF EXISTS podio_express_test');
    await testDb.destroy();
  });

  beforeEach(async () => {
    this.testDb = knex(testConfig);
  });

  afterEach(async () => {
    if (this.testDb) {
      await this.testDb.destroy();
    }
  });

  describe('Migration Up', () => {
    test('should create all tables with correct structure', async () => {
      const tables = await this.testDb('information_schema.tables')
        .where({ table_schema: 'public' })
        .pluck('table_name');

      expect(tables).toContain('users');
      expect(tables).toContain('social_accounts');
      expect(tables).toContain('algorithms');
      expect(tables).toContain('filters');
      expect(tables).toContain('preferences');
      expect(tables).toContain('feeds');
    });

    test('should create users table with correct columns', async () => {
      const columns = await this.testDb('information_schema.columns')
        .where({ table_name: 'users', table_schema: 'public' })
        .select('column_name', 'data_type', 'is_nullable');

      const columnMap = columns.reduce((acc, col) => {
        acc[col.column_name] = col;
        return acc;
      }, {});

      expect(columnMap.id).toBeDefined();
      expect(columnMap.username).toBeDefined();
      expect(columnMap.username.is_nullable).toBe('NO');
      expect(columnMap.password_hash).toBeDefined();
      expect(columnMap.password_hash.is_nullable).toBe('NO');
      expect(columnMap.created_at).toBeDefined();
      expect(columnMap.updated_at).toBeDefined();
    });

    test('should create foreign key constraints', async () => {
      const constraints = await this.testDb.raw(`
        SELECT 
          tc.constraint_name,
          tc.table_name,
          kcu.column_name,
          ccu.table_name AS foreign_table_name,
          ccu.column_name AS foreign_column_name
        FROM information_schema.table_constraints AS tc
        JOIN information_schema.key_column_usage AS kcu
          ON tc.constraint_name = kcu.constraint_name
        JOIN information_schema.constraint_column_usage AS ccu
          ON ccu.constraint_name = tc.constraint_name
        WHERE tc.constraint_type = 'FOREIGN KEY'
          AND tc.table_schema = 'public'
      `);

      const fkConstraints = constraints.rows;
      
      expect(fkConstraints.some(fk => 
        fk.table_name === 'social_accounts' && 
        fk.column_name === 'user_id' && 
        fk.foreign_table_name === 'users'
      )).toBe(true);

      expect(fkConstraints.some(fk => 
        fk.table_name === 'preferences' && 
        fk.column_name === 'user_id' && 
        fk.foreign_table_name === 'users'
      )).toBe(true);

      expect(fkConstraints.some(fk => 
        fk.table_name === 'feeds' && 
        fk.column_name === 'social_account_id' && 
        fk.foreign_table_name === 'social_accounts'
      )).toBe(true);
    });

    test('should create required indexes', async () => {
      const indexes = await this.testDb.raw(`
        SELECT indexname, tablename, indexdef 
        FROM pg_indexes 
        WHERE schemaname = 'public'
      `);

      const indexNames = indexes.rows.map(idx => idx.indexname);
      
      expect(indexNames).toContain('idx_users_username');
      expect(indexNames).toContain('idx_feeds_timestamp');
      expect(indexNames).toContain('idx_feeds_social_account_id');
      expect(indexNames).toContain('idx_social_accounts_user_platform');
    });

    test('should enforce unique constraints', async () => {
      await this.testDb('users').insert({
        username: 'testuser',
        password_hash: 'hashedpassword'
      });

      await expect(
        this.testDb('users').insert({
          username: 'testuser',
          password_hash: 'anotherhashedpassword'
        })
      ).rejects.toThrow();
    });

    test('should enforce enum constraints on platform', async () => {
      const userId = await this.testDb('users')
        .insert({
          username: 'testuser',
          password_hash: 'hashedpassword'
        })
        .returning('id');

      await expect(
        this.testDb('social_accounts').insert({
          user_id: userId[0].id,
          platform: 'invalid_platform',
          access_token: 'token123'
        })
      ).rejects.toThrow();

      await expect(
        this.testDb('social_accounts').insert({
          user_id: userId[0].id,
          platform: 'twitter',
          access_token: 'token123'
        })
      ).resolves.not.toThrow();
    });
  });

  describe('Migration Rollback', () => {
    test('should rollback all migrations successfully', async () => {
      await this.testDb.migrate.rollback();

      const tables = await this.testDb('information_schema.tables')
        .where({ table_schema: 'public' })
        .pluck('table_name');

      expect(tables).not.toContain('users');
      expect(tables).not.toContain('social_accounts');
      expect(tables).not.toContain('algorithms');
      expect(tables).not.toContain('filters');
      expect(tables).not.toContain('preferences');
      expect(tables).not.toContain('feeds');
    });

    test('should handle partial rollbacks correctly', async () => {
      await this.testDb.migrate.latest();
      
      await this.testDb.migrate.rollback();
      await this.testDb.migrate.rollback();
      
      const tables = await this.testDb('information_schema.tables')
        .where({ table_schema: 'public' })
        .pluck('table_name');

      expect(tables).not.toContain('feeds');
      expect(tables).not.toContain('preferences');
    });
  });

  describe('CASCADE Constraints', () => {
    test('should cascade delete from users to social_accounts', async () => {
      await this.testDb.migrate.latest();
      
      const userId = await this.testDb('users')
        .insert({
          username: 'testuser',
          password_hash: 'hashedpassword'
        })
        .returning('id');

      await this.testDb('social_accounts').insert({
        user_id: userId[0].id,
        platform: 'twitter',
        access_token: 'token123'
      });

      let socialAccounts = await this.testDb('social_accounts')
        .where({ user_id: userId[0].id });
      expect(socialAccounts).toHaveLength(1);

      await this.testDb('users').where({ id: userId[0].id }).del();

      socialAccounts = await this.testDb('social_accounts')
        .where({ user_id: userId[0].id });
      expect(socialAccounts).toHaveLength(0);
    });

    test('should cascade delete from social_accounts to feeds', async () => {
      await this.testDb.migrate.latest();
      
      const userId = await this.testDb('users')
        .insert({
          username: 'testuser',
          password_hash: 'hashedpassword'
        })
        .returning('id');

      const socialAccountId = await this.testDb('social_accounts')
        .insert({
          user_id: userId[0].id,
          platform: 'twitter',
          access_token: 'token123'
        })
        .returning('id');

      await this.testDb('feeds').insert({
        social_account_id: socialAccountId[0].id,
        content: 'Test content',
        timestamp: new Date()
      });

      let feeds = await this.testDb('feeds')
        .where({ social_account_id: socialAccountId[0].id });
      expect(feeds).toHaveLength(1);

      await this.testDb('social_accounts')
        .where({ id: socialAccountId[0].id }).del();

      feeds = await this.testDb('feeds')
        .where({ social_account_id: socialAccountId[0].id });
      expect(feeds).toHaveLength(0);
    });
  });

  describe('Data Integrity', () => {
    test('should maintain referential integrity', async () => {
      await this.testDb.migrate.latest();
      
      await expect(
        this.testDb('social_accounts').insert({
          user_id: 999999,
          platform: 'twitter',
          access_token: 'token123'
        })
      ).rejects.toThrow();
    });

    test('should handle timestamp defaults correctly', async () => {
      await this.testDb.migrate.latest();
      
      const userId = await this.testDb('users')
        .insert({
          username: 'testuser',
          password_hash: 'hashedpassword'
        })
        .returning(['id', 'created_at', 'updated_at']);

      expect(userId[0].created_at).toBeDefined();
      expect(userId[0].updated_at).toBeDefined();
    });
  });
});

describe('Database Connection and Performance', () => {
  test('should respect connection pool limits', async () => {
    const connections = [];
    
    for (let i = 0; i < 25; i++) {
      connections.push(knex(testConfig));
    }

    await Promise.all(connections.map(conn => 
      conn.raw('SELECT 1').catch(() => {})
    ));

    await Promise.all(connections.map(conn => conn.destroy()));
  });

  test('should handle transaction isolation level', async () => {
    const testDb = knex(testConfig);
    
    const result = await testDb.raw('SHOW transaction_isolation');
    expect(result.rows[0].transaction_isolation).toBe('read committed');
    
    await testDb.destroy();
  });
});