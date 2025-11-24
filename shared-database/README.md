# Shared Database

This folder contains the shared Prisma schema and generated client for the sGHS project. All backend services (admin, client) use this shared database schema.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Generate Prisma client:
```bash
npm run prisma:generate
```

The Prisma client will be generated to `prisma/generated/client/`.

## Usage in Backend Services

The backend services automatically link to this shared Prisma client via a symlink created by the `link-prisma-client.js` script.

### In your backend code:

```typescript
import { PrismaClient } from '@prisma/client';
// or
import { Prisma } from '@prisma/client';
```

The `@prisma/client` import will resolve to the shared client via the symlink.

## Available Scripts

- `npm run prisma:generate` - Generate Prisma client
- `npm run prisma:studio` - Open Prisma Studio
- `npm run prisma:migrate` - Create and apply a new migration
- `npm run prisma:migrate:deploy` - Deploy migrations (production)
- `npm run prisma:push` - Push schema changes to database (dev only)
- `npm run prisma:format` - Format the Prisma schema
- `npm run prisma:validate` - Validate the Prisma schema

## Database Connection

Set the `DATABASE_URL` environment variable in your `.env` file:

```
DATABASE_URL="postgresql://user:password@localhost:5432/sghs?schema=public"
```

## Schema Location

The Prisma schema is located at: `prisma/schema.prisma`

## Generated Client Location

The generated Prisma client is located at: `prisma/generated/client/`

This client is automatically linked to backend services via symlinks.

