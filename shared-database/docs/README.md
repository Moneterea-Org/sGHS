# Shared Database Documentation

This directory contains comprehensive documentation for the shared Prisma database setup used across all sGHS backend services.

## 📚 Documentation Index

- **[Architecture Overview](./architecture.md)** - Understanding the shared database architecture
- **[Setup Guide](./setup.md)** - Initial setup and installation instructions
- **[Usage Guide](./usage.md)** - How to use the shared database in your backend services
- **[Migration Guide](./migrations.md)** - Working with database migrations
- **[Troubleshooting](./troubleshooting.md)** - Common issues and solutions
- **[Adding a New Backend](./adding-backend.md)** - Integrating a new backend service

## 🚀 Quick Start

1. **Generate Prisma Client:**
   ```bash
   cd shared-database
   npm install
   npm run prisma:generate
   ```

2. **Link to Backend (automatic on install):**
   ```bash
   cd admin/backend
   npm install  # Automatically runs prisma:link via postinstall
   ```

3. **Use in Code:**
   ```typescript
   import { PrismaClient, Prisma } from '@prisma/client';
   ```

## 📖 Key Concepts

- **Single Source of Truth**: All database schemas are defined in `shared-database/prisma/schema.prisma`
- **Symlink Architecture**: Backend services link to the shared client via symlinks
- **Centralized Migrations**: All migrations are managed in the shared-database folder
- **Type Safety**: All backends share the same TypeScript types from Prisma

## 🔗 Related Resources

- [Prisma Documentation](https://www.prisma.io/docs)
- [Main README](../README.md)
- [Schema File](../prisma/schema.prisma)

