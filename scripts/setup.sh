#!/bin/bash

##############################################################################
# Recording Application - Database Setup Script
# Automates the initial setup process
##############################################################################

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}╔════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   Recording Application - Database Setup              ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════════════════════╝${NC}"
echo ""

# Check if .env exists
if [ ! -f .env ]; then
    echo -e "${YELLOW}⚠ .env file not found. Creating from .env.example...${NC}"
    cp .env.example .env
    echo -e "${GREEN}✓ Created .env file${NC}"
    echo -e "${YELLOW}⚠ Please edit .env with your database credentials before continuing${NC}"
    echo ""
    read -p "Press enter when ready to continue..."
fi

# Load environment variables
if [ -f .env ]; then
    export $(cat .env | grep -v '^#' | xargs)
fi

echo ""
echo -e "${BLUE}[1/6] Checking prerequisites...${NC}"

# Check Node.js
if ! command -v node &> /dev/null; then
    echo -e "${RED}✗ Node.js is not installed${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Node.js $(node --version)${NC}"

# Check npm
if ! command -v npm &> /dev/null; then
    echo -e "${RED}✗ npm is not installed${NC}"
    exit 1
fi
echo -e "${GREEN}✓ npm $(npm --version)${NC}"

# Check if Docker is available
DOCKER_AVAILABLE=false
if command -v docker &> /dev/null && command -v docker-compose &> /dev/null; then
    DOCKER_AVAILABLE=true
    echo -e "${GREEN}✓ Docker $(docker --version | cut -d' ' -f3)${NC}"
    echo -e "${GREEN}✓ Docker Compose $(docker-compose --version | cut -d' ' -f3)${NC}"
else
    echo -e "${YELLOW}⚠ Docker not found - will use local PostgreSQL${NC}"
fi

echo ""
echo -e "${BLUE}[2/6] Installing dependencies...${NC}"
npm install
echo -e "${GREEN}✓ Dependencies installed${NC}"

echo ""
echo -e "${BLUE}[3/6] Setting up database...${NC}"

# Ask user which setup method
if [ "$DOCKER_AVAILABLE" = true ]; then
    echo ""
    echo "Choose database setup method:"
    echo "  1) Docker (recommended for development)"
    echo "  2) Local PostgreSQL"
    read -p "Enter choice [1]: " setup_choice
    setup_choice=${setup_choice:-1}

    if [ "$setup_choice" = "1" ]; then
        echo ""
        echo -e "${YELLOW}Starting PostgreSQL with Docker...${NC}"
        docker-compose up -d postgres

        echo -e "${YELLOW}Waiting for PostgreSQL to be ready...${NC}"
        sleep 5

        # Wait for PostgreSQL to be healthy
        for i in {1..30}; do
            if docker-compose exec -T postgres pg_isready -U postgres &> /dev/null; then
                echo -e "${GREEN}✓ PostgreSQL is ready${NC}"
                break
            fi
            echo -n "."
            sleep 1
        done
        echo ""
    else
        echo ""
        echo -e "${YELLOW}Using local PostgreSQL...${NC}"

        # Check if psql is available
        if ! command -v psql &> /dev/null; then
            echo -e "${RED}✗ psql command not found. Please install PostgreSQL client tools.${NC}"
            exit 1
        fi

        echo -e "${YELLOW}Please run the following command manually:${NC}"
        echo -e "${BLUE}psql -U postgres -f init-db.sql${NC}"
        echo ""
        read -p "Press enter when done..."
    fi
else
    echo -e "${YELLOW}Docker not available. Using local PostgreSQL...${NC}"

    if ! command -v psql &> /dev/null; then
        echo -e "${RED}✗ psql command not found. Please install PostgreSQL client tools.${NC}"
        exit 1
    fi

    echo -e "${YELLOW}Please run the following command manually:${NC}"
    echo -e "${BLUE}psql -U postgres -f init-db.sql${NC}"
    echo ""
    read -p "Press enter when done..."
fi

echo ""
echo -e "${BLUE}[4/6] Running database migrations...${NC}"
npm run migrate:latest
echo -e "${GREEN}✓ Migrations completed${NC}"

echo ""
echo -e "${BLUE}[5/6] Seeding test data...${NC}"
read -p "Do you want to seed test data? (recommended for development) [Y/n]: " seed_choice
seed_choice=${seed_choice:-Y}

if [[ "$seed_choice" =~ ^[Yy]$ ]]; then
    npm run seed:run
    echo -e "${GREEN}✓ Test data seeded${NC}"
else
    echo -e "${YELLOW}⊘ Skipped seeding${NC}"
fi

echo ""
echo -e "${BLUE}[6/6] Verifying setup...${NC}"

# Test database connection
echo -e "${YELLOW}Testing database connection...${NC}"
if npm run migrate:status &> /dev/null; then
    echo -e "${GREEN}✓ Database connection successful${NC}"
else
    echo -e "${RED}✗ Database connection failed${NC}"
    echo -e "${YELLOW}Please check your .env configuration${NC}"
    exit 1
fi

echo ""
echo -e "${GREEN}╔════════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║   Setup Complete! 🎉                                   ║${NC}"
echo -e "${GREEN}╚════════════════════════════════════════════════════════╝${NC}"
echo ""

echo -e "${BLUE}Next steps:${NC}"
echo ""

if [ "$DOCKER_AVAILABLE" = true ] && [ "$setup_choice" = "1" ]; then
    echo -e "  1. Start the application:"
    echo -e "     ${YELLOW}docker-compose up -d app${NC}"
    echo ""
fi

echo -e "  2. Check database health:"
echo -e "     ${YELLOW}curl http://localhost:3000/api/health/db${NC}"
echo ""

echo -e "  3. Run integration tests:"
echo -e "     ${YELLOW}npm run test:integration${NC}"
echo ""

echo -e "  4. Setup automated backups:"
echo -e "     ${YELLOW}./scripts/setup-backup-cron.sh${NC}"
echo ""

echo -e "${BLUE}Documentation:${NC}"
echo -e "  • README.md - Setup and usage guide"
echo -e "  • docs/database.md - Architecture documentation"
echo -e "  • SETUP_COMPLETE.md - Implementation summary"
echo ""

echo -e "${BLUE}Useful commands:${NC}"
echo -e "  • ${YELLOW}npm run migrate:latest${NC} - Run migrations"
echo -e "  • ${YELLOW}npm run migrate:rollback${NC} - Rollback migrations"
echo -e "  • ${YELLOW}npm run db:reset${NC} - Reset database"
echo -e "  • ${YELLOW}npm run db:backup${NC} - Manual backup"
echo -e "  • ${YELLOW}npm start${NC} - Start application"
echo ""

echo -e "${GREEN}Happy coding! 🚀${NC}"
