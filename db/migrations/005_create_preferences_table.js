exports.up = function(knex) {
  return knex.schema.createTable('preferences', function(table) {
    table.increments('id').primary();
    table.integer('user_id').unsigned().notNullable();
    table.integer('algorithm_id').unsigned().notNullable();
    table.integer('filter_id').unsigned().notNullable();
    table.timestamps(true, true);
    
    table.foreign('user_id').references('id').inTable('users').onDelete('CASCADE');
    table.foreign('algorithm_id').references('id').inTable('algorithms').onDelete('CASCADE');
    table.foreign('filter_id').references('id').inTable('filters').onDelete('CASCADE');
    
    table.index('user_id', 'idx_preferences_user_id');
    table.index('algorithm_id', 'idx_preferences_algorithm_id');
    table.index('filter_id', 'idx_preferences_filter_id');
  });
};

exports.down = function(knex) {
  return knex.schema.dropTableIfExists('preferences');
};