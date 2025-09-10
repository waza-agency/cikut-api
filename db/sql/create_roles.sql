-- Create database roles with appropriate permissions

-- Application role for runtime operations
CREATE ROLE app_user WITH LOGIN PASSWORD 'app_password_change_me';

-- Migration role for schema changes
CREATE ROLE migration_user WITH LOGIN PASSWORD 'migration_password_change_me';

-- Read-only role for reporting/analytics
CREATE ROLE readonly_user WITH LOGIN PASSWORD 'readonly_password_change_me';

-- Grant database connection permissions
GRANT CONNECT ON DATABASE podio_express_dev TO app_user;
GRANT CONNECT ON DATABASE podio_express_dev TO migration_user;
GRANT CONNECT ON DATABASE podio_express_dev TO readonly_user;

-- Grant schema usage
GRANT USAGE ON SCHEMA public TO app_user;
GRANT USAGE ON SCHEMA public TO migration_user;
GRANT USAGE ON SCHEMA public TO readonly_user;

-- Application user permissions (CRUD operations on all tables)
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_user;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO app_user;

-- Set default privileges for future tables
ALTER DEFAULT PRIVILEGES IN SCHEMA public 
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO app_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public 
    GRANT USAGE, SELECT ON SEQUENCES TO app_user;

-- Migration user permissions (full DDL rights)
GRANT CREATE ON SCHEMA public TO migration_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO migration_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO migration_user;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public TO migration_user;

-- Set default privileges for migration user
ALTER DEFAULT PRIVILEGES IN SCHEMA public 
    GRANT ALL PRIVILEGES ON TABLES TO migration_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public 
    GRANT ALL PRIVILEGES ON SEQUENCES TO migration_user;

-- Read-only user permissions
GRANT SELECT ON ALL TABLES IN SCHEMA public TO readonly_user;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO readonly_user;

-- Set default privileges for read-only user
ALTER DEFAULT PRIVILEGES IN SCHEMA public 
    GRANT SELECT ON TABLES TO readonly_user;