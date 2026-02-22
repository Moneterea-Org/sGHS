# sGHS - Stablecoin Ghana Cedis (Backend)

A blockchain-based stablecoin pegged 1:1 to the Ghana Cedi (GHS), built on Ethereum L2 networks.

## Project Overview

sGHS is a financial infrastructure project that enables users to:
- Buy sGHS tokens using Ghana Cedis (GHS) via banks and Mobile Money (MTN, Vodafone, AirtelTigo)
- Send sGHS to other users instantly
- Sell sGHS back to GHS
- Merchant payments with sGHS
- Admin dashboard for operations

## Tech Stack

### Backend
- **Framework:** NestJS (TypeScript)
- **Database:** PostgreSQL 18
- **Cache:** Redis 7
- **ORM:** Prisma
- **Blockchain:** Ethereum L2

## Documentation

- [Setup Guide](./docs/setup/SETUP.md)
- [Architecture](./docs/architecture/ARCHITECTURE.md)
- [API Documentation](./docs/api/API.md)
- [Dependencies](./docs/dependencies/DEPENDENCIES.md)
- [Development Guide](./docs/development/DEVELOPMENT.md)
- [Deployment Guide](./docs/deployment/DEPLOYMENT.md)
- [Changelog](./docs/changelog/CHANGELOG.md)

## Quick Start

### Prerequisites
- Node.js 20+
- Docker & Docker Compose
- npm or yarn

### Installation

```bash
# Clone repository
git clone https://github.com/{awaiting-org-name}/sghs-backend.git
cd sghs-backend

# Install dependencies
npm install

# Start Docker services
docker compose up -d

# Setup environment
cp .env.example .env # Edit .env with your values

# Run migrations
npx prisma migrate dev

# Start development server
npm run start:dev
```

## License

Proprietary - All Rights Reserved

## Links

- [API Documentation](http://localhost:3000/api/docs)
- [Prisma Studio](http://localhost:5555)
- [pgAdmin](http://localhost:5050)