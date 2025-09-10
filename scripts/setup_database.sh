#!/bin/bash

# Database setup script for PostgreSQL
# This script sets up databases and roles for different environments

set -e

# Default values
DB_HOST=${DB_HOST:-localhost}
DB_PORT=${DB_PORT:-5432}
POSTGRES_USER=${POSTGRES_USER:-postgres}

echo "Setting up PostgreSQL databases and roles..."

# Function to create database if it doesn't exist
create_database() {
    local db_name=$1
    echo "Creating database: $db_name"
    
    # Check if database exists
    if psql -h "$DB_HOST" -p "$DB_PORT" -U "$POSTGRES_USER" -lqt | cut -d \| -f 1 | grep -qw "$db_name"; then
        echo "Database $db_name already exists"
    else
        createdb -h "$DB_HOST" -p "$DB_PORT" -U "$POSTGRES_USER" "$db_name"
        echo "Database $db_name created successfully"
    fi
}

# Create databases for different environments
create_database "podio_dev"
create_database "podio_staging"
create_database "podio_prod"

# Set up roles and permissions
echo "Setting up database roles and permissions..."
psql -h "$DB_HOST" -p "$DB_PORT" -U "$POSTGRES_USER" -d "podio_dev" -f "scripts/sql/setup_roles.sql"

echo "Database setup completed successfully!"
echo ""
echo "Created databases:"
echo "  - podio_dev (development)"
echo "  - podio_staging (staging)"
echo "  - podio_prod (production)"
echo ""
echo "Created roles:"
echo "  - podio_app (application operations)"
echo "  - podio_migrator (schema migrations)"
echo "  - podio_readonly (read-only access)"
echo ""
echo "Next steps:"
echo "1. Update your .env file with appropriate database credentials"
echo "2. Run migrations: npm run migrate"
echo "3. Optionally run seeds: npm run seed"