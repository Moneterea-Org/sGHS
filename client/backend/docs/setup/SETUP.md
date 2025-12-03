# Setup Guide

Complete guide to set up the sGHS development environment.

## Prerequisites

### Required Software
- **Node.js:** v20.x or higher
- **npm:** v10.x or higher
- **Docker:** v24.x or higher
- **Docker Compose:** v2.x or higher
- **Git:** Latest version

### Recommended Tools
- **VS Code:** Latest version
- **Postman:** For API testing
- **TablePlus/pgAdmin:** For database management

### Accounts Needed
- GitHub account
- Alchemy account (for blockchain)
- Paystack account (for payments)
<!-- - Smile Identity account (for KYC) -->

## Installation Steps

### Step 1: Clone Repository
```bash
git clone https://github.com/awaiting-org/sghs-backend.git
cd sghs-backend
```

### Step 2: Install Dependencies
```bash
npm install
```

**Installed packages:** See [DEPENDENCIES.md](../dependencies/DEPENDENCIES.md)

### Step 3: Start Docker Services
```bash
# Start PostgreSQL, Redis, and pgAdmin
docker compose up -d

# Verify services are running
docker compose ps
```

### Step 4: Configure Environment
```bash
# Copy example environment file
cp .env.example .env

# Edit .env with your values
nano .env
```

**Required environment variables:**
```
DATABASE_URL=postgresql://sghs_user:password@localhost:5432/sghs_development
JWT_SECRET=your-secret-key
ALCHEMY_API_KEY=your-alchemy-key
PAYSTACK_SECRET_KEY=your-paystack-key
```

### Step 5: Setup Database
```bash
# Initialize Prisma
npx prisma init

# Run migrations
npx prisma migrate dev

# (Optional) Seed database
npm run seed
```

### Step 6: Start Development Server
```bash
npm run start:dev
```

Server should start on http://localhost:3000

### Step 7: Verify Installation
```bash
# Test API
curl http://localhost:3000/health

# Open Prisma Studio
npx prisma studio

# Open API documentation
open http://localhost:3000/api/docs
```

## Verification Checklist

- [ ] Docker containers running
- [ ] Database connected
- [ ] API responding
- [ ] Prisma Studio accessible
- [ ] All environment variables set
- [ ] No errors in console

## Troubleshooting

### Issue: Docker not starting
**Solution:** Ensure Docker Desktop is running

### Issue: Database connection failed
**Solution:** Check DATABASE_URL in .env

### Issue: Port already in use
**Solution:** Stop conflicting service or change port