/**
 * Migration: Create EVENTS table
 * Stores calendar events extracted from recordings with Google Calendar integration
 */

exports.up = async function (knex) {
  await knex.schema.createTable('events', (table) => {
    // Primary key
    table.uuid('id').primary().defaultTo(knex.raw('uuid_generate_v4()'));

    // Foreign key to recording
    table.uuid('recording_id').notNullable();

    // Event details
    table.string('title', 255).notNullable();
    table.text('description');
    table.timestamp('start_time', { useTz: true }).notNullable();
    table.timestamp('end_time', { useTz: true }).notNullable();

    // Google Calendar integration
    table.string('google_calendar_id', 255).comment('Google Calendar event ID for sync');

    // Timestamps
    table.timestamp('created_at', { useTz: true }).defaultTo(knex.fn.now()).notNullable();
    table.timestamp('updated_at', { useTz: true }).defaultTo(knex.fn.now()).notNullable();

    // Foreign key constraint
    table.foreign('recording_id').references('id').inTable('recordings').onDelete('CASCADE');

    // Indexes
    table.index('recording_id', 'idx_events_recording_id');
    table.index('start_time', 'idx_events_start_time');
    table.index('end_time', 'idx_events_end_time');
    table.index('google_calendar_id', 'idx_events_google_calendar_id');
    table.index(['start_time', 'end_time'], 'idx_events_time_range');
  });

  // Add constraint to ensure end_time is after start_time
  await knex.raw(`
    ALTER TABLE events
      ADD CONSTRAINT chk_events_time_range
      CHECK (end_time > start_time);
  `);

  // Create trigger for updated_at
  await knex.raw(`
    CREATE TRIGGER update_events_updated_at
      BEFORE UPDATE ON events
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  `);

  // Add table comment
  await knex.raw(
    "COMMENT ON TABLE events IS 'Calendar events extracted from recordings with Google Calendar sync'"
  );
};

exports.down = async function (knex) {
  await knex.raw('DROP TRIGGER IF EXISTS update_events_updated_at ON events');
  await knex.schema.dropTableIfExists('events');
};
