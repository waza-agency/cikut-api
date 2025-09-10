# Podio Express - Social Media Aggregation Platform

A Node.js Express application with PostgreSQL database for social media content aggregation, user preferences, and content filtering.

## Features

- User authentication and management
- Social media account integration (Twitter, Facebook, Instagram, LinkedIn, TikTok)
- Customizable content algorithms and filters
- Real-time feed aggregation
- Comprehensive database schema with optimized indexes
- Role-based database access control
- Full migration and testing support

## Database Schema

The application uses a PostgreSQL database with the following main entities:

- **USERS**: User accounts and authentication
- **SOCIAL_ACCOUNTS**: Connected social media platforms
- **FEEDS**: Aggregated social media content
- **ALGORITHMS**: Content recommendation algorithms  
- **FILTERS**: Content filtering rules
- **PREFERENCES**: User customization settings

See [Database Schema Documentation](docs/database_schema.md) for detailed ER diagrams and relationships.

## Prerequisites

- Node.js (v14 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn package manager

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd podio-express
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your database credentials
   ```

4. **Set up PostgreSQL database**
   ```bash
   # Create databases and roles
   npm run db:setup
   
   # Or manually create databases:
   createdb podio_dev
   createdb podio_staging  
   createdb podio_prod
   createdb podio_test
   ```

5. **Run database migrations**
   ```bash
   npm run migrate
   ```

## Environment Configuration

Create a `.env` file based on `.env.example`:

```env
# Port configuration
PORT=3000

# Database configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=podio_dev
DB_USER=postgres
DB_PASSWORD=your_password
DB_SSL=false

# Environment
NODE_ENV=development
```

## Database Operations

### Migrations
```bash
# Run latest migrations
npm run migrate

# Check migration status
npm run migrate:status

# Rollback last migration
npm run migrate:rollback

# Rollback all migrations
npx knex migrate:rollback --all
```

### Seeds
```bash
# Run database seeds
npm run seed
```

## Testing

The project includes comprehensive test coverage for database migrations and performance.

### Setup Test Database
```bash
# Set up test database
./scripts/test_setup.sh
```

### Run Tests
```bash
# Run all tests
npm test

# Run migration tests only
npm run test:migrations

# Run performance tests only
npm run test:performance
```

### Test Coverage

Tests cover:
- **Migration integrity**: Forward and rollback migrations
- **Schema validation**: Tables, columns, indexes, constraints
- **Data integrity**: Foreign keys, cascades, referential integrity
- **Performance**: Index efficiency, bulk operations, complex queries
- **Connection pooling**: Concurrent access, resource management

Target coverage: **90%+**

## Database Roles and Security

The application uses three PostgreSQL roles for security:

- **podio_app**: Application operations (CRUD access)
- **podio_migrator**: Schema changes and migrations (full access)
- **podio_readonly**: Analytics and reporting (read-only access)

Configure these roles using:
```bash
psql -U postgres -d podio_dev -f scripts/sql/setup_roles.sql
```

## Performance Optimization

### Connection Pooling
- **Development**: 2-20 connections
- **Staging**: 5-20 connections
- **Production**: 10-20 connections
- **Timeouts**: 60s acquire, 30s create, 30s idle

### Database Indexes
Optimized indexes for common query patterns:
- User authentication (`username`)
- Feed chronological queries (`timestamp`, `social_account_id + timestamp`)
- Account platform lookups (`user_id + platform`)
- Content filtering (`keyword`)

### Transaction Isolation
- **Level**: READ COMMITTED (configured globally)
- **Benefits**: Prevents dirty reads while allowing concurrent access

## API Usage

The database connection is available throughout the application:

```javascript
const db = require('./database');

// Example: Get user feeds
const feeds = await db('feeds')
  .join('social_accounts', 'feeds.social_account_id', 'social_accounts.id')
  .where('social_accounts.user_id', userId)
  .orderBy('feeds.timestamp', 'desc')
  .limit(50);
```

## Development Scripts

```bash
# Start development server
npm start

# Database setup
npm run db:setup

# Run migrations
npm run migrate

# Check migration status
npm run migrate:status

# Rollback migrations
npm run migrate:rollback

# Run tests
npm test

# Performance tests
npm run test:performance
```

## Production Deployment

1. **Environment Configuration**
   ```bash
   export NODE_ENV=production
   export DB_NAME=podio_prod
   export DB_SSL=true
   ```

2. **Database Setup**
   ```bash
   # Set up production database
   npm run db:setup
   npm run migrate
   ```

3. **Security Considerations**
   - Use environment variables for sensitive data
   - Enable SSL for database connections
   - Use `podio_app` role for application connections
   - Restrict `podio_migrator` role to deployment processes

## Troubleshooting

### Common Issues

**Migration fails with permission error:**
```bash
# Ensure you're using the correct database role
export DB_USER=podio_migrator
npm run migrate
```

**Tests fail with connection error:**
```bash
# Ensure test database exists
./scripts/test_setup.sh
npm test
```

**Slow query performance:**
```bash
# Check index usage
npm run test:performance
# Review query patterns in PostgreSQL logs
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Run tests: `npm test`
4. Submit a pull request

## License

[Your License Here]