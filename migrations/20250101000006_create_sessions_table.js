/**
 * Migration: Create SESSIONS table
 * Stores JWT refresh tokens for authentication management
 */

exports.up = async function (knex) {
  await knex.schema.createTable('sessions', (table) => {
    // Primary key
    table.uuid('id').primary().defaultTo(knex.raw('uuid_generate_v4()'));

    // Foreign key to user
    table.uuid('user_id').notNullable();

    // Session data
    table.text('refresh_token').notNullable().unique();
    table.string('ip_address', 45).comment('IPv4 or IPv6 address');
    table.string('user_agent', 500).comment('Browser/client user agent');

    // Token validity
    table.timestamp('expires_at', { useTz: true }).notNullable();
    table.boolean('revoked').defaultTo(false).notNullable();
    table.timestamp('revoked_at', { useTz: true });

    // Timestamps
    table.timestamp('created_at', { useTz: true }).defaultTo(knex.fn.now()).notNullable();
    table.timestamp('updated_at', { useTz: true }).defaultTo(knex.fn.now()).notNullable();
    table.timestamp('last_used_at', { useTz: true }).defaultTo(knex.fn.now()).notNullable();

    // Foreign key constraint
    table.foreign('user_id').references('id').inTable('users').onDelete('CASCADE');

    // Indexes
    table.index('user_id', 'idx_sessions_user_id');
    table.index('refresh_token', 'idx_sessions_refresh_token');
    table.index('expires_at', 'idx_sessions_expires_at');
    table.index(['user_id', 'revoked'], 'idx_sessions_user_revoked');
  });

  // Create trigger for updated_at
  await knex.raw(`
    CREATE TRIGGER update_sessions_updated_at
      BEFORE UPDATE ON sessions
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  `);

  // Create function to automatically clean up expired sessions
  await knex.raw(`
    CREATE OR REPLACE FUNCTION cleanup_expired_sessions()
    RETURNS void AS $$
    BEGIN
      DELETE FROM sessions
      WHERE expires_at < NOW() - INTERVAL '7 days';
    END;
    $$ LANGUAGE plpgsql;

    COMMENT ON FUNCTION cleanup_expired_sessions() IS 'Removes sessions expired for more than 7 days';
  `);

  // Add table comment
  await knex.raw(
    "COMMENT ON TABLE sessions IS 'User authentication sessions with JWT refresh tokens'"
  );
};

exports.down = async function (knex) {
  await knex.raw('DROP FUNCTION IF EXISTS cleanup_expired_sessions()');
  await knex.raw('DROP TRIGGER IF EXISTS update_sessions_updated_at ON sessions');
  await knex.schema.dropTableIfExists('sessions');
};
