# Database Architecture Documentation

## Overview

This document describes the database architecture for the Recording Application, a PostgreSQL 14+ database designed to handle continuous recording data, transcription, and knowledge management with GDPR compliance.

## Database Information

- **Database Name**: `recording_app_db`
- **Encoding**: UTF-8
- **PostgreSQL Version**: 14+
- **Extensions Used**:
  - `uuid-ossp` - UUID generation
  - `pgcrypto` - Cryptographic functions
  - `vector` - Vector similarity search (pgvector)

## Database Roles

### app_user
- **Purpose**: Runtime application access
- **Permissions**: CRUD operations (SELECT, INSERT, UPDATE, DELETE)
- **Usage**: Used by the application for normal operations

### migration_user
- **Purpose**: Schema migrations
- **Permissions**: DDL operations (CREATE, ALTER, DROP)
- **Usage**: Used by Knex.js for running migrations

## Connection Pooling

Using `pg` (node-postgres) with the following configuration:

- **Max Connections**: 30
- **Min Idle Connections**: 10
- **Idle Timeout**: 30 seconds
- **Connection Timeout**: 5 seconds
- **Keep-Alive**: Enabled (for continuous recording support)

## Entity Relationship Diagram

```
┌─────────────────────┐
│      USERS          │
├─────────────────────┤
│ id (PK)             │
│ email (UNIQUE)      │
│ password_hash       │
│ email_verified      │
│ created_at          │
│ updated_at          │
└──────────┬──────────┘
           │
           │ 1:N
           │
┌──────────▼──────────┐
│    RECORDINGS       │
├─────────────────────┤
│ id (PK)             │
│ stream_id           │
│ user_id (FK)        │
│ file_path           │
│ duration            │
│ status              │
│ created_at          │
│ updated_at          │
└──────────┬──────────┘
           │
           ├─────────────────┬─────────────────┬─────────────────┐
           │ 1:N             │ 1:N             │ 1:N             │ 1:N
           │                 │                 │                 │
┌──────────▼──────────┐ ┌───▼──────────────┐ ┌─▼────────────┐ ┌─▼────────────┐
│   TRANSCRIPTS       │ │  COMMITMENTS     │ │   EVENTS     │ │ AUDIT_LOGS   │
├─────────────────────┤ ├──────────────────┤ ├──────────────┤ ├──────────────┤
│ id (PK)             │ │ id (PK)          │ │ id (PK)      │ │ id (PK)      │
│ recording_id (FK)   │ │ recording_id(FK) │ │ recording_id │ │ event_type   │
│ content             │ │ content          │ │ title        │ │ user_id (FK) │
│ language            │ │ due_date         │ │ description  │ │ entity_type  │
│ confidence_score    │ │ status           │ │ start_time   │ │ entity_id    │
│ timestamps (JSONB)  │ │ completed_at     │ │ end_time     │ │ old_values   │
│ content_tsvector    │ │ created_at       │ │ google_cal_id│ │ new_values   │
│ created_at          │ │ updated_at       │ │ created_at   │ │ gdpr_relevant│
│ updated_at          │ └──────────────────┘ │ updated_at   │ │ created_at   │
└─────────────────────┘                      └──────────────┘ └──────────────┘

┌─────────────────────┐
│   KNOWLEDGE_BASE    │
├─────────────────────┤
│ id (PK)             │
│ content             │
│ metadata (JSONB)    │
│ vector_embedding    │
│ content_tsvector    │
│ created_at          │
│ updated_at          │
└─────────────────────┘

┌─────────────────────┐
│     SESSIONS        │
├─────────────────────┤
│ id (PK)             │
│ user_id (FK)        │
│ refresh_token       │
│ ip_address          │
│ user_agent          │
│ expires_at          │
│ revoked             │
│ revoked_at          │
│ created_at          │
│ updated_at          │
│ last_used_at        │
└─────────────────────┘
```

## Tables

### 1. USERS
Stores user account information with authentication credentials.

**Columns**:
- `id` (UUID, PK): Unique user identifier
- `email` (VARCHAR, UNIQUE): User email address
- `password_hash` (VARCHAR): Bcrypt hashed password
- `email_verified` (BOOLEAN): Email verification status
- `created_at` (TIMESTAMP): Account creation timestamp
- `updated_at` (TIMESTAMP): Last update timestamp

**Indexes**:
- `idx_users_email` on `email`
- `idx_users_created_at` on `created_at`

**Constraints**:
- Email must be unique
- Email and password_hash are required

### 2. RECORDINGS
Stores recording metadata and file information.

**Columns**:
- `id` (UUID, PK): Unique recording identifier
- `stream_id` (VARCHAR): Stream identifier for tracking
- `user_id` (UUID, FK): References users(id)
- `file_path` (VARCHAR): Path to recording file
- `duration` (INTEGER): Duration in seconds
- `status` (ENUM): Recording status (started, paused, stopped, deleted)
- `created_at` (TIMESTAMP): Recording creation time
- `updated_at` (TIMESTAMP): Last update time

**Indexes**:
- `idx_recordings_user_id` on `user_id`
- `idx_recordings_stream_id` on `stream_id`
- `idx_recordings_status` on `status`
- `idx_recordings_created_at` on `created_at`
- `idx_recordings_user_status` on `(user_id, status)`

**Constraints**:
- Foreign key to users table with CASCADE delete

### 3. TRANSCRIPTS
Stores transcription data with language detection and confidence scores.

**Columns**:
- `id` (UUID, PK): Unique transcript identifier
- `recording_id` (UUID, FK): References recordings(id)
- `content` (TEXT): Full transcription text
- `language` (VARCHAR): ISO 639-1 language code
- `confidence_score` (FLOAT): Confidence score (0.0-1.0)
- `timestamps` (JSONB): Word-level timing information
- `content_tsvector` (TSVECTOR): Full-text search vector
- `created_at` (TIMESTAMP): Creation time
- `updated_at` (TIMESTAMP): Last update time

**Indexes**:
- `idx_transcripts_recording_id` on `recording_id`
- `idx_transcripts_language` on `language`
- `idx_transcripts_created_at` on `created_at`
- `idx_transcripts_timestamps` (GIN) on `timestamps`
- `idx_transcripts_content_fts` (GIN) on `content_tsvector`

**Constraints**:
- Foreign key to recordings table with CASCADE delete

**Features**:
- Full-text search capability on content
- JSONB storage for flexible timestamp data

### 4. COMMITMENTS
Stores action items and commitments extracted from recordings.

**Columns**:
- `id` (UUID, PK): Unique commitment identifier
- `recording_id` (UUID, FK): References recordings(id)
- `content` (TEXT): Commitment description
- `due_date` (TIMESTAMP): Optional due date
- `status` (ENUM): Status (pending, completed)
- `completed_at` (TIMESTAMP): Completion timestamp
- `created_at` (TIMESTAMP): Creation time
- `updated_at` (TIMESTAMP): Last update time

**Indexes**:
- `idx_commitments_recording_id` on `recording_id`
- `idx_commitments_status` on `status`
- `idx_commitments_due_date` on `due_date`
- `idx_commitments_status_due_date` on `(status, due_date)`

**Constraints**:
- Foreign key to recordings table with CASCADE delete

**Features**:
- Automatic `completed_at` timestamp via trigger

### 5. EVENTS
Stores calendar events with Google Calendar integration.

**Columns**:
- `id` (UUID, PK): Unique event identifier
- `recording_id` (UUID, FK): References recordings(id)
- `title` (VARCHAR): Event title
- `description` (TEXT): Event description
- `start_time` (TIMESTAMP): Event start time
- `end_time` (TIMESTAMP): Event end time
- `google_calendar_id` (VARCHAR): Google Calendar event ID
- `created_at` (TIMESTAMP): Creation time
- `updated_at` (TIMESTAMP): Last update time

**Indexes**:
- `idx_events_recording_id` on `recording_id`
- `idx_events_start_time` on `start_time`
- `idx_events_end_time` on `end_time`
- `idx_events_google_calendar_id` on `google_calendar_id`
- `idx_events_time_range` on `(start_time, end_time)`

**Constraints**:
- Foreign key to recordings table with CASCADE delete
- CHECK: `end_time > start_time`

### 6. KNOWLEDGE_BASE
Stores searchable knowledge entries with vector embeddings.

**Columns**:
- `id` (UUID, PK): Unique entry identifier
- `content` (TEXT): Knowledge entry text
- `metadata` (JSONB): Additional metadata (tags, source, etc.)
- `vector_embedding` (VECTOR(1536)): Vector embedding for semantic search
- `content_tsvector` (TSVECTOR): Full-text search vector
- `created_at` (TIMESTAMP): Creation time
- `updated_at` (TIMESTAMP): Last update time

**Indexes**:
- `idx_knowledge_base_created_at` on `created_at`
- `idx_knowledge_base_metadata` (GIN) on `metadata`
- `idx_knowledge_base_vector_embedding` (IVFFlat) on `vector_embedding`
- `idx_knowledge_base_content_fts` (GIN) on `content_tsvector`

**Features**:
- Vector similarity search using pgvector
- Full-text search on content
- Flexible metadata storage with JSONB

### 7. SESSIONS
Stores JWT refresh tokens for authentication.

**Columns**:
- `id` (UUID, PK): Unique session identifier
- `user_id` (UUID, FK): References users(id)
- `refresh_token` (TEXT, UNIQUE): JWT refresh token
- `ip_address` (VARCHAR): Client IP address
- `user_agent` (VARCHAR): Client user agent
- `expires_at` (TIMESTAMP): Token expiration time
- `revoked` (BOOLEAN): Revocation status
- `revoked_at` (TIMESTAMP): Revocation timestamp
- `created_at` (TIMESTAMP): Creation time
- `updated_at` (TIMESTAMP): Last update time
- `last_used_at` (TIMESTAMP): Last usage time

**Indexes**:
- `idx_sessions_user_id` on `user_id`
- `idx_sessions_refresh_token` on `refresh_token`
- `idx_sessions_expires_at` on `expires_at`
- `idx_sessions_user_revoked` on `(user_id, revoked)`

**Constraints**:
- Foreign key to users table with CASCADE delete
- Refresh token must be unique

**Features**:
- Automatic cleanup function for expired sessions

### 8. AUDIT_LOGS
GDPR-compliant audit trail for all data access and modifications.

**Columns**:
- `id` (UUID, PK): Unique log entry identifier
- `event_type` (ENUM): Type of event (user_created, recording_accessed, etc.)
- `user_id` (UUID, FK): References users(id), nullable for system events
- `entity_type` (VARCHAR): Type of entity affected
- `entity_id` (UUID): ID of affected entity
- `ip_address` (VARCHAR): Client IP address
- `user_agent` (VARCHAR): Client user agent
- `request_id` (VARCHAR): Request tracking ID
- `old_values` (JSONB): Previous values (for updates)
- `new_values` (JSONB): New values (for creates/updates)
- `description` (TEXT): Human-readable description
- `gdpr_relevant` (BOOLEAN): GDPR relevance flag
- `legal_basis` (VARCHAR): Legal basis for processing
- `created_at` (TIMESTAMP): Event timestamp

**Indexes**:
- `idx_audit_logs_user_id` on `user_id`
- `idx_audit_logs_event_type` on `event_type`
- `idx_audit_logs_entity_type` on `entity_type`
- `idx_audit_logs_entity_id` on `entity_id`
- `idx_audit_logs_created_at` on `created_at`
- `idx_audit_logs_gdpr_relevant` on `gdpr_relevant`
- `idx_audit_logs_user_created` on `(user_id, created_at)`
- `idx_audit_logs_entity` on `(entity_type, entity_id)`
- `idx_audit_logs_old_values` (GIN) on `old_values`
- `idx_audit_logs_new_values` (GIN) on `new_values`

**Constraints**:
- Foreign key to users table with SET NULL on delete
- Immutable: UPDATE and DELETE triggers prevent modifications

**Features**:
- Immutable audit trail
- Automatic retention policy (7 years for GDPR-relevant logs)
- Comprehensive event tracking

## Database Functions

### update_updated_at_column()
Automatically updates the `updated_at` timestamp on row updates.

**Usage**: Applied via triggers on most tables.

### set_completed_at()
Automatically sets the `completed_at` timestamp when a commitment status changes to 'completed'.

**Usage**: Trigger on commitments table.

### cleanup_expired_sessions()
Removes sessions expired for more than 7 days.

**Usage**: Can be called manually or scheduled via cron.

### cleanup_old_audit_logs(retention_days)
Removes non-GDPR-relevant audit logs older than the retention period.

**Default**: 2555 days (7 years) for GDPR compliance

**Usage**: Should be scheduled via cron job.

### prevent_audit_log_modification()
Prevents any modifications or deletions of audit log entries.

**Usage**: Trigger on audit_logs table for immutability.

## Migration Management

Migrations are managed using **Knex.js** with the following structure:

- **Migration Directory**: `/migrations`
- **Configuration File**: `knexfile.js`
- **Environments**: development, staging, production

### Running Migrations

```bash
# Run all pending migrations
npm run migrate:latest

# Rollback last migration batch
npm run migrate:rollback

# Check migration status
npm run migrate:status

# Create new migration
npm run migrate:make <migration_name>
```

### Migration Best Practices

1. Always use transactions for migrations
2. Test rollback functionality
3. Never modify existing migrations after they've been run in production
4. Use descriptive migration names with timestamps
5. Document complex migrations

## Seeding

Test data seeds are provided for development:

- **Seed Directory**: `/seeds`
- **Seed File**: `01_test_data.js`

### Running Seeds

```bash
# Run all seed files
npm run seed:run
```

## Backup Strategy

### Automated Backups

- **Schedule**: Daily at 2:00 AM UTC
- **Method**: `pg_dump` with gzip compression
- **Retention**: 30 days
- **Location**: `/var/backups/recording_app` (configurable)

### Backup Script

The backup script is located at `scripts/backup-database.sh` and includes:

- Automated backup creation
- Integrity verification
- Retention policy enforcement
- Logging and error handling

### Setting Up Backups

```bash
# Make script executable
chmod +x scripts/backup-database.sh

# Setup cron job
./scripts/setup-backup-cron.sh
```

### Manual Backup

```bash
# Run backup script manually
./scripts/backup-database.sh
```

### Restore from Backup

```bash
# Decompress and restore
gunzip -c /var/backups/recording_app/recording_app_db_YYYYMMDD_HHMMSS.sql.gz | \
  psql -h localhost -U migration_user -d recording_app_db
```

## Performance Considerations

### Indexes

All tables have appropriate indexes for:
- Primary key lookups
- Foreign key relationships
- Common query patterns
- Full-text search
- Vector similarity search

### Connection Pooling

Connection pool is configured for high-throughput continuous recording:
- 30 max connections
- 10 min idle connections
- 30-second idle timeout
- Keep-alive enabled

### Query Optimization

- Use prepared statements
- Leverage full-text search indexes for text queries
- Use vector indexes for semantic search
- Partition audit_logs by month for large datasets (optional)

## Security

### Role-Based Access

- Application uses `app_user` with limited CRUD permissions
- Migrations use `migration_user` with DDL permissions
- Principle of least privilege

### Password Security

- Passwords hashed using bcrypt (10 rounds)
- Never store plaintext passwords
- Refresh tokens are unique and indexed

### Audit Trail

- All significant actions logged
- GDPR-compliant audit trail
- Immutable logs prevent tampering

## GDPR Compliance

### Data Subject Rights

The database supports:
- **Right to Access**: Query audit_logs and user data
- **Right to Erasure**: CASCADE deletes and data deletion tracking
- **Right to Portability**: JSON export capabilities
- **Right to Rectification**: Audit trail for updates

### Legal Basis Tracking

All GDPR-relevant operations recorded with:
- Event type
- Legal basis (consent, contract, etc.)
- Timestamp
- User identification

### Retention Policies

- Audit logs: 7 years (2555 days) for GDPR-relevant data
- Session tokens: Automatic cleanup after expiration + 7 days
- Backups: 30 days retention

## Monitoring and Health Checks

### Health Check Endpoint

**GET /api/health/db**

Returns:
```json
{
  "status": "ok",
  "timestamp": "2025-01-08T12:00:00.000Z",
  "database": {
    "status": "healthy",
    "latency": 15,
    "responseTime": 45
  },
  "pool": {
    "total": 30,
    "idle": 8,
    "waiting": 0
  },
  "tables": {
    "users": 150,
    "recordings": 1250,
    "transcripts": 980,
    "commitments": 340,
    "events": 120,
    "knowledge_base": 5600,
    "sessions": 45,
    "audit_logs": 12400
  }
}
```

### Metrics to Monitor

- Connection pool utilization
- Query latency
- Table sizes
- Index usage
- Lock contention
- Replication lag (if using replication)

## Future Enhancements

Potential improvements for scaling:

1. **Read Replicas**: Offload read queries to replicas
2. **Partitioning**: Partition audit_logs and recordings by date
3. **Caching**: Redis for session and frequently accessed data
4. **Time-series**: TimescaleDB for metrics and analytics
5. **Archive Storage**: Move old recordings to cold storage

## Support and Maintenance

### Regular Tasks

- Monitor database size and growth
- Review slow query logs
- Update statistics with ANALYZE
- Vacuum tables regularly
- Review and optimize indexes
- Test backup restoration
- Update PostgreSQL and extensions

### Troubleshooting

Common issues and solutions documented in `/docs/troubleshooting.md`.

## References

- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Knex.js Documentation](http://knexjs.org/)
- [pgvector Documentation](https://github.com/pgvector/pgvector)
- [GDPR Compliance Guidelines](https://gdpr.eu/)
