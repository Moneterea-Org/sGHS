# Project Dependencies

Complete list of all dependencies used in the sGHS project backend with their purposes.

## Production Dependencies

### Core Framework
```json
{
  "@nestjs/common": "^10.0.0",
  "@nestjs/core": "^10.0.0",
  "@nestjs/platform-express": "^10.0.0"
}
```
**Purpose:** Core NestJS framework for building the backend API

**Installation Date:** 2025-10-14
**Installed By:** Project initialization
**Documentation:** https://docs.nestjs.com/

---

### Configuration & Environment
```json
{
  "@nestjs/config": "^3.0.0"
}
```
**Purpose:** Manage environment variables and configuration
**Installation Date:** 2025-10-14
**Why Added:** Centralized configuration management for different environments
**Usage:** Load .env files, validate environment variables
**Documentation:** https://docs.nestjs.com/techniques/configuration

---

### Database & ORM
```json
{
  "prisma": "^5.0.0",
  "@prisma/client": "^5.0.0"
}
```
**Purpose:** 
- `prisma`: Database toolkit and migration tool
- `@prisma/client`: Auto-generated type-safe database client

**Installation Date:** 2025-10-14
**Why Added:** Type-safe database access with PostgreSQL
**Usage:** Database queries, migrations, schema management
**Documentation:** https://www.prisma.io/docs/

**Key Features Used:**
- Type-safe queries
- Automatic migrations
- Database introspection
- Prisma Studio (GUI)

---

### Authentication & Security
```json
{
  "@nestjs/jwt": "^10.0.0",
  "@nestjs/passport": "^10.0.0",
  "passport": "^0.6.0",
  "passport-jwt": "^4.0.1",
  "bcrypt": "^5.1.1"
}
```

**Purpose:**
- `@nestjs/jwt`: JWT token generation and validation
- `@nestjs/passport`: NestJS integration for Passport.js
- `passport`: Authentication middleware
- `passport-jwt`: JWT authentication strategy
- `bcrypt`: Password hashing

**Installation Date:** 2025-10-14
**Why Added:** Secure user authentication and password management
**Usage:** 
- User login/registration
- JWT token management
- Password hashing for security
- Protected routes

**Security Notes:**
- bcrypt rounds: 10 (configurable)
- JWT expiry: 15 minutes (access token)
- Refresh token expiry: 7 days

---

### Validation
```json
{
  "class-validator": "^0.14.0",
  "class-transformer": "^0.5.1"
}
```

**Purpose:**
- `class-validator`: Validate incoming request DTOs
- `class-transformer`: Transform plain objects to class instances

**Installation Date:** 2025-10-14
**Why Added:** Input validation and data transformation
**Usage:** Validate API request bodies, query parameters, headers

**Example:**
```typescript
class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @IsEmail()
  email: string;

  @IsPhoneNumber('GH')
  phoneNumber: string;
}
```

---

## Development Dependencies

### TypeScript & Types
```json
{
  "@types/passport-jwt": "^4.0.0",
  "@types/bcrypt": "^5.0.0",
  "@types/node": "^20.0.0",
  "typescript": "^5.0.0"
}
```
**Purpose:** TypeScript type definitions for better IDE support
**Installation Date:** 2025-10-14
**Why Added:** Type safety and autocomplete in development

---

### Prisma CLI
```json
{
  "prisma": "^5.0.0"
}
```
**Purpose:** Prisma CLI tools for migrations and database management
**Installation Date:** 2025-10-14
**Commands Used:**
- `npx prisma migrate dev` - Create and apply migrations
- `npx prisma generate` - Generate Prisma Client
- `npx prisma studio` - Open database GUI

---

## Dependency Tracking Table

| Package | Version | Category | Size | Last Updated | Status |
|---------|---------|----------|------|--------------|--------|
| @nestjs/common | ^10.0.0 | Framework | ~500KB | 2025-10-14 | ✅ Active |
| @nestjs/core | ^10.0.0 | Framework | ~300KB | 2025-10-14 | ✅ Active |
| @nestjs/config | ^3.0.0 | Configuration | ~50KB | 2025-10-14 | ✅ Active |
| @nestjs/jwt | ^10.0.0 | Authentication | ~30KB | 2025-10-14 | ✅ Active |
| @nestjs/passport | ^10.0.0 | Authentication | ~20KB | 2025-10-14 | ✅ Active |
| prisma | ^5.0.0 | Database | ~50MB | 2025-10-14 | ✅ Active |
| @prisma/client | ^5.0.0 | Database | ~20MB | 2025-10-14 | ✅ Active |
| passport | ^0.6.0 | Authentication | ~100KB | 2025-10-14 | ✅ Active |
| passport-jwt | ^4.0.1 | Authentication | ~15KB | 2025-10-14 | ✅ Active |
| bcrypt | ^5.1.1 | Security | ~500KB | 2025-10-14 | ✅ Active |
| class-validator | ^0.14.0 | Validation | ~200KB | 2025-10-14 | ✅ Active |
| class-transformer | ^0.5.1 | Validation | ~100KB | 2025-10-14 | ✅ Active |

---

## Upcoming Dependencies

### Planned Additions

**Blockchain Integration:**
```bash
npm install ethers@^6.8.0
# Purpose: Interact with Polygon blockchain and smart contracts
```

**Payment Processing:**
```bash
npm install axios
# Purpose: HTTP client for Paystack/Flutterwave API calls
```

**Queue Management:**
```bash
npm install @nestjs/bull bull
npm install @types/bull -D
# Purpose: Background job processing for transactions
```

**Cache Management:**
```bash
npm install @nestjs/cache-manager cache-manager
npm install cache-manager-redis-store
# Purpose: Redis caching for performance
```

**Rate Limiting:**
```bash
npm install @nestjs/throttler
# Purpose: API rate limiting for security
```

**Monitoring & Logging:**
```bash
npm install @nestjs/winston winston
# Purpose: Advanced logging
```

**Testing:**
```bash
npm install @nestjs/testing jest supertest -D
npm install @types/jest @types/supertest -D
# Purpose: Unit and integration testing
```

---

## Installation History

### 2025-10-14 - Initial Setup

**Installed:**
```bash
# Core Dependencies
npm install @nestjs/common @nestjs/core @nestjs/platform-express

# Configuration
npm install @nestjs/config

# Database
npm install prisma @prisma/client

# Authentication
npm install @nestjs/jwt @nestjs/passport passport passport-jwt bcrypt

# Validation
npm install class-validator class-transformer

# Dev Dependencies
npm install -D @types/passport-jwt @types/bcrypt prisma @types/node typescript
```

**Reason:** Initial project setup for authentication and database access

**Installed By:** Sahabia Yakubu

**Issues Encountered:** None

---

## Dependency Analysis

### Security Considerations
- All dependencies from trusted sources (npm registry)
- Regular security audits with `npm audit`
- Automated updates with Dependabot (planned)

---

## Additional Resources

### Dependency Documentation
- [NestJS Docs](https://docs.nestjs.com/)
- [Prisma Docs](https://www.prisma.io/docs/)
- [Passport.js Docs](http://www.passportjs.org/)
- [class-validator Docs](https://github.com/typestack/class-validator)

### Version Management
- **Strategy:** Semantic Versioning (semver)
- **Update Policy:** Minor updates monthly, major updates quarterly
- **Testing:** All updates tested in staging before production

---

## Important Notes

### Deprecated Dependencies
None currently

### Alternative Considered
- **TypeORM vs Prisma:** Chose Prisma for type safety
- **Express vs Fastify:** Using Express (NestJS default)
- **JWT vs Sessions:** JWT for stateless API
```