/**
 * Migration: Create USERS table
 * Stores user account information with email verification support
 */

exports.up = async function (knex) {
  await knex.schema.createTable('users', (table) => {
    // Primary key
    table.uuid('id').primary().defaultTo(knex.raw('uuid_generate_v4()'));

    // User credentials
    table.string('email', 255).notNullable().unique();
    table.string('password_hash', 255).notNullable();

    // Email verification
    table.boolean('email_verified').defaultTo(false).notNullable();

    // Timestamps
    table.timestamp('created_at', { useTz: true }).defaultTo(knex.fn.now()).notNullable();
    table.timestamp('updated_at', { useTz: true }).defaultTo(knex.fn.now()).notNullable();

    // Indexes
    table.index('email', 'idx_users_email');
    table.index('created_at', 'idx_users_created_at');
  });

  // Create trigger to automatically update updated_at timestamp
  await knex.raw(`
    CREATE OR REPLACE FUNCTION update_updated_at_column()
    RETURNS TRIGGER AS $$
    BEGIN
      NEW.updated_at = NOW();
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;

    CREATE TRIGGER update_users_updated_at
      BEFORE UPDATE ON users
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  `);

  // Add table comment
  await knex.raw(
    "COMMENT ON TABLE users IS 'User accounts with authentication and email verification'"
  );
};

exports.down = async function (knex) {
  await knex.raw('DROP TRIGGER IF EXISTS update_users_updated_at ON users');
  await knex.schema.dropTableIfExists('users');
};
