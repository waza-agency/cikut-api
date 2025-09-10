exports.up = function(knex) {
  return knex.schema.createTable('users', function(table) {
    table.increments('id').primary();
    table.string('username', 50).notNullable().unique();
    table.string('password_hash', 255).notNullable();
    table.timestamps(true, true);
    
    table.index('username', 'idx_users_username');
  });
};

exports.down = function(knex) {
  return knex.schema.dropTableIfExists('users');
};