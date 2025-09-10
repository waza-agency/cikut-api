exports.up = function(knex) {
  return knex.schema.createTable('algorithms', function(table) {
    table.increments('id').primary();
    table.text('code').notNullable();
    table.timestamps(true, true);
  });
};

exports.down = function(knex) {
  return knex.schema.dropTableIfExists('algorithms');
};