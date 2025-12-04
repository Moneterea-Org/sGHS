# sGHS Project File Tree

This document provides a comprehensive overview of the project structure.

## Root Directory

```
sGHS/
├── admin/                          # Admin platform (backend + frontend)
│   ├── backend/                    # NestJS backend API
│   └── frontend/                   # Next.js admin frontend
├── client/                         # Client-facing applications
│   ├── backend/                    # Client backend API
│   ├── frontend/                   # Client frontend
│   └── website/                   # Public website
├── shared-database/                # Shared Prisma schema and migrations
├── sghs-contracts/                 # Smart contracts (Solidity)
├── content/                        # Content files (JSON)
├── caddy/                          # Caddy reverse proxy config
├── scripts/                        # Utility scripts
└── docs/                           # Documentation files
```

---

## Admin Backend (`admin/backend/`)

```
admin/backend/
├── src/
│   ├── @database/                  # Database utilities
│   ├── @types/                     # TypeScript type definitions
│   │   ├── access-control/
│   │   ├── auditlogs/
│   │   ├── auth/
│   │   ├── mfa/
│   │   ├── staff/
│   │   └── strategy/
│   ├── access-control/             # Role & permission management
│   │   ├── access-control.controller.ts
│   │   ├── access-control.service.ts
│   │   ├── access-control.module.ts
│   │   ├── access-control.mapper.ts
│   │   └── dto/
│   ├── api-key/                    # API key management
│   ├── app.controller.ts
│   ├── app.module.ts
│   ├── app.service.ts
│   ├── main.ts
│   ├── auditlogs/                  # Audit logging system
│   │   ├── auditlogs.controller.ts
│   │   ├── auditlogs.service.ts
│   │   ├── auditlogs.module.ts
│   │   ├── audit-log-export.service.ts
│   │   ├── auditlogs-export.controller.ts
│   │   ├── constants/
│   │   └── dto/
│   ├── auth/                       # Authentication
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   ├── auth.module.ts
│   │   ├── dto/
│   │   └── policies/
│   ├── bootstrap/                  # Initial setup/bootstrap
│   │   ├── bootstrap.controller.ts
│   │   ├── bootstrap.service.ts
│   │   ├── bootstrap.module.ts
│   │   └── dto/
│   ├── cleanup/                    # Cleanup jobs
│   │   ├── cleanup.controller.ts
│   │   ├── cleanup.service.ts
│   │   └── cleanup.module.ts
│   ├── clients/                    # Client management
│   ├── documents/                  # Document management
│   ├── fiat-transactions/          # Fiat transaction handling
│   ├── kyc/                        # KYC/AML verification
│   │   ├── kyc.controller.ts
│   │   ├── kyc.service.ts
│   │   └── dto/
│   ├── limits/                     # Tier limits management
│   ├── mail/                       # Email service
│   ├── mfaservice/                 # Multi-factor authentication
│   ├── payment-accounts/           # Payment account management
│   ├── prisma/                     # Prisma client setup
│   ├── redeem/                     # Redemption processing
│   │   ├── redeem.controller.ts
│   │   ├── redeem.service.ts
│   │   └── dto/
│   ├── staff/                      # Staff management
│   ├── sucurity-guards/            # Security guards & decorators
│   │   ├── guards/
│   │   │   ├── session-auth.guard.ts
│   │   │   ├── permissions.guard.ts
│   │   │   └── decorators/
│   │   └── strategies/
│   ├── utils/                      # Utility functions
│   └── wallet/                     # Wallet management
├── docs/                           # Backend documentation
│   ├── access/                     # Access control docs
│   ├── changelog/                 # Changelog
│   ├── dependencies/               # Dependency docs
│   └── setup/                      # Setup guides
├── scripts/                        # Build scripts
│   ├── link-prisma-client.js
│   └── track-packages.sh
├── test/                          # E2E tests
├── dist/                          # Compiled output
├── package.json
├── tsconfig.json
├── nest-cli.json
└── SETTINGS_PLANNING.md           # Settings page planning
```

---

## Admin Frontend (`admin/frontend/`)

```
admin/frontend/
├── src/
│   ├── app/                        # Next.js App Router
│   │   ├── (external)/            # External pages
│   │   ├── (main)/                # Main application
│   │   │   ├── auth/              # Authentication pages
│   │   │   │   ├── login/
│   │   │   │   └── register/
│   │   │   ├── platform/          # Main platform pages
│   │   │   │   ├── audit-logs/    # Audit logs
│   │   │   │   │   ├── details/[uuid]/
│   │   │   │   │   └── _components/
│   │   │   │   ├── calendar/      # Calendar/events
│   │   │   │   ├── frontend/      # Client management
│   │   │   │   │   ├── clients/
│   │   │   │   │   │   ├── details/[uuid]/
│   │   │   │   │   │   ├── edit/[uuid]/
│   │   │   │   │   │   └── _components/
│   │   │   │   │   └── kyc-aml/   # KYC/AML
│   │   │   │   │       ├── overview/
│   │   │   │   │       ├── pending-verifications/
│   │   │   │   │       ├── approved-verifications/
│   │   │   │   │       └── failed-verifications/
│   │   │   │   ├── management/    # System management
│   │   │   │   │   ├── deposit/
│   │   │   │   │   │   └── payment-accounts/
│   │   │   │   │   ├── redeem/
│   │   │   │   │   │   ├── burn-addresses/
│   │   │   │   │   │   └── fees/
│   │   │   │   │   ├── tier/
│   │   │   │   │   └── content/
│   │   │   │   ├── payments/      # Payment processing
│   │   │   │   │   └── pending-deposits/
│   │   │   │   ├── redemptions/   # Redemption processing
│   │   │   │   │   └── pending/
│   │   │   │   ├── settings/      # Settings pages
│   │   │   │   │   ├── security/
│   │   │   │   │   ├── application/
│   │   │   │   │   ├── email/
│   │   │   │   │   ├── blockchain/
│   │   │   │   │   ├── kyc/
│   │   │   │   │   ├── session/
│   │   │   │   │   ├── rate-limiting/
│   │   │   │   │   └── system/
│   │   │   │   ├── staff/         # Staff management
│   │   │   │   │   ├── details/[uuid]/
│   │   │   │   │   └── edit/[uuid]/
│   │   │   │   └── access-control/ # Access control
│   │   │   │       ├── overview/
│   │   │   │       └── roles/
│   │   │   │           └── details/[uuid]/
│   │   │   └── unauthorized/      # Unauthorized page
│   │   ├── api/                    # API routes
│   │   │   └── content/
│   │   ├── layout.tsx
│   │   ├── providers.tsx
│   │   ├── globals.css
│   │   └── not-found.tsx
│   ├── components/                 # React components
│   │   ├── ui/                     # Shadcn UI components
│   │   │   ├── accordion.tsx
│   │   │   ├── alert.tsx
│   │   │   ├── button.tsx
│   │   │   ├── card.tsx
│   │   │   ├── dialog.tsx
│   │   │   ├── form.tsx
│   │   │   ├── input.tsx
│   │   │   ├── select.tsx
│   │   │   ├── sidebar.tsx
│   │   │   ├── table.tsx
│   │   │   └── ... (50+ components)
│   │   ├── data-table/            # Data table components
│   │   │   ├── data-table.tsx
│   │   │   ├── data-table-column-header.tsx
│   │   │   ├── data-table-pagination.tsx
│   │   │   ├── data-table-view-options.tsx
│   │   │   ├── drag-column.tsx
│   │   │   ├── draggable-row.tsx
│   │   │   └── table-utils.ts
│   │   └── simple-icon.tsx
│   ├── services/                   # API services
│   │   ├── settings/               # Settings services
│   │   │   ├── security.server.ts
│   │   │   ├── security.service.ts
│   │   │   ├── application.server.ts
│   │   │   ├── application.service.ts
│   │   │   ├── email.server.ts
│   │   │   ├── email.service.ts
│   │   │   ├── blockchain.server.ts
│   │   │   ├── blockchain.service.ts
│   │   │   ├── kyc.server.ts
│   │   │   ├── kyc.service.ts
│   │   │   ├── session.server.ts
│   │   │   ├── session.service.ts
│   │   │   ├── rate-limiting.server.ts
│   │   │   ├── rate-limiting.service.ts
│   │   │   ├── system.server.ts
│   │   │   └── system.service.ts
│   │   ├── frontend/               # Frontend services
│   │   │   └── kyc.server.ts
│   │   ├── access-control.server.ts
│   │   ├── access-control.service.ts
│   │   ├── auth.server.ts
│   │   ├── auth.service.ts
│   │   ├── clients.server.ts
│   │   ├── clients.service.ts
│   │   ├── staff.server.ts
│   │   ├── staff.service.ts
│   │   ├── pending-deposits.server.ts
│   │   ├── pending-deposits.service.ts
│   │   ├── pending-redemptions.server.ts
│   │   ├── pending-redemptions.service.ts
│   │   └── ... (40+ service files)
│   ├── hooks/                      # React hooks
│   │   ├── settings/               # Settings hooks
│   │   │   ├── use-security-settings.ts
│   │   │   ├── use-application-settings.ts
│   │   │   ├── use-email-settings.ts
│   │   │   ├── use-blockchain-settings.ts
│   │   │   ├── use-kyc-settings.ts
│   │   │   ├── use-session-settings.ts
│   │   │   ├── use-rate-limiting-settings.ts
│   │   │   └── use-system-settings.ts
│   │   ├── access-control/         # Access control hooks
│   │   │   ├── use-roles.ts
│   │   │   ├── use-permissions.ts
│   │   │   ├── use-role-assignments.ts
│   │   │   └── access-control-overview.ts
│   │   ├── frontend/
│   │   │   └── use-kyc.ts
│   │   ├── use-auth.ts
│   │   ├── use-clients.ts
│   │   ├── use-staff.ts
│   │   ├── use-pending-deposits.ts
│   │   ├── use-pending-redemptions.ts
│   │   └── ... (27+ hook files)
│   ├── types/                      # TypeScript types
│   │   ├── settings/               # Settings types
│   │   │   ├── security.ts
│   │   │   ├── application.ts
│   │   │   ├── email.ts
│   │   │   ├── blockchain.ts
│   │   │   ├── kyc.ts
│   │   │   ├── session.ts
│   │   │   ├── rate-limiting.ts
│   │   │   └── system.ts
│   │   ├── preferences/
│   │   │   ├── layout.ts
│   │   │   └── theme.ts
│   │   ├── auth.ts
│   │   ├── staff.ts
│   │   ├── clients.ts
│   │   ├── pending-deposits.ts
│   │   ├── pending-redemptions.ts
│   │   └── ... (21+ type files)
│   ├── data/                       # Mock data & static data
│   │   ├── mock/                   # Mock JSON data
│   │   │   ├── security-settings.json
│   │   │   ├── application-settings.json
│   │   │   ├── email-settings.json
│   │   │   ├── blockchain-settings.json
│   │   │   ├── kyc-settings.json
│   │   │   ├── session-settings.json
│   │   │   ├── rate-limiting-settings.json
│   │   │   └── system-settings.json
│   │   └── users.ts
│   ├── stores/                     # Zustand stores
│   │   └── preferences/
│   │       ├── preferences-store.ts
│   │       └── preferences-provider.tsx
│   ├── lib/                        # Utility libraries
│   │   ├── utils.ts
│   │   ├── axios.ts
│   │   ├── content.ts
│   │   ├── format-time.ts
│   │   ├── layout-utils.ts
│   │   ├── permission-utils.ts
│   │   └── theme-utils.ts
│   ├── config/                     # Configuration
│   │   └── app-config.ts
│   ├── navigation/                 # Navigation config
│   │   └── sidebar/
│   │       └── sidebar-items.ts
│   ├── middleware/                 # Middleware
│   │   └── auth-middleware.ts
│   ├── styles/                     # Global styles
│   │   ├── globals.css
│   │   └── presets/                # Theme presets
│   └── content/                    # Content files
│       └── en.json
├── public/                         # Static assets
│   ├── avatars/
│   ├── next.svg
│   └── vercel.svg
├── package.json
├── tsconfig.json
├── next.config.mjs
├── postcss.config.mjs
├── components.json
├── eslint.config.mjs
└── Dockerfile.dokploy
```

---

## Client Backend (`client/backend/`)

```
client/backend/
├── src/                            # Source code (similar structure to admin/backend)
├── docs/                           # Documentation
├── test/                           # Tests
├── package.json
└── tsconfig.json
```

---

## Client Frontend (`client/frontend/`)

```
client/frontend/
├── src/                            # Source code
├── public/                         # Static assets
├── package.json
└── tsconfig.json
```

---

## Shared Database (`shared-database/`)

```
shared-database/
├── prisma/
│   ├── schema.prisma              # Main Prisma schema
│   ├── migrations/                # Database migrations
│   │   └── [timestamp]_[name]/
│   │       └── migration.sql
│   └── generated/                 # Generated Prisma client
├── docs/                          # Database documentation
│   ├── README.md
│   ├── architecture.md
│   ├── setup.md
│   ├── migrations.md
│   ├── usage.md
│   ├── adding-backend.md
│   └── troubleshooting.md
└── package.json
```

---

## Smart Contracts (`sghs-contracts/`)

```
sghs-contracts/
├── contracts/                     # Solidity contracts
│   ├── StableGhanaCedis.sol      # Main stablecoin contract
│   ├── interface/
│   ├── minting/
│   ├── upgradeability/
│   ├── util/
│   ├── v1/
│   ├── v1.1/
│   └── v2/
├── test/                          # Contract tests
├── scripts/                       # Deployment scripts
│   └── setupMinter.ts
├── ignition/                      # Hardhat Ignition
│   ├── modules/
│   ├── deployments/
│   └── parameters/
├── artifacts/                     # Compiled contracts
├── cache/                         # Hardhat cache
├── typechain-types/               # TypeScript types for contracts
├── hardhat.config.ts
├── package.json
└── tsconfig.json
```

---

## Content Files (`content/`)

```
content/
├── backend/
│   └── en.json                    # Backend content
├── frontend/
│   └── en.json                    # Frontend content
└── website/
    └── en.json                    # Website content
```

---

## Root Files

```
sGHS/
├── README.md                      # Main project README
├── ARCHITECTURE_GUIDE.md          # Architecture documentation
├── IMPLEMENTATION_REPORT.md       # Implementation report
├── CURSOR_RULES.md                # Cursor IDE rules
├── SHARED-DATABASE-SYNC.md        # Database sync guide
├── README-CONTENT-SYNC.md         # Content sync guide
├── dokploy.yml                    # Dokploy deployment config
├── caddy/
│   └── Caddyfile                  # Caddy reverse proxy config
└── scripts/                       # Utility scripts
    ├── sync-content.js            # Content synchronization
    ├── sync-shared-database.js    # Database synchronization
    └── README.md
```

---

## Key Features by Directory

### Admin Platform
- **Backend**: NestJS API with modules for auth, KYC, payments, redemptions, staff management
- **Frontend**: Next.js 15 with App Router, server components, React Query, TanStack Table

### Settings Pages (8 categories)
1. Security & Authentication
2. Application Configuration
3. Email & Communication
4. Blockchain & Wallet
5. KYC/AML Integration
6. Session & Access Control
7. Rate Limiting & Validation
8. System & Maintenance

### Core Modules
- Authentication & Authorization (JWT, MFA, RBAC)
- KYC/AML Verification
- Payment Processing (Deposits/Redemptions)
- Audit Logging
- Staff Management
- Client Management
- Access Control (Roles & Permissions)

---

## Technology Stack

### Backend
- **Framework**: NestJS
- **Database**: PostgreSQL (via Prisma)
- **Authentication**: JWT, Session-based
- **Validation**: class-validator, class-transformer

### Frontend
- **Framework**: Next.js 15 (App Router)
- **UI Library**: Shadcn UI + Tailwind CSS v4
- **State Management**: Zustand, React Query
- **Forms**: React Hook Form + Zod
- **Tables**: TanStack Table
- **Language**: TypeScript

### Smart Contracts
- **Framework**: Hardhat
- **Language**: Solidity
- **Standards**: ERC-20, Upgradeable contracts

---

*Last updated: Generated automatically*

