/**
 * Migration: Create AUDIT_LOGS table
 * GDPR compliance tracking for all data access and modifications
 */

exports.up = async function (knex) {
  // Create enum for audit event types
  await knex.raw(`
    CREATE TYPE audit_event_type AS ENUM (
      'user_created',
      'user_updated',
      'user_deleted',
      'user_login',
      'user_logout',
      'recording_created',
      'recording_updated',
      'recording_deleted',
      'recording_accessed',
      'transcript_created',
      'transcript_updated',
      'transcript_deleted',
      'transcript_accessed',
      'commitment_created',
      'commitment_updated',
      'commitment_deleted',
      'event_created',
      'event_updated',
      'event_deleted',
      'knowledge_created',
      'knowledge_updated',
      'knowledge_deleted',
      'knowledge_accessed',
      'data_export_requested',
      'data_export_completed',
      'data_deletion_requested',
      'data_deletion_completed'
    );
  `);

  await knex.schema.createTable('audit_logs', (table) => {
    // Primary key
    table.uuid('id').primary().defaultTo(knex.raw('uuid_generate_v4()'));

    // Event information
    table.specificType('event_type', 'audit_event_type').notNullable();
    table.uuid('user_id').comment('User who performed the action, nullable for system events');
    table.string('entity_type', 50).comment('Type of entity affected (e.g., user, recording)');
    table.uuid('entity_id').comment('ID of the affected entity');

    // Request metadata
    table.string('ip_address', 45).comment('IPv4 or IPv6 address');
    table.string('user_agent', 500).comment('Browser/client user agent');
    table.string('request_id', 100).comment('Request tracking ID');

    // Change details
    table.jsonb('old_values').comment('Previous values for update operations');
    table.jsonb('new_values').comment('New values for create/update operations');
    table.text('description').comment('Human-readable description of the action');

    // GDPR compliance
    table.boolean('gdpr_relevant').defaultTo(false).notNullable();
    table.string('legal_basis', 100).comment('Legal basis for processing (GDPR Article 6)');

    // Timestamp
    table.timestamp('created_at', { useTz: true }).defaultTo(knex.fn.now()).notNullable();

    // Foreign key constraint (nullable for system events)
    table.foreign('user_id').references('id').inTable('users').onDelete('SET NULL');

    // Indexes for efficient querying
    table.index('user_id', 'idx_audit_logs_user_id');
    table.index('event_type', 'idx_audit_logs_event_type');
    table.index('entity_type', 'idx_audit_logs_entity_type');
    table.index('entity_id', 'idx_audit_logs_entity_id');
    table.index('created_at', 'idx_audit_logs_created_at');
    table.index('gdpr_relevant', 'idx_audit_logs_gdpr_relevant');
    table.index(['user_id', 'created_at'], 'idx_audit_logs_user_created');
    table.index(['entity_type', 'entity_id'], 'idx_audit_logs_entity');
  });

  // Create GIN indexes for JSONB columns
  await knex.raw(`
    CREATE INDEX idx_audit_logs_old_values ON audit_logs USING GIN (old_values);
    CREATE INDEX idx_audit_logs_new_values ON audit_logs USING GIN (new_values);
  `);

  // Create partition by month for better performance (optional but recommended)
  // This helps with large audit log tables
  await knex.raw(`
    COMMENT ON TABLE audit_logs IS 'Audit trail for GDPR compliance and security monitoring';
  `);

  // Create function to prevent modifications to audit logs (immutable)
  await knex.raw(`
    CREATE OR REPLACE FUNCTION prevent_audit_log_modification()
    RETURNS TRIGGER AS $$
    BEGIN
      RAISE EXCEPTION 'Audit logs are immutable and cannot be modified or deleted';
    END;
    $$ LANGUAGE plpgsql;

    CREATE TRIGGER prevent_audit_log_update
      BEFORE UPDATE ON audit_logs
      FOR EACH ROW
      EXECUTE FUNCTION prevent_audit_log_modification();

    CREATE TRIGGER prevent_audit_log_delete
      BEFORE DELETE ON audit_logs
      FOR EACH ROW
      EXECUTE FUNCTION prevent_audit_log_modification();
  `);

  // Create function for automatic audit log cleanup (retention policy)
  await knex.raw(`
    CREATE OR REPLACE FUNCTION cleanup_old_audit_logs(retention_days INTEGER DEFAULT 2555)
    RETURNS INTEGER AS $$
    DECLARE
      deleted_count INTEGER;
    BEGIN
      -- Only delete non-GDPR relevant logs older than retention period
      DELETE FROM audit_logs
      WHERE created_at < NOW() - (retention_days || ' days')::INTERVAL
        AND gdpr_relevant = false;

      GET DIAGNOSTICS deleted_count = ROW_COUNT;
      RETURN deleted_count;
    END;
    $$ LANGUAGE plpgsql;

    COMMENT ON FUNCTION cleanup_old_audit_logs(INTEGER) IS 'Clean up audit logs older than retention period (default 7 years for GDPR compliance)';
  `);
};

exports.down = async function (knex) {
  await knex.raw('DROP FUNCTION IF EXISTS cleanup_old_audit_logs(INTEGER)');
  await knex.raw('DROP TRIGGER IF EXISTS prevent_audit_log_delete ON audit_logs');
  await knex.raw('DROP TRIGGER IF EXISTS prevent_audit_log_update ON audit_logs');
  await knex.raw('DROP FUNCTION IF EXISTS prevent_audit_log_modification()');
  await knex.schema.dropTableIfExists('audit_logs');
  await knex.raw('DROP TYPE IF EXISTS audit_event_type');
};
