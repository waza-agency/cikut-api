exports.up = function(knex) {
  return knex.schema.createTable('filters', function(table) {
    table.increments('id').primary();
    table.string('keyword', 100).notNullable();
    table.enum('action', ['include', 'exclude', 'highlight']).notNullable();
    table.timestamps(true, true);
    
    table.index('keyword', 'idx_filters_keyword');
  });
};

exports.down = function(knex) {
  return knex.schema.dropTableIfExists('filters');
};