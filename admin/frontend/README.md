# sGHS Platform Admin Dashboard

A comprehensive admin dashboard for the Stable Ghana Cedis (sGHS) platform, built with Next.js 15, TypeScript, and Shadcn UI.

The sGHS platform is a Ghana Cedi-pegged, fiat-collateralized token designed to enable fast, low-cost, and programmable GHS-denominated payments for individuals and businesses across Ghana and the Ghanaian diaspora.

> **sGHS Whitepaper:** Each token is backed 1:1 by segregated Ghana cedi reserves held in regulated financial institutions and subject to regular third-party attestations and transparent reserve reporting.

> [!TIP]
> This dashboard provides real-time monitoring of sGHS platform operations, compliance metrics, reserve management, and user analytics.

## Features

### 🏛️ sGHS Platform Management

- **Real-time Dashboard**: Monitor platform performance, compliance metrics, and reserve management
- **Transaction Monitoring**: Track sGHS mint, burn, and transfer operations in real-time
- **Reserve Management**: 1:1 backing verification with live reserve breakdown
- **Compliance Dashboard**: AML/KYC monitoring, regulatory reporting, and audit trails
- **User Analytics**: Platform user growth, demographics, and regional distribution

### 🔐 Access Control & Security

- **Role-Based Access Control (RBAC)**: Comprehensive permission management system
- **Multisig Governance**: Multi-signature approval workflows for critical operations
- **Audit Logging**: Complete audit trails for regulatory compliance
- **Permission Management**: Granular permission assignment and monitoring

### 🎨 Technical Features

- Built with Next.js 15, TypeScript, and Shadcn UI
- Responsive and mobile-friendly design
- Customizable theme presets (light/dark modes)
- Multiple layout options (collapsible sidebar, content width variations)
- Authentication layouts and screens
- Real-time data updates and live monitoring
- Ghana Cedi (₵) currency formatting throughout

### 📊 Dashboard Components

- **Platform Metrics**: Reserve value, active users, daily transactions, compliance score
- **Transaction Volume Chart**: Monthly sGHS transaction volume vs targets
- **Reserve Breakdown**: User deposits, reserve pool, withdrawals, pending transactions
- **Compliance Status**: AML monitoring, KYC verification, transaction screening
- **Platform Insights**: User growth trends, demographics, regional analytics

## Tech Stack

- **Framework**: Next.js 15 (App Router), TypeScript, Tailwind CSS v4
- **Components**: Shadcn UI
- **Validation**: Zod
- **Forms & State**: React Hook Form, Zustand
- **Data Table**: TanStack Table
- **Charts**: Recharts
- **Runtime**: Bun (recommended) or Node.js
- **Tooling**: ESLint, Prettier, Husky

## Platform Modules

✅ Available
🚧 Coming Soon

### Core Platform

- ✅ **Dashboard**: sGHS platform overview with real-time metrics
- ✅ **Access Control**: RBAC system with roles and permissions
- ✅ **Calendar**: Event management and compliance scheduling
- 🚧 **Transaction Management**: Detailed transaction processing
- 🚧 **Reserve Management**: Advanced reserve monitoring
- 🚧 **Compliance Center**: Regulatory reporting and monitoring

### User Management

- ✅ **Roles**: Role creation, editing, and assignment
- ✅ **Permissions**: Permission management and monitoring
- 🚧 **Users**: User account management
- 🚧 **KYC/AML**: Identity verification and compliance
- 🚧 **Audit Logs**: Complete audit trail management

### Analytics & Reporting

- ✅ **Platform Insights**: User demographics and regional analytics
- 🚧 **Compliance Reports**: Regulatory reporting
- 🚧 **Reserve Reports**: Reserve composition and backing
- 🚧 **Transaction Analytics**: Detailed transaction analysis

## File System Architecture

The sGHS platform follows a colocation-based architecture where pages, components, and logic are grouped by feature. Each route folder contains everything it needs, with shared UI, hooks, and config at the top level.

### Key Directories

```
src/
├── app/(main)/platform/
│   ├── dashboard/           # Platform overview and metrics
│   ├── access-control/      # RBAC system
│   │   ├── roles/          # Role management
│   │   └── permissions/    # Permission management
│   └── calendar/           # Event and compliance scheduling
├── components/             # Shared UI components
├── hooks/                  # Custom React hooks
└── lib/                    # Utilities and configurations
```

This structure keeps the codebase modular and scalable as the sGHS platform grows.

## Getting Started

You can run the sGHS platform locally using Bun (recommended) or Node.js, or deploy it instantly with Vercel.

### Prerequisites

- **Bun** (recommended): `curl -fsSL https://bun.sh/install | bash`
- **Node.js** (alternative): Version 18+
- **Git**: For cloning the repository

### Run with Bun (Recommended)

1. **Clone the repository**

   ```bash
   git clone https://github.com/your-org/sGHS-platform.git
   cd sGHS-platform/admin/frontend
   ```
2. **Install dependencies**

   ```bash
   bun install
   ```
3. **Start the development server**

   ```bash
   bun dev
   ```
4. **Run tests**

   ```bash
   bun test
   ```
5. **Run linting**

   ```bash
   bun run lint
   ```
6. **Format code**

   ```bash
   bun run format
   ```

### Run with Node.js

1. **Install dependencies**

   ```bash
   npm install
   ```
2. **Start the development server**

   ```bash
   npm run dev
   ```
3. **Run tests**

   ```bash
   npm test
   ```
4. **Run linting**

   ```bash
   npm run lint
   ```

### Available Scripts

- `bun dev` / `npm run dev` - Start development server with Turbopack
- `bun dev:https` / `npm run dev:https` - Start with HTTPS support
- `bun build` / `npm run build` - Build for production
- `bun start` / `npm run start` - Start production server
- `bun test` / `npm test` - Run tests
- `bun run lint` / `npm run lint` - Run ESLint
- `bun run format` / `npm run format` - Format code with Prettier
- `bun run format:check` / `npm run format:check` - Check formatting

Once running, the sGHS platform dashboard will be available at [http://localhost:3000](http://localhost:3000)

## sGHS Platform Compliance

This dashboard is designed to meet the regulatory requirements of the Bank of Ghana (BoG) and follows international standards for stablecoin platforms:

- **1:1 Reserve Backing**: All sGHS tokens backed by Ghana Cedi reserves
- **AML/KYC Compliance**: Anti-money laundering and know-your-customer procedures
- **Audit Trails**: Complete transaction and operational logging
- **Multisig Governance**: Multi-signature approval for critical operations
- **Transparency**: Real-time reserve reporting and public attestations

## Contributing

The sGHS platform is actively developed to support Ghana's digital economy. Contributions are welcome for:

- Platform enhancements and new features
- Compliance and regulatory improvements
- Security and audit trail enhancements
- User experience improvements
- Documentation and testing

## License

This project is part of the sGHS platform initiative to provide Ghana with a sovereign digital currency solution.

---

**Building Ghana's Digital Future with sGHS! 🇬🇭**
