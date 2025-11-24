# Adding a New Backend Service

This guide explains how to integrate a new backend service with the shared database.

## 📋 Prerequisites

- New backend service folder (e.g., `client/backend/`)
- Node.js and npm installed
- Access to the shared database

## 🚀 Integration Steps

### Step 1: Install Dependencies

Add `@prisma/client` to your backend's `package.json`:

```json
{
  "dependencies": {
    "@prisma/client": "^6.19.0"
  }
}
```

**Note**: The version should match or be compatible with `shared-database/package.json`.

### Step 2: Create Link Script

Create `scripts/link-prisma-client.js` in your backend:

```javascript
#!/usr/bin/env node

/**
 * Script to link the shared Prisma client from shared-database to backend
 * This creates a symlink so the backend can use the shared Prisma client
 */

const fs = require('fs');
const path = require('path');

const backendRoot = path.resolve(__dirname, '..');
const sharedDbRoot = path.resolve(backendRoot, '../../shared-database');
const sharedClientPath = path.join(sharedDbRoot, 'prisma', 'generated', 'client');
const backendClientPath = path.join(backendRoot, 'node_modules', '@prisma', 'client');

// Check if shared client exists
if (!fs.existsSync(sharedClientPath)) {
  console.error('❌ Shared Prisma client not found. Please run: cd ../../shared-database && npm run prisma:generate');
  process.exit(1);
}

// Remove existing @prisma/client if it exists
if (fs.existsSync(backendClientPath)) {
  try {
    const stats = fs.lstatSync(backendClientPath);
    if (stats.isSymbolicLink()) {
      fs.unlinkSync(backendClientPath);
      console.log('🗑️  Removed existing symlink');
    } else {
      fs.rmSync(backendClientPath, { recursive: true, force: true });
      console.log('🗑️  Removed existing @prisma/client directory');
    }
  } catch (error) {
    console.warn('⚠️  Could not remove existing @prisma/client:', error.message);
  }
}

// Ensure parent directory exists
const parentDir = path.dirname(backendClientPath);
if (!fs.existsSync(parentDir)) {
  fs.mkdirSync(parentDir, { recursive: true });
}

// Create symlink
try {
  const absoluteSharedPath = path.resolve(sharedClientPath);
  fs.symlinkSync(absoluteSharedPath, backendClientPath, 'dir');
  console.log('✅ Successfully linked shared Prisma client');
  console.log(`   ${backendClientPath} -> ${absoluteSharedPath}`);
} catch (error) {
  console.error('❌ Failed to create symlink:', error.message);
  process.exit(1);
}
```

Make it executable:

```bash
chmod +x scripts/link-prisma-client.js
```

### Step 3: Update package.json Scripts

Add these scripts to your backend's `package.json`:

```json
{
  "scripts": {
    "prisma:link": "node scripts/link-prisma-client.js",
    "prisma:generate": "cd ../../shared-database && npm run prisma:generate && cd - && npm run prisma:link",
    "prisma:studio": "cd ../../shared-database && npm run prisma:studio",
    "prisma:push": "cd ../../shared-database && npm run prisma:push && cd - && npm run prisma:link",
    "prisma:migrate": "cd ../../shared-database && npm run prisma:migrate && cd - && npm run prisma:link",
    "postinstall": "npm run prisma:link"
  }
}
```

### Step 4: Create Prisma Service

Create `src/prisma/prisma.service.ts`:

```typescript
import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  async onModuleInit() {
    await this.$connect();
    console.log('Prisma connected to database');
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
```

### Step 5: Create Prisma Module

Create `src/prisma/prisma.module.ts`:

```typescript
import { Module, Global } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Global() // Makes it available everywhere
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
```

### Step 6: Import Prisma Module

Add to your main app module (`src/app.module.ts`):

```typescript
import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
// ... other imports

@Module({
  imports: [
    PrismaModule, // Add this
    // ... other modules
  ],
})
export class AppModule {}
```

### Step 7: Link the Client

Run the link script:

```bash
npm install  # Installs dependencies and runs postinstall
# Or manually:
npm run prisma:link
```

**Expected Output:**

```
✅ Successfully linked shared Prisma client
   /path/to/your/backend/node_modules/@prisma/client -> /path/to/shared-database/prisma/generated/client
```

### Step 8: Verify Setup

Test that everything works:

```typescript
// In any service
import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';

@Injectable()
export class TestService {
  constructor(private prisma: PrismaService) {}

  async testConnection() {
    // This should work without errors
    const count = await this.prisma.user.count();
    return { count };
  }
}
```

Run TypeScript check:

```bash
npx tsc --noEmit
```

Should not show errors about `@prisma/client`.

## ✅ Verification Checklist

- [ ] `@prisma/client` in `package.json` dependencies
- [ ] `link-prisma-client.js` script created and executable
- [ ] Prisma scripts added to `package.json`
- [ ] `PrismaService` created
- [ ] `PrismaModule` created and marked as `@Global()`
- [ ] `PrismaModule` imported in `AppModule`
- [ ] Symlink created successfully
- [ ] TypeScript can resolve `@prisma/client` types
- [ ] Backend can connect to database

## 🎯 Usage Examples

### Basic Query

```typescript
import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';

@Injectable()
export class UserService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.user.findMany();
  }
}
```

### With Relations

```typescript
async findUserWithWallet(id: string) {
  return this.prisma.user.findUnique({
    where: { id },
    include: {
      wallet: true,
      transactions: {
        take: 10,
        orderBy: { createdAt: 'desc' },
      },
    },
  });
}
```

### Transactions

```typescript
async createUserWithWallet(data: CreateUserDto) {
  return this.prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: data.email,
        password: data.password,
      },
    });

    await tx.wallet.create({
      data: {
        userId: user.id,
        address: generateAddress(),
      },
    });

    return user;
  });
}
```

## 🔧 Customization

### Custom Prisma Client Configuration

If you need custom configuration:

```typescript
@Injectable()
export class PrismaService extends PrismaClient {
  constructor() {
    super({
      log: ['query', 'info', 'warn', 'error'],
      // Other options
    });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
```

### Environment-Specific Settings

```typescript
@Injectable()
export class PrismaService extends PrismaClient {
  constructor(private config: ConfigService) {
    super({
      datasources: {
        db: {
          url: config.get('DATABASE_URL'),
        },
      },
    });
  }
}
```

## 🚨 Common Issues

### Symlink Path Issues

If your backend is in a different location, adjust the path in `link-prisma-client.js`:

```javascript
// For backend at: project/backend/
const sharedDbRoot = path.resolve(backendRoot, '../../shared-database');

// For backend at: project/services/backend/
const sharedDbRoot = path.resolve(backendRoot, '../../../shared-database');
```

### TypeScript Path Resolution

If TypeScript can't resolve types, check `tsconfig.json`:

```json
{
  "compilerOptions": {
    "moduleResolution": "node",
    "baseUrl": "./",
    // ...
  }
}
```

## 📚 Next Steps

- Read the [Usage Guide](./usage.md) for best practices
- Check the [Troubleshooting Guide](./troubleshooting.md) if you encounter issues
- Review the [Architecture Overview](./architecture.md) to understand the system
