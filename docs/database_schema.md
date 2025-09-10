# Database Schema Documentation

## Overview
This document describes the database schema for the Podio Express social media aggregation platform.

## Entity Relationship Diagram

```mermaid
erDiagram
    USERS {
        int id PK
        string username UK
        string password_hash
        timestamp created_at
        timestamp updated_at
    }
    
    SOCIAL_ACCOUNTS {
        int id PK
        int user_id FK
        enum platform
        text access_token
        timestamp created_at
        timestamp updated_at
    }
    
    ALGORITHMS {
        int id PK
        text code
        timestamp created_at
        timestamp updated_at
    }
    
    FILTERS {
        int id PK
        string keyword
        enum action
        timestamp created_at
        timestamp updated_at
    }
    
    PREFERENCES {
        int id PK
        int user_id FK
        int algorithm_id FK
        int filter_id FK
        timestamp created_at
        timestamp updated_at
    }
    
    FEEDS {
        int id PK
        int social_account_id FK
        text content
        timestamp timestamp
        timestamp created_at
        timestamp updated_at
    }
    
    USERS ||--o{ SOCIAL_ACCOUNTS : "has many"
    USERS ||--o{ PREFERENCES : "has many"
    SOCIAL_ACCOUNTS ||--o{ FEEDS : "generates"
    ALGORITHMS ||--o{ PREFERENCES : "used in"
    FILTERS ||--o{ PREFERENCES : "applied in"
```

## Tables

### USERS
Primary table storing user account information.

**Columns:**
- `id` (INTEGER, PRIMARY KEY): Auto-incrementing user identifier
- `username` (VARCHAR(50), UNIQUE, NOT NULL): Unique username for login
- `password_hash` (VARCHAR(255), NOT NULL): Hashed password for authentication
- `created_at` (TIMESTAMP): Record creation timestamp
- `updated_at` (TIMESTAMP): Record last update timestamp

**Indexes:**
- `idx_users_username`: Index on username for fast user lookup

### SOCIAL_ACCOUNTS
Links users to their social media platforms and stores access tokens.

**Columns:**
- `id` (INTEGER, PRIMARY KEY): Auto-incrementing social account identifier
- `user_id` (INTEGER, FOREIGN KEY): Reference to users.id
- `platform` (ENUM): Social media platform ('twitter', 'facebook', 'instagram', 'linkedin', 'tiktok')
- `access_token` (TEXT): OAuth access token for API access
- `created_at` (TIMESTAMP): Record creation timestamp
- `updated_at` (TIMESTAMP): Record last update timestamp

**Foreign Keys:**
- `user_id` REFERENCES `users(id)` ON DELETE CASCADE

**Indexes:**
- `idx_social_accounts_user_platform`: Unique index on (user_id, platform)
- `idx_social_accounts_user_id`: Index on user_id for user's social accounts lookup

### ALGORITHMS
Stores algorithm code for content processing and recommendation.

**Columns:**
- `id` (INTEGER, PRIMARY KEY): Auto-incrementing algorithm identifier
- `code` (TEXT, NOT NULL): Algorithm implementation code
- `created_at` (TIMESTAMP): Record creation timestamp
- `updated_at` (TIMESTAMP): Record last update timestamp

### FILTERS
Defines content filtering rules with keywords and actions.

**Columns:**
- `id` (INTEGER, PRIMARY KEY): Auto-incrementing filter identifier
- `keyword` (VARCHAR(100), NOT NULL): Keyword to filter on
- `action` (ENUM, NOT NULL): Filter action ('include', 'exclude', 'highlight')
- `created_at` (TIMESTAMP): Record creation timestamp
- `updated_at` (TIMESTAMP): Record last update timestamp

**Indexes:**
- `idx_filters_keyword`: Index on keyword for fast filter lookup

### PREFERENCES
Links users to their preferred algorithms and filters.

**Columns:**
- `id` (INTEGER, PRIMARY KEY): Auto-incrementing preference identifier
- `user_id` (INTEGER, FOREIGN KEY): Reference to users.id
- `algorithm_id` (INTEGER, FOREIGN KEY): Reference to algorithms.id
- `filter_id` (INTEGER, FOREIGN KEY): Reference to filters.id
- `created_at` (TIMESTAMP): Record creation timestamp
- `updated_at` (TIMESTAMP): Record last update timestamp

**Foreign Keys:**
- `user_id` REFERENCES `users(id)` ON DELETE CASCADE
- `algorithm_id` REFERENCES `algorithms(id)` ON DELETE CASCADE
- `filter_id` REFERENCES `filters(id)` ON DELETE CASCADE

**Indexes:**
- `idx_preferences_user_id`: Index on user_id
- `idx_preferences_algorithm_id`: Index on algorithm_id
- `idx_preferences_filter_id`: Index on filter_id

### FEEDS
Stores social media content fetched from connected accounts.

**Columns:**
- `id` (INTEGER, PRIMARY KEY): Auto-incrementing feed identifier
- `social_account_id` (INTEGER, FOREIGN KEY): Reference to social_accounts.id
- `content` (TEXT, NOT NULL): Social media post content
- `timestamp` (TIMESTAMP, NOT NULL): When the content was originally posted
- `created_at` (TIMESTAMP): Record creation timestamp
- `updated_at` (TIMESTAMP): Record last update timestamp

**Foreign Keys:**
- `social_account_id` REFERENCES `social_accounts(id)` ON DELETE CASCADE

**Indexes:**
- `idx_feeds_social_account_id`: Index on social_account_id
- `idx_feeds_timestamp`: Index on timestamp for chronological queries
- `idx_feeds_social_account_timestamp`: Composite index for efficient feed retrieval

## Database Configuration

### Connection Pooling
- **Development**: 2-20 connections
- **Staging**: 5-20 connections  
- **Production**: 10-20 connections
- **Timeout Settings**: 30s acquire, 30s create, 5s destroy, 30s idle

### Transaction Isolation
- **Level**: READ COMMITTED
- **Purpose**: Ensures consistent reads while allowing concurrent writes

### Security Roles

1. **app_user**: Runtime application access with CRUD permissions
2. **migration_user**: Full DDL rights for schema changes
3. **readonly_user**: Read-only access for reporting and analytics

## Migration Commands

```bash
# Run migrations
npx knex migrate:latest

# Rollback last migration
npx knex migrate:rollback

# Check migration status
npx knex migrate:status

# Create new migration
npx knex migrate:make migration_name
```