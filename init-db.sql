-- Initialize PostgreSQL 14+ database for recording application
-- This script should be run as a PostgreSQL superuser

-- Create database with UTF-8 encoding
CREATE DATABASE recording_app_db
    WITH
    ENCODING = 'UTF8'
    LC_COLLATE = 'en_US.UTF-8'
    LC_CTYPE = 'en_US.UTF-8'
    TEMPLATE = template0;

-- Connect to the new database
\c recording_app_db

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Create database roles
-- app_user: CRUD permissions for application runtime
CREATE ROLE app_user WITH LOGIN PASSWORD 'changeme_app_password';
GRANT CONNECT ON DATABASE recording_app_db TO app_user;

-- migration_user: DDL permissions for schema migrations
CREATE ROLE migration_user WITH LOGIN PASSWORD 'changeme_migration_password';
GRANT CONNECT ON DATABASE recording_app_db TO migration_user;
GRANT CREATE ON DATABASE recording_app_db TO migration_user;

-- Create schema
CREATE SCHEMA IF NOT EXISTS public;

-- Grant schema permissions
GRANT USAGE ON SCHEMA public TO app_user;
GRANT USAGE, CREATE ON SCHEMA public TO migration_user;

-- Grant default privileges for future tables
ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO app_user;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT SELECT ON SEQUENCES TO app_user;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT ALL ON TABLES TO migration_user;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT ALL ON SEQUENCES TO migration_user;

-- Set search path
ALTER DATABASE recording_app_db SET search_path TO public;

COMMENT ON DATABASE recording_app_db IS 'Recording application database with continuous recording data support';
COMMENT ON ROLE app_user IS 'Application runtime role with CRUD permissions';
COMMENT ON ROLE migration_user IS 'Migration role with DDL permissions';
