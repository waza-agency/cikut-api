-- Database setup script for PostgreSQL roles and permissions
-- Run this as PostgreSQL superuser

-- Create database users/roles
DO $$
BEGIN
    -- Create application role for normal operations
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'podio_app') THEN
        CREATE ROLE podio_app WITH LOGIN PASSWORD 'app_secure_password';
    END IF;

    -- Create migration role for schema changes
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'podio_migrator') THEN
        CREATE ROLE podio_migrator WITH LOGIN PASSWORD 'migrator_secure_password';
    END IF;

    -- Create read-only role for reporting/analytics
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'podio_readonly') THEN
        CREATE ROLE podio_readonly WITH LOGIN PASSWORD 'readonly_secure_password';
    END IF;
END
$$;

-- Grant permissions to application role
GRANT CONNECT ON DATABASE podio_dev TO podio_app;
GRANT CONNECT ON DATABASE podio_staging TO podio_app;
GRANT CONNECT ON DATABASE podio_prod TO podio_app;

-- Grant schema usage
GRANT USAGE ON SCHEMA public TO podio_app;

-- Grant table permissions for application operations
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO podio_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL SEQUENCES IN SCHEMA public TO podio_app;

-- Grant permissions for future tables
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO podio_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, UPDATE ON SEQUENCES TO podio_app;

-- Grant permissions to migration role (full schema access)
GRANT CONNECT ON DATABASE podio_dev TO podio_migrator;
GRANT CONNECT ON DATABASE podio_staging TO podio_migrator;
GRANT CONNECT ON DATABASE podio_prod TO podio_migrator;

GRANT ALL PRIVILEGES ON SCHEMA public TO podio_migrator;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO podio_migrator;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO podio_migrator;

-- Grant permissions for future objects
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO podio_migrator;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO podio_migrator;

-- Grant permissions to read-only role
GRANT CONNECT ON DATABASE podio_dev TO podio_readonly;
GRANT CONNECT ON DATABASE podio_staging TO podio_readonly;
GRANT CONNECT ON DATABASE podio_prod TO podio_readonly;

GRANT USAGE ON SCHEMA public TO podio_readonly;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO podio_readonly;

-- Grant permissions for future tables
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO podio_readonly;

-- Create indexes for performance (if not already created by migrations)
-- These are additional performance indexes beyond what's in migrations

-- Additional composite indexes for complex queries
-- CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_feeds_user_timestamp 
--     ON feeds USING btree (social_account_id, timestamp DESC);

-- CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_social_accounts_platform_active 
--     ON social_accounts USING btree (platform, user_id) 
--     WHERE token_expires_at > NOW();

-- Partial index for active tokens
-- CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_social_accounts_active_tokens 
--     ON social_accounts USING btree (access_token) 
--     WHERE token_expires_at > NOW();

COMMENT ON ROLE podio_app IS 'Application role for normal database operations';
COMMENT ON ROLE podio_migrator IS 'Migration role for schema changes and deployments';
COMMENT ON ROLE podio_readonly IS 'Read-only role for reporting and analytics';