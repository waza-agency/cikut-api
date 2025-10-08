/**
 * Migration: Create RECORDINGS table
 * Stores recording metadata and file information with status tracking
 */

exports.up = async function (knex) {
  // Create enum type for recording status
  await knex.raw(`
    CREATE TYPE recording_status AS ENUM ('started', 'paused', 'stopped', 'deleted');
  `);

  await knex.schema.createTable('recordings', (table) => {
    // Primary key
    table.uuid('id').primary().defaultTo(knex.raw('uuid_generate_v4()'));

    // Recording metadata
    table.string('stream_id', 255).notNullable();
    table.uuid('user_id').notNullable();
    table.string('file_path', 500);
    table.integer('duration').defaultTo(0).comment('Duration in seconds');

    // Status tracking
    table.specificType('status', 'recording_status').notNullable().defaultTo('started');

    // Timestamps
    table.timestamp('created_at', { useTz: true }).defaultTo(knex.fn.now()).notNullable();
    table.timestamp('updated_at', { useTz: true }).defaultTo(knex.fn.now()).notNullable();

    // Foreign key
    table.foreign('user_id').references('id').inTable('users').onDelete('CASCADE');

    // Indexes
    table.index('user_id', 'idx_recordings_user_id');
    table.index('stream_id', 'idx_recordings_stream_id');
    table.index('status', 'idx_recordings_status');
    table.index('created_at', 'idx_recordings_created_at');
    table.index(['user_id', 'status'], 'idx_recordings_user_status');
  });

  // Create trigger for updated_at
  await knex.raw(`
    CREATE TRIGGER update_recordings_updated_at
      BEFORE UPDATE ON recordings
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  `);

  // Add table comment
  await knex.raw(
    "COMMENT ON TABLE recordings IS 'Recording sessions with status tracking and file management'"
  );
};

exports.down = async function (knex) {
  await knex.raw('DROP TRIGGER IF EXISTS update_recordings_updated_at ON recordings');
  await knex.schema.dropTableIfExists('recordings');
  await knex.raw('DROP TYPE IF EXISTS recording_status');
};
