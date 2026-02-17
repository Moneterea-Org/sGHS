# Usage Guide

This guide explains how to use the shared Prisma database in your backend services.

## 📦 Basic Usage

### Importing Prisma Client

```typescript
import { PrismaClient } from '@prisma/client';
```

This import works exactly as it would with a standard Prisma setup. The symlink ensures it resolves to the shared client.

### Creating a Prisma Service

In NestJS, create a service that extends `PrismaClient`:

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
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
```

### Using in Your Services

```typescript
import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Injectable()
export class UserService {
  constructor(private prisma: PrismaService) {}

  async findUser(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
    });
  }
}
```

## 🔤 Type Imports

### Prisma Types

```typescript
import { Prisma } from '@prisma/client';

// Use Prisma types for queries
const userWithPosts: Prisma.UserGetPayload<{
  include: { posts: true }
}> = await prisma.user.findUnique({
  where: { id },
  include: { posts: true },
});
```

### Model Types

```typescript
import { User, Staff, Transaction } from '@prisma/client';

function processUser(user: User) {
  // Type-safe user object
}
```

### Enum Types

```typescript
import { UserStatus, TransactionStatus, KycStatus } from '@prisma/client';

const status: UserStatus = UserStatus.ACTIVE;
```

## 🔢 Decimal Type

For handling Prisma Decimal fields:

```typescript
import { Decimal } from '@prisma/client/runtime/library';

const amount = new Decimal('100.50');
const total = amount.plus(new Decimal('50.25'));
```

**Important**: Use `@prisma/client/runtime/library`, not `@prisma/client/runtime/binary`.

## 📝 Common Patterns

### Include Relations

```typescript
const user = await prisma.user.findUnique({
  where: { id },
  include: {
    wallet: true,
    transactions: {
      take: 10,
      orderBy: { createdAt: 'desc' },
    },
  },
});
```

### Select Specific Fields

```typescript
const user = await prisma.user.findUnique({
  where: { id },
  select: {
    id: true,
    email: true,
    firstName: true,
    // Exclude password and other sensitive fields
  },
});
```

### Complex Queries

```typescript
const users = await prisma.user.findMany({
  where: {
    status: UserStatus.ACTIVE,
    kycStatus: KycStatus.VERIFIED,
    createdAt: {
      gte: new Date('2024-01-01'),
    },
  },
  orderBy: {
    createdAt: 'desc',
  },
  take: 20,
  skip: 0,
});
```

### Transactions

```typescript
await prisma.$transaction(async (tx) => {
  // Create user
  const user = await tx.user.create({
    data: { email, password },
  });

  // Create wallet
  await tx.wallet.create({
    data: { userId: user.id, address },
  });

  return user;
});
```

## 🔍 Type-Safe Queries

### Using Prisma Types for Payloads

```typescript
import { Prisma } from '@prisma/client';

type UserWithWallet = Prisma.UserGetPayload<{
  include: { wallet: true };
}>;

async function getUserWithWallet(id: string): Promise<UserWithWallet> {
  return prisma.user.findUnique({
    where: { id },
    include: { wallet: true },
  });
}
```

### Custom Type Helpers

```typescript
type UserCreateInput = Prisma.UserCreateInput;
type UserUpdateInput = Prisma.UserUpdateInput;
type UserWhereInput = Prisma.UserWhereInput;
```

## 🎯 Best Practices

### 1. Use Dependency Injection

```typescript
// ✅ Good
@Injectable()
export class UserService {
  constructor(private prisma: PrismaService) {}
}

// ❌ Bad - Creates multiple connections
const prisma = new PrismaClient();
```

### 2. Handle Errors

```typescript
try {
  const user = await prisma.user.findUnique({
    where: { id },
  });
  
  if (!user) {
    throw new NotFoundException('User not found');
  }
  
  return user;
} catch (error) {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    // Handle Prisma-specific errors
    if (error.code === 'P2002') {
      throw new ConflictException('Email already exists');
    }
  }
  throw error;
}
```

### 3. Use Transactions for Related Operations

```typescript
// ✅ Good - Atomic operation
await prisma.$transaction([
  prisma.user.update({ where: { id }, data: { ... } }),
  prisma.wallet.update({ where: { userId: id }, data: { ... } }),
]);

// ❌ Bad - Not atomic
await prisma.user.update({ where: { id }, data: { ... } });
await prisma.wallet.update({ where: { userId: id }, data: { ... } });
```

### 4. Select Only Needed Fields

```typescript
// ✅ Good - Only fetch needed data
const user = await prisma.user.findUnique({
  where: { id },
  select: { id: true, email: true },
});

// ❌ Bad - Fetches all fields including password
const user = await prisma.user.findUnique({
  where: { id },
});
```

## 🔄 Working with Migrations

When the schema changes:

1. **Update your code** to use new fields/models
2. **Types are automatically updated** via the symlink
3. **Restart your backend** to pick up new types

```typescript
// After adding a new field to User model
const user = await prisma.user.findUnique({
  where: { id },
  select: {
    id: true,
    email: true,
    newField: true, // ✅ TypeScript knows about this
  },
});
```

## 🚨 Common Pitfalls

### 1. Wrong Decimal Import

```typescript
// ❌ Wrong
import { Decimal } from '@prisma/client/runtime/binary';

// ✅ Correct
import { Decimal } from '@prisma/client/runtime/library';
```

### 2. Not Using Shared Types

```typescript
// ❌ Wrong - Defining types manually
interface User {
  id: string;
  email: string;
}

// ✅ Correct - Use Prisma types
import { User } from '@prisma/client';
```

### 3. Direct Schema Access

```typescript
// ❌ Wrong - Don't import schema directly
import schema from '../../shared-database/prisma/schema.prisma';

// ✅ Correct - Use generated client
import { PrismaClient } from '@prisma/client';
```

## 📚 Additional Resources

- [Prisma Query Documentation](https://www.prisma.io/docs/concepts/components/prisma-client/crud)
- [Prisma Type Reference](https://www.prisma.io/docs/concepts/components/prisma-client/advanced-type-safety)
- [NestJS Prisma Integration](https://docs.nestjs.com/recipes/prisma)

