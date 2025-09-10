exports.up = function(knex) {
  return knex.schema.createTable('feeds', function(table) {
    table.increments('id').primary();
    table.integer('social_account_id').unsigned().notNullable();
    table.text('content').notNullable();
    table.timestamp('timestamp').notNullable().defaultTo(knex.fn.now());
    table.timestamps(true, true);
    
    table.foreign('social_account_id').references('id').inTable('social_accounts').onDelete('CASCADE');
    
    table.index('social_account_id', 'idx_feeds_social_account_id');
    table.index('timestamp', 'idx_feeds_timestamp');
    table.index(['social_account_id', 'timestamp'], 'idx_feeds_social_account_timestamp');
  });
};

exports.down = function(knex) {
  return knex.schema.dropTableIfExists('feeds');
};