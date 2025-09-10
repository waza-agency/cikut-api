exports.up = function(knex) {
  return knex.schema.createTable('social_accounts', function(table) {
    table.increments('id').primary();
    table.integer('user_id').unsigned().notNullable();
    table.enum('platform', ['twitter', 'facebook', 'instagram', 'linkedin', 'tiktok']).notNullable();
    table.text('access_token').notNullable();
    table.timestamps(true, true);
    
    table.foreign('user_id').references('id').inTable('users').onDelete('CASCADE');
    table.unique(['user_id', 'platform'], 'idx_social_accounts_user_platform');
    table.index('user_id', 'idx_social_accounts_user_id');
  });
};

exports.down = function(knex) {
  return knex.schema.dropTableIfExists('social_accounts');
};