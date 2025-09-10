# Podio Express - Social Media Aggregation Platform

A Node.js/Express application for aggregating and processing social media feeds with PostgreSQL database backend.

## Prerequisites

- Node.js (v14 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn

## Database Setup

### 1. Install PostgreSQL

Make sure PostgreSQL is installed and running on your system.

### 2. Create Database

```bash
createdb podio_express_dev
createdb podio_express_staging  # for staging environment
createdb podio_express_prod     # for production environment
```

### 3. Environment Configuration

Copy the example environment file and configure your database settings:

```bash
cp .env.example .env
```

Edit `.env` with your database credentials:

```env
# Database configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=podio_express_dev
DB_USER=postgres
DB_PASSWORD=your_password
DB_SSL=false

# Environment
NODE_ENV=development
```

### 4. Install Dependencies

```bash
npm install
```

### 5. Initialize Database

Run the complete database initialization (migrations + roles):

```bash
npm run db:init
```

Or run migrations manually:

```bash
npm run migrate
```

## Database Schema

The application uses the following tables:

- **users**: User account information
- **social_accounts**: Links users to social media platforms
- **algorithms**: Content processing algorithms
- **filters**: Content filtering rules
- **preferences**: User preferences for algorithms and filters  
- **feeds**: Social media content from connected accounts

See [Database Schema Documentation](docs/database_schema.md) for detailed information including ER diagrams.

## Migration Commands

```bash
# Run latest migrations
npm run migrate

# Rollback last migration
npm run migrate:rollback  

# Check migration status
npm run migrate:status

# Create new migration
npm run migrate:make migration_name
```

## Testing

### Run All Tests

```bash
npm test
```

### Run Migration Tests Only

```bash
npm run test:migrations
```

### Run with Coverage (90% target)

```bash
npm run test:coverage
```

## Database Features

### Connection Pooling
- **Development**: 2-20 connections
- **Staging**: 5-20 connections
- **Production**: 10-20 connections
- Connection timeout: 30 seconds

### Transaction Isolation
- Level: READ COMMITTED
- Ensures consistent reads while allowing concurrent writes

### Security Roles
1. **app_user**: Runtime application access
2. **migration_user**: Schema change permissions  
3. **readonly_user**: Read-only reporting access

### Indexes
- Username lookup: `idx_users_username`
- Feed timestamp queries: `idx_feeds_timestamp`
- Social account feeds: `idx_feeds_social_account_id`
- User platform uniqueness: `idx_social_accounts_user_platform`

### Foreign Key Constraints
- All foreign keys use `ON DELETE CASCADE`
- Maintains referential integrity
- Automatic cleanup of dependent records

## Development

### Start the Application

```bash
npm start
```

### Project Structure

```
├── app.js                 # Express application setup
├── knexfile.js           # Knex configuration for all environments
├── db/
│   ├── database.js       # Database connection module
│   ├── migrations/       # Database migration files
│   ├── seeds/           # Database seed files (optional)
│   └── sql/             # Raw SQL scripts (roles, permissions)
├── docs/
│   └── database_schema.md # Database documentation with ER diagrams
├── scripts/
│   └── init-db.js       # Database initialization script
└── test/
    ├── migrations/      # Migration tests
    └── setup.js        # Test configuration
```

## Environment Configuration

### Development
- Database: `podio_express_dev`
- Pool: 2-20 connections
- Debug logging enabled

### Staging  
- Database: Set via environment variables
- Pool: 5-20 connections
- SSL support available

### Production
- Database: Set via environment variables  
- Pool: 10-20 connections
- SSL support available
- Async stack traces disabled for performance

## Performance Considerations

- Connection pooling configured for each environment
- Proper indexing for common query patterns
- CASCADE deletes for data cleanup
- Transaction isolation for consistency
- Connection timeouts to prevent hanging connections

## Security

- Database roles with least privilege access
- Password hashing for user authentication
- SSL support for production environments
- Foreign key constraints for data integrity
- Environment-specific configurations