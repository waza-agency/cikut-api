/**
 * Migration: Create KNOWLEDGE_BASE table
 * Stores searchable knowledge entries with vector embeddings for semantic search
 */

exports.up = async function (knex) {
  // Enable pgvector extension for vector similarity search
  await knex.raw('CREATE EXTENSION IF NOT EXISTS vector');

  await knex.schema.createTable('knowledge_base', (table) => {
    // Primary key
    table.uuid('id').primary().defaultTo(knex.raw('uuid_generate_v4()'));

    // Content
    table.text('content').notNullable().comment('Knowledge entry text');

    // Metadata stored as JSONB for flexible querying
    table.jsonb('metadata').defaultTo('{}').comment('Additional metadata like source, tags, etc.');

    // Vector embedding for semantic search (OpenAI embeddings are 1536 dimensions)
    // Using specificType to define vector column with pgvector
    table.specificType('vector_embedding', 'vector(1536)').comment('Vector embedding for semantic search');

    // Timestamps
    table.timestamp('created_at', { useTz: true }).defaultTo(knex.fn.now()).notNullable();
    table.timestamp('updated_at', { useTz: true }).defaultTo(knex.fn.now()).notNullable();

    // Indexes
    table.index('created_at', 'idx_knowledge_base_created_at');
  });

  // Create GIN index for JSONB metadata
  await knex.raw(`
    CREATE INDEX idx_knowledge_base_metadata ON knowledge_base USING GIN (metadata);
  `);

  // Create IVFFlat index for vector similarity search
  // This index significantly speeds up vector similarity queries
  await knex.raw(`
    CREATE INDEX idx_knowledge_base_vector_embedding
    ON knowledge_base
    USING ivfflat (vector_embedding vector_cosine_ops)
    WITH (lists = 100);
  `);

  // Create full-text search index on content
  await knex.raw(`
    ALTER TABLE knowledge_base ADD COLUMN content_tsvector tsvector;

    CREATE INDEX idx_knowledge_base_content_fts ON knowledge_base USING GIN (content_tsvector);

    CREATE TRIGGER tsvector_update_knowledge_base
      BEFORE INSERT OR UPDATE ON knowledge_base
      FOR EACH ROW
      EXECUTE FUNCTION tsvector_update_trigger(content_tsvector, 'pg_catalog.english', content);
  `);

  // Create trigger for updated_at
  await knex.raw(`
    CREATE TRIGGER update_knowledge_base_updated_at
      BEFORE UPDATE ON knowledge_base
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  `);

  // Add table comment
  await knex.raw(
    "COMMENT ON TABLE knowledge_base IS 'Knowledge entries with vector embeddings for semantic search'"
  );
};

exports.down = async function (knex) {
  await knex.raw('DROP TRIGGER IF EXISTS update_knowledge_base_updated_at ON knowledge_base');
  await knex.raw('DROP TRIGGER IF EXISTS tsvector_update_knowledge_base ON knowledge_base');
  await knex.schema.dropTableIfExists('knowledge_base');
  await knex.raw('DROP EXTENSION IF EXISTS vector');
};
