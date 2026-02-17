# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Planned
- Blockchain integration with Arbitrum or Base
- Mobile Money payment integration
- KYC verification system
- Admin dashboard
- Mobile application

## [0.1.0] - 2025-10-14

### Added
- Initial project setup with NestJS
- PostgreSQL database with Docker
- Redis caching setup
- Prisma ORM integration
- JWT authentication foundation
- User and Transaction models
- Basic validation pipeline
- Docker Compose configuration
- Development environment setup
- Project documentation structure

### Dependencies Installed
- @nestjs/common@^10.0.0
- @nestjs/config@^3.0.0
- @nestjs/jwt@^10.0.0
- @nestjs/passport@^10.0.0
- prisma@^5.0.0
- @prisma/client@^5.0.0
- passport@^0.6.0
- passport-jwt@^4.0.1
- bcrypt@^5.1.1
- class-validator@^0.14.0
- class-transformer@^0.5.1

### Infrastructure
- Docker Compose with PostgreSQL 15
- Redis 7 for caching
- pgAdmin for database management
- Prisma Studio for database visualization

### Documentation
- README.md
- SETUP.md
- DEPENDENCIES.md
- INSTALLATION_LOG.md
- CHANGELOG.md

---

**Legend:**
- `Added` - New features
- `Changed` - Changes in existing functionality
- `Deprecated` - Soon-to-be removed features
- `Removed` - Removed features
- `Fixed` - Bug fixes
- `Security` - Security fixes

## How to Use This Documentation System

### **When Adding a New Package:**

```bash
# Use the tracker script
./scripts/track-packages.sh

# Or manually:
# 1. Install package
npm install package-name

# 2. Update INSTALLATION_LOG.md
# Add entry with date, time, reason, result

# 3. Update DEPENDENCIES.md
# Add package details, purpose, usage

# 4. Update CHANGELOG.md
# Add to [Unreleased] → Dependencies Installed

# 5. Commit
git add .
git commit -m "Add package-name for [purpose]"
```