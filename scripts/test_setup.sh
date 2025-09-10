#!/bin/bash

# Test database setup script
set -e

echo "Setting up test database..."

# Database configuration
DB_HOST=${DB_HOST:-localhost}
DB_PORT=${DB_PORT:-5432}
POSTGRES_USER=${POSTGRES_USER:-postgres}
TEST_DB_NAME="podio_test"

# Create test database if it doesn't exist
echo "Creating test database: $TEST_DB_NAME"
if psql -h "$DB_HOST" -p "$DB_PORT" -U "$POSTGRES_USER" -lqt | cut -d \| -f 1 | grep -qw "$TEST_DB_NAME"; then
    echo "Test database $TEST_DB_NAME already exists"
else
    createdb -h "$DB_HOST" -p "$DB_PORT" -U "$POSTGRES_USER" "$TEST_DB_NAME"
    echo "Test database $TEST_DB_NAME created successfully"
fi

# Set up test environment variables
export NODE_ENV=test
export DB_NAME=$TEST_DB_NAME

echo "Test database setup completed!"
echo "Run tests with: npm test"