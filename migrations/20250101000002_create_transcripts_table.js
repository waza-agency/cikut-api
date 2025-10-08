/**
 * Migration: Create TRANSCRIPTS table
 * Stores transcription data with language, confidence scores, and timestamps
 */

exports.up = async function (knex) {
  await knex.schema.createTable('transcripts', (table) => {
    // Primary key
    table.uuid('id').primary().defaultTo(knex.raw('uuid_generate_v4()'));

    // Foreign key to recording
    table.uuid('recording_id').notNullable();

    // Transcript data
    table.text('content').notNullable().comment('Full transcription text');
    table.string('language', 10).defaultTo('en').comment('ISO 639-1 language code');
    table.float('confidence_score').comment('Overall confidence score 0.0-1.0');

    // JSONB for word-level timestamps and metadata
    table.jsonb('timestamps').comment('Word-level timing information');

    // Timestamps
    table.timestamp('created_at', { useTz: true }).defaultTo(knex.fn.now()).notNullable();
    table.timestamp('updated_at', { useTz: true }).defaultTo(knex.fn.now()).notNullable();

    // Foreign key constraint
    table.foreign('recording_id').references('id').inTable('recordings').onDelete('CASCADE');

    // Indexes
    table.index('recording_id', 'idx_transcripts_recording_id');
    table.index('language', 'idx_transcripts_language');
    table.index('created_at', 'idx_transcripts_created_at');
  });

  // Create GIN index for JSONB column for efficient querying
  await knex.raw(`
    CREATE INDEX idx_transcripts_timestamps ON transcripts USING GIN (timestamps);
  `);

  // Create full-text search index on content
  await knex.raw(`
    ALTER TABLE transcripts ADD COLUMN content_tsvector tsvector;

    CREATE INDEX idx_transcripts_content_fts ON transcripts USING GIN (content_tsvector);

    CREATE TRIGGER tsvector_update_transcripts
      BEFORE INSERT OR UPDATE ON transcripts
      FOR EACH ROW
      EXECUTE FUNCTION tsvector_update_trigger(content_tsvector, 'pg_catalog.english', content);
  `);

  // Create trigger for updated_at
  await knex.raw(`
    CREATE TRIGGER update_transcripts_updated_at
      BEFORE UPDATE ON transcripts
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  `);

  // Add table comment
  await knex.raw(
    "COMMENT ON TABLE transcripts IS 'Transcription data with language detection and confidence scores'"
  );
};

exports.down = async function (knex) {
  await knex.raw('DROP TRIGGER IF EXISTS update_transcripts_updated_at ON transcripts');
  await knex.raw('DROP TRIGGER IF EXISTS tsvector_update_transcripts ON transcripts');
  await knex.schema.dropTableIfExists('transcripts');
};
