/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = async function(knex) {
  // Set transaction isolation level to READ COMMITTED
  await knex.raw('SET TRANSACTION ISOLATION LEVEL READ COMMITTED');
  
  // Create USERS table
  await knex.schema.createTable('users', function(table) {
    table.increments('id').primary();
    table.string('username', 50).notNullable().unique();
    table.string('password_hash', 255).notNullable();
    table.timestamps(true, true);
    
    // Index for username lookup
    table.index('username', 'idx_users_username');
  });

  // Create ALGORITHMS table
  await knex.schema.createTable('algorithms', function(table) {
    table.increments('id').primary();
    table.text('code').notNullable();
    table.string('name', 100);
    table.text('description');
    table.timestamps(true, true);
  });

  // Create FILTERS table
  await knex.schema.createTable('filters', function(table) {
    table.increments('id').primary();
    table.string('keyword', 100).notNullable();
    table.enum('action', ['include', 'exclude', 'boost', 'diminish']).notNullable();
    table.string('name', 100);
    table.text('description');
    table.timestamps(true, true);
    
    // Index for keyword lookup
    table.index('keyword', 'idx_filters_keyword');
  });

  // Create SOCIAL_ACCOUNTS table
  await knex.schema.createTable('social_accounts', function(table) {
    table.increments('id').primary();
    table.integer('user_id').unsigned().notNullable();
    table.enum('platform', ['twitter', 'facebook', 'instagram', 'linkedin', 'tiktok']).notNullable();
    table.string('access_token', 500).notNullable();
    table.string('refresh_token', 500);
    table.timestamp('token_expires_at');
    table.json('platform_data');
    table.timestamps(true, true);
    
    // Foreign key constraint
    table.foreign('user_id').references('id').inTable('users').onDelete('CASCADE');
    
    // Composite index for user and platform lookup
    table.index(['user_id', 'platform'], 'idx_social_accounts_user_platform');
  });

  // Create PREFERENCES table
  await knex.schema.createTable('preferences', function(table) {
    table.increments('id').primary();
    table.integer('user_id').unsigned().notNullable();
    table.integer('algorithm_id').unsigned();
    table.integer('filter_id').unsigned();
    table.json('settings');
    table.timestamps(true, true);
    
    // Foreign key constraints
    table.foreign('user_id').references('id').inTable('users').onDelete('CASCADE');
    table.foreign('algorithm_id').references('id').inTable('algorithms').onDelete('SET NULL');
    table.foreign('filter_id').references('id').inTable('filters').onDelete('SET NULL');
    
    // Index for user lookup
    table.index('user_id', 'idx_preferences_user_id');
  });

  // Create FEEDS table
  await knex.schema.createTable('feeds', function(table) {
    table.increments('id').primary();
    table.integer('social_account_id').unsigned().notNullable();
    table.text('content').notNullable();
    table.timestamp('timestamp').notNullable().defaultTo(knex.fn.now());
    table.string('platform_post_id', 100);
    table.json('metadata');
    table.timestamps(true, true);
    
    // Foreign key constraint
    table.foreign('social_account_id').references('id').inTable('social_accounts').onDelete('CASCADE');
    
    // Index for timestamp lookup (for chronological queries)
    table.index('timestamp', 'idx_feeds_timestamp');
    // Index for social account lookup
    table.index('social_account_id', 'idx_feeds_social_account_id');
    // Composite index for efficient feed queries
    table.index(['social_account_id', 'timestamp'], 'idx_feeds_account_timestamp');
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = async function(knex) {
  // Drop tables in reverse order of creation to handle foreign key constraints
  await knex.schema.dropTableIfExists('feeds');
  await knex.schema.dropTableIfExists('preferences');
  await knex.schema.dropTableIfExists('social_accounts');
  await knex.schema.dropTableIfExists('filters');
  await knex.schema.dropTableIfExists('algorithms');
  await knex.schema.dropTableIfExists('users');
};
