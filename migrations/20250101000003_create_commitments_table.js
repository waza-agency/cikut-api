/**
 * Migration: Create COMMITMENTS table
 * Stores action items and commitments extracted from recordings
 */

exports.up = async function (knex) {
  // Create enum type for commitment status
  await knex.raw(`
    CREATE TYPE commitment_status AS ENUM ('pending', 'completed');
  `);

  await knex.schema.createTable('commitments', (table) => {
    // Primary key
    table.uuid('id').primary().defaultTo(knex.raw('uuid_generate_v4()'));

    // Foreign key to recording
    table.uuid('recording_id').notNullable();

    // Commitment data
    table.text('content').notNullable().comment('Commitment description');
    table.timestamp('due_date', { useTz: true }).comment('Optional due date for commitment');

    // Status tracking
    table.specificType('status', 'commitment_status').notNullable().defaultTo('pending');

    // Timestamps
    table.timestamp('created_at', { useTz: true }).defaultTo(knex.fn.now()).notNullable();
    table.timestamp('updated_at', { useTz: true }).defaultTo(knex.fn.now()).notNullable();
    table.timestamp('completed_at', { useTz: true }).comment('When commitment was marked complete');

    // Foreign key constraint
    table.foreign('recording_id').references('id').inTable('recordings').onDelete('CASCADE');

    // Indexes
    table.index('recording_id', 'idx_commitments_recording_id');
    table.index('status', 'idx_commitments_status');
    table.index('due_date', 'idx_commitments_due_date');
    table.index(['status', 'due_date'], 'idx_commitments_status_due_date');
  });

  // Create trigger for updated_at
  await knex.raw(`
    CREATE TRIGGER update_commitments_updated_at
      BEFORE UPDATE ON commitments
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  `);

  // Create trigger to set completed_at when status changes to completed
  await knex.raw(`
    CREATE OR REPLACE FUNCTION set_completed_at()
    RETURNS TRIGGER AS $$
    BEGIN
      IF NEW.status = 'completed' AND OLD.status != 'completed' THEN
        NEW.completed_at = NOW();
      ELSIF NEW.status != 'completed' THEN
        NEW.completed_at = NULL;
      END IF;
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;

    CREATE TRIGGER set_commitments_completed_at
      BEFORE UPDATE ON commitments
      FOR EACH ROW
      EXECUTE FUNCTION set_completed_at();
  `);

  // Add table comment
  await knex.raw(
    "COMMENT ON TABLE commitments IS 'Action items and commitments extracted from recordings'"
  );
};

exports.down = async function (knex) {
  await knex.raw('DROP TRIGGER IF EXISTS set_commitments_completed_at ON commitments');
  await knex.raw('DROP TRIGGER IF EXISTS update_commitments_updated_at ON commitments');
  await knex.raw('DROP FUNCTION IF EXISTS set_completed_at()');
  await knex.schema.dropTableIfExists('commitments');
  await knex.raw('DROP TYPE IF EXISTS commitment_status');
};
