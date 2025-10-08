# Recording Application - Database Setup

A comprehensive PostgreSQL 14+ database setup for a recording application with transcription, commitment tracking, calendar events, knowledge base, and GDPR-compliant audit logging.

## Features

- **PostgreSQL 14+** with UTF-8 encoding
- **Connection Pooling** using pg-pool (30 max, 10 min, 30s timeout)
- **Database Roles** with CRUD and DDL permissions
- **Knex.js Migration System** with development, staging, and production configs
- **8 Core Tables**: Users, Recordings, Transcripts, Commitments, Events, Knowledge Base, Sessions, Audit Logs
- **Automated Backups** with 30-day retention
- **Health Check API** with connection status and pool statistics
- **Full-Text Search** on transcripts and knowledge base
- **Vector Search** for semantic similarity (pgvector)
- **GDPR Compliance** with immutable audit logs
- **Integration Tests** with 90%+ coverage

## Quick Start

### 1. Prerequisites

- Node.js 16+ and npm
- PostgreSQL 14+
- Docker and Docker Compose (optional)

### 2. Installation

```bash
# Clone the repository
git clone <repository-url>
cd recording-app

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Edit .env with your database credentials
nano .env
```

### 3. Database Setup

#### Option A: Using Docker Compose (Recommended)

```bash
# Start PostgreSQL and application
docker-compose up -d

# Check services status
docker-compose ps

# View logs
docker-compose logs -f app
```

#### Option B: Local PostgreSQL Installation

```bash
# Initialize database (run as PostgreSQL superuser)
psql -U postgres -f init-db.sql

# Run migrations
npm run migrate:latest

# Seed test data (development only)
npm run seed:run
```

### 4. Verify Setup

```bash
# Check health endpoint
curl http://localhost:3000/api/health/db

# Run integration tests
npm run test:integration
```

## Database Architecture

### Tables

1. **USERS** - User accounts with authentication
2. **RECORDINGS** - Recording sessions with status tracking
3. **TRANSCRIPTS** - Transcription data with full-text search
4. **COMMITMENTS** - Action items extracted from recordings
5. **EVENTS** - Calendar events with Google Calendar sync
6. **KNOWLEDGE_BASE** - Searchable knowledge entries with vector embeddings
7. **SESSIONS** - JWT refresh tokens for authentication
8. **AUDIT_LOGS** - GDPR-compliant immutable audit trail

### ER Diagram

See [docs/database.md](./docs/database.md) for complete architecture documentation and ER diagram.

## NPM Scripts

### Database Operations

```bash
# Run all pending migrations
npm run migrate:latest

# Rollback last migration batch
npm run migrate:rollback

# Check migration status
npm run migrate:status

# Create new migration
npm run migrate:make <migration_name>

# Run seed files
npm run seed:run

# Complete setup (migrations + seeds)
npm run db:setup

# Reset database (rollback + migrate + seed)
npm run db:reset
```

### Backup Operations

```bash
# Manual backup
npm run db:backup

# Setup automated backup cron job (daily at 2 AM UTC)
./scripts/setup-backup-cron.sh
```

### Testing

```bash
# Run all tests
npm test

# Run integration tests only
npm run test:integration

# Run tests with coverage
npm run test:coverage
```

### Development

```bash
# Start development server with auto-reload
npm run dev

# Start production server
npm start

# Lint code
npm run lint

# Fix linting issues
npm run lint:fix
```

## Configuration

### Environment Variables

Key configuration options in `.env`:

```env
# Database Connection
DB_HOST=localhost
DB_PORT=5432
DB_NAME=recording_app_db
DB_USER=app_user
DB_PASSWORD=changeme_app_password

# Connection Pool
DB_POOL_MAX=30
DB_POOL_MIN=10
DB_POOL_IDLE_TIMEOUT=30000

# Backup
DB_BACKUP_DIR=/var/backups/recording_app
DB_BACKUP_RETENTION_DAYS=30
```

See `.env.example` for all available options.

## API Endpoints

### Health Check

**GET /api/health/db**

Returns database connection status, latency, pool statistics, and table counts.

```json
{
  "status": "ok",
  "timestamp": "2025-10-08T12:00:00.000Z",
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
    "transcripts": 980
  }
}
```

**GET /api/health**

Returns general application health including memory usage.

## Backup and Recovery

### Automated Backups

Backups run daily at 2:00 AM UTC with 30-day retention:

```bash
# Setup cron job
./scripts/setup-backup-cron.sh

# View cron jobs
crontab -l
```

### Manual Backup

```bash
# Create backup
./scripts/backup-database.sh

# Backups are stored in: /var/backups/recording_app/
```

### Restore from Backup

```bash
# Decompress and restore
gunzip -c /var/backups/recording_app/recording_app_db_20251008_020000.sql.gz | \
  psql -h localhost -U migration_user -d recording_app_db
```

## Testing

The project includes comprehensive integration tests covering:

- ✅ Migration execution and rollback
- ✅ Connection pool behavior under load
- ✅ Constraint validation (FK, unique, check)
- ✅ Cascade deletes
- ✅ Trigger functionality (auto-timestamps, completed_at)
- ✅ Audit log immutability
- ✅ Full-text search
- ✅ JSONB queries
- ✅ Health check endpoints

### Run Tests

```bash
# All integration tests
npm run test:integration

# Specific test file
npx mocha test/integration/database.test.js

# With coverage report
npm run test:coverage
```

## Security

### Database Roles

- **app_user**: Limited to CRUD operations (SELECT, INSERT, UPDATE, DELETE)
- **migration_user**: DDL permissions for schema changes (CREATE, ALTER, DROP)

### Best Practices

1. Use environment variables for sensitive data
2. Never commit `.env` files
3. Use strong passwords in production
4. Enable SSL for database connections in production
5. Regularly update PostgreSQL and dependencies
6. Monitor audit logs for suspicious activity

## GDPR Compliance

### Features

- **Audit Logs**: Immutable trail of all data access and modifications
- **Legal Basis Tracking**: Record legal basis for each operation
- **Data Retention**: Configurable retention policies
- **Data Export**: JSONB storage for easy export
- **Right to Erasure**: CASCADE deletes with audit trail

### Audit Events

The system tracks:
- User account operations (create, update, delete, login, logout)
- Recording operations (create, update, delete, access)
- Transcript operations (create, update, delete, access)
- Data export and deletion requests

## Performance Optimization

### Indexes

All tables have optimized indexes for:
- Primary key lookups (B-tree)
- Foreign key relationships (B-tree)
- Full-text search (GIN)
- JSONB queries (GIN)
- Vector similarity (IVFFlat)

### Connection Pool

Configured for high-throughput continuous recording:
- 30 maximum connections
- 10 minimum idle connections
- 30-second idle timeout
- Keep-alive enabled for long-running operations

### Query Optimization

- Use prepared statements via Knex.js
- Leverage full-text search indexes
- Use vector indexes for semantic search
- Consider partitioning for large tables (audit_logs, recordings)

## Troubleshooting

### Common Issues

**Connection Pool Exhaustion**
```bash
# Check pool status
curl http://localhost:3000/api/health/db

# Increase pool size in .env
DB_POOL_MAX=50
```

**Migration Failures**
```bash
# Check migration status
npm run migrate:status

# Rollback and retry
npm run migrate:rollback
npm run migrate:latest
```

**Slow Queries**
```sql
-- Enable query logging in postgresql.conf
log_statement = 'all'
log_duration = on

-- Check slow queries
SELECT * FROM pg_stat_statements ORDER BY total_time DESC LIMIT 10;
```

## Docker Commands

```bash
# Start all services
docker-compose up -d

# Stop all services
docker-compose down

# View logs
docker-compose logs -f app

# Access PostgreSQL shell
docker-compose exec postgres psql -U postgres -d recording_app_db

# Run migrations in container
docker-compose exec app npm run migrate:latest

# Rebuild and restart
docker-compose up -d --build
```

## Development Workflow

1. **Create Migration**
   ```bash
   npm run migrate:make add_new_feature
   # Edit migration file in migrations/
   ```

2. **Test Migration**
   ```bash
   npm run migrate:latest
   npm run test:integration
   ```

3. **Rollback if Needed**
   ```bash
   npm run migrate:rollback
   # Fix migration
   npm run migrate:latest
   ```

4. **Update Seeds**
   ```bash
   # Edit seeds/01_test_data.js
   npm run seed:run
   ```

## Contributing

### Adding New Tables

1. Create migration: `npm run migrate:make create_new_table`
2. Add rollback in `down()` function
3. Update seeds if needed
4. Add integration tests
5. Update documentation in `docs/database.md`
6. Run tests: `npm run test:integration`

### Code Standards

- Use ESLint for code quality
- Write integration tests for database changes
- Document complex queries
- Follow existing naming conventions
- Update ER diagram when schema changes

## Resources

- [Database Architecture Documentation](./docs/database.md)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Knex.js Documentation](http://knexjs.org/)
- [pgvector Documentation](https://github.com/pgvector/pgvector)

## License

MIT

## Support

For issues and questions:
- Check [docs/database.md](./docs/database.md) for architecture details
- Review integration tests for usage examples
- Open an issue on GitHub
