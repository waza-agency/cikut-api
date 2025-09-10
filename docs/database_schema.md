# Database Schema Documentation

## Overview

This document describes the PostgreSQL database schema for the Podio Express application. The schema is designed to handle social media aggregation, user preferences, and content filtering.

## Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ SOCIAL_ACCOUNTS : "has"
    USERS ||--o{ PREFERENCES : "configures"
    SOCIAL_ACCOUNTS ||--o{ FEEDS : "generates"
    ALGORITHMS ||--o{ PREFERENCES : "used_in"
    FILTERS ||--o{ PREFERENCES : "applied_in"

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
        string access_token
        string refresh_token
        timestamp token_expires_at
        json platform_data
        timestamp created_at
        timestamp updated_at
    }

    PREFERENCES {
        int id PK
        int user_id FK
        int algorithm_id FK
        int filter_id FK
        json settings
        timestamp created_at
        timestamp updated_at
    }

    FEEDS {
        int id PK
        int social_account_id FK
        text content
        timestamp timestamp
        string platform_post_id
        json metadata
        timestamp created_at
        timestamp updated_at
    }

    ALGORITHMS {
        int id PK
        text code
        string name
        text description
        timestamp created_at
        timestamp updated_at
    }

    FILTERS {
        int id PK
        string keyword
        enum action
        string name
        text description
        timestamp created_at
        timestamp updated_at
    }
```

## Table Descriptions

### USERS
Stores user account information and authentication data.

**Columns:**
- `id` (PRIMARY KEY): Auto-incrementing user identifier
- `username` (UNIQUE): User's chosen username (max 50 characters)
- `password_hash`: Encrypted password using secure hashing
- `created_at`, `updated_at`: Automatic timestamps

**Indexes:**
- `idx_users_username`: Optimizes username lookups for authentication

### SOCIAL_ACCOUNTS
Links users to their social media platform accounts.

**Columns:**
- `id` (PRIMARY KEY): Auto-incrementing identifier
- `user_id` (FOREIGN KEY): References USERS.id with CASCADE delete
- `platform`: Enum supporting twitter, facebook, instagram, linkedin, tiktok
- `access_token`: OAuth access token (max 500 characters)
- `refresh_token`: OAuth refresh token for token renewal
- `token_expires_at`: Token expiration timestamp
- `platform_data`: JSON field for platform-specific metadata
- `created_at`, `updated_at`: Automatic timestamps

**Indexes:**
- `idx_social_accounts_user_platform`: Composite index for efficient user/platform queries

**Constraints:**
- Foreign key to USERS with ON DELETE CASCADE

### PREFERENCES
Stores user preferences for content algorithms and filtering.

**Columns:**
- `id` (PRIMARY KEY): Auto-incrementing identifier
- `user_id` (FOREIGN KEY): References USERS.id with CASCADE delete
- `algorithm_id` (FOREIGN KEY): References ALGORITHMS.id with SET NULL delete
- `filter_id` (FOREIGN KEY): References FILTERS.id with SET NULL delete
- `settings`: JSON field for custom preference settings
- `created_at`, `updated_at`: Automatic timestamps

**Indexes:**
- `idx_preferences_user_id`: Optimizes user preference lookups

**Constraints:**
- Foreign key to USERS with ON DELETE CASCADE
- Foreign key to ALGORITHMS with ON DELETE SET NULL
- Foreign key to FILTERS with ON DELETE SET NULL

### FEEDS
Stores social media content retrieved from connected accounts.

**Columns:**
- `id` (PRIMARY KEY): Auto-incrementing identifier
- `social_account_id` (FOREIGN KEY): References SOCIAL_ACCOUNTS.id with CASCADE delete
- `content`: Full text content of the social media post
- `timestamp`: When the post was created (defaults to current time)
- `platform_post_id`: Original post ID from the platform
- `metadata`: JSON field for additional post metadata
- `created_at`, `updated_at`: Automatic timestamps

**Indexes:**
- `idx_feeds_timestamp`: Optimizes chronological queries
- `idx_feeds_social_account_id`: Optimizes queries by social account
- `idx_feeds_account_timestamp`: Composite index for efficient feed retrieval

**Constraints:**
- Foreign key to SOCIAL_ACCOUNTS with ON DELETE CASCADE

### ALGORITHMS
Stores content filtering and recommendation algorithms.

**Columns:**
- `id` (PRIMARY KEY): Auto-incrementing identifier
- `code`: Full algorithm implementation code
- `name`: Human-readable algorithm name
- `description`: Algorithm description and usage notes
- `created_at`, `updated_at`: Automatic timestamps

### FILTERS
Defines content filtering rules based on keywords and actions.

**Columns:**
- `id` (PRIMARY KEY): Auto-incrementing identifier
- `keyword`: Filter keyword to match against content
- `action`: Enum action (include, exclude, boost, diminish)
- `name`: Human-readable filter name
- `description`: Filter description and usage notes
- `created_at`, `updated_at`: Automatic timestamps

**Indexes:**
- `idx_filters_keyword`: Optimizes keyword-based filtering queries

## Database Configuration

### Connection Pooling
- **Development**: 2-20 connections
- **Staging**: 5-20 connections  
- **Production**: 10-20 connections
- **Timeouts**: 60s acquire, 30s create, 30s idle

### Transaction Isolation
- **Level**: READ COMMITTED
- **Applied**: Globally for all connections

### Security Roles
- **podio_app**: Application operations (CRUD on all tables)
- **podio_migrator**: Schema changes and migrations
- **podio_readonly**: Read-only access for analytics

## Performance Considerations

### Query Patterns
1. **User Authentication**: `username` index supports fast login
2. **Feed Retrieval**: Composite indexes optimize chronological feed queries
3. **Content Filtering**: `keyword` index enables efficient filter matching
4. **Account Management**: User/platform composite index supports account queries

### Scaling Recommendations
1. Consider partitioning FEEDS table by timestamp for large datasets
2. Implement read replicas for analytics queries using readonly role
3. Monitor and optimize slow queries using PostgreSQL query statistics
4. Consider connection pooling at application level for high concurrency

## Migration Strategy

The schema is implemented using Knex.js migrations:
- **Migration file**: `migrations/YYYYMMDDHHMMSS_create_initial_schema.js`
- **Rollback support**: Complete down migration removes all tables
- **Environment support**: Development, staging, production configurations

## Testing

See `tests/migrations/` for comprehensive migration testing including:
- Forward migrations
- Rollback testing
- Data integrity verification
- Performance benchmarking