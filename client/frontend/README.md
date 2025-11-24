# sGHS Client Platform

A comprehensive client platform for the Stable Ghana Cedis (sGHS) ecosystem, built with Next.js 15, TypeScript, and Shadcn UI.

The sGHS platform is a Ghana Cedi-pegged, fiat-collateralized token designed to enable fast, low-cost, and programmable GHS-denominated payments for individuals and businesses across Ghana and the Ghanaian diaspora.

> **sGHS Whitepaper:** Each token is backed 1:1 by segregated Ghana cedi reserves held in regulated financial institutions and subject to regular third-party attestations and transparent reserve reporting.

> [!TIP]
> This client platform provides users with a complete sGHS wallet experience, enabling seamless digital payments, remittances, and financial services in Ghana Cedis.

## Features

### 💰 sGHS Wallet Management

- **Digital Wallet**: Secure sGHS token storage with blockchain integration
- **Real-time Balance**: Live balance updates with Ghana Cedi (₵) formatting
- **Transaction History**: Complete transaction tracking and status monitoring
- **Multi-network Support**: Ethereum network integration with future expansion plans
- **1:1 GHS Backing**: Transparent reserve backing verification

### 🔄 Core Financial Operations

- **Send sGHS**: Peer-to-peer transfers with memo support and network fee calculation
- **Receive sGHS**: QR code generation and wallet address sharing
- **Deposit Funds**: Convert Ghana Cedis to sGHS via multiple methods
- **Withdraw Funds**: Convert sGHS back to Ghana Cedis through various channels

### 🏦 Ghana Banking Integration

- **Bank Transfer**: Integration with major Ghanaian banks
  - Bank of Ghana, GCB Bank, Ecobank Ghana
  - Stanbic Bank, Fidelity Bank, Access Bank Ghana
  - Standard Chartered Bank, Zenith Bank Ghana
- **Mobile Money**: Seamless mobile money integration
  - MTN Mobile Money, Vodafone Cash, AirtelTigo Money
- **Cash Services**: Physical cash deposit and pickup locations across Ghana

### 🔐 Security & Compliance

- **KYC/AML Compliance**: Built-in identity verification and compliance checks
- **Transaction Monitoring**: Real-time transaction screening and reporting
- **Receipt Management**: Digital receipt upload and verification
- **Audit Trails**: Complete transaction logging for regulatory compliance

### 🎨 User Experience

- **Responsive Design**: Mobile-first design optimized for all devices
- **Ghana-themed UI**: Custom theme presets inspired by Ghana's culture
- **Intuitive Navigation**: Clean, user-friendly interface
- **Real-time Updates**: Live transaction status and balance updates
- **Accessibility**: WCAG compliant design for inclusive access

## Tech Stack

- **Framework**: Next.js 15 (App Router), TypeScript, Tailwind CSS v4
- **Components**: Shadcn UI
- **Validation**: Zod
- **Forms & State**: React Hook Form, Zustand
- **Data Table**: TanStack Table
- **Charts**: Recharts
- **Icons**: Lucide React, Simple Icons
- **Runtime**: Bun (recommended) or Node.js
- **Tooling**: ESLint, Prettier, Husky

## Platform Modules

✅ Available
🚧 Coming Soon

### Core Wallet Features

- ✅ **Dashboard**: sGHS wallet overview with balance and transaction summary
- ✅ **Send**: Peer-to-peer sGHS transfers with contact management
- ✅ **Receive**: QR code generation and wallet address sharing
- ✅ **Deposit**: Convert Ghana Cedis to sGHS via bank/mobile money/cash
- ✅ **Withdraw**: Convert sGHS back to Ghana Cedis through various channels

### Financial Services

- ✅ **Currency Exchange**: sGHS ↔ GHS conversion with live rates
- ✅ **Transaction History**: Complete transaction tracking and filtering
- ✅ **Receipt Management**: Digital receipt upload and verification
- 🚧 **Savings**: sGHS-based savings products
- 🚧 **Loans**: Collateralized lending using sGHS
- 🚧 **Investments**: DeFi integration and investment opportunities

### Compliance & Security

- ✅ **KYC Verification**: Identity verification and document upload
- ✅ **AML Screening**: Transaction monitoring and suspicious activity reporting
- ✅ **Audit Logs**: Complete transaction and activity logging
- 🚧 **Biometric Auth**: Fingerprint and face recognition
- 🚧 **Hardware Wallet**: Integration with hardware security modules

### Analytics & Insights

- ✅ **Usage Analytics**: Spending patterns and transaction insights
- ✅ **Financial Overview**: Income, expenses, and savings tracking
- 🚧 **Budgeting Tools**: Personal finance management features
- 🚧 **Reports**: Detailed financial reports and tax documentation

## File System Architecture

The sGHS client platform follows a colocation-based architecture where pages, components, and logic are grouped by feature. Each route folder contains everything it needs, with shared UI, hooks, and config at the top level.

### Key Directories

```
src/
├── app/(main)/platform/
│   ├── dashboard/           # Wallet overview and analytics
│   ├── send/               # Send sGHS functionality
│   ├── receive/            # Receive sGHS with QR codes
│   ├── deposits/           # Convert GHS to sGHS
│   └── withdraw/           # Convert sGHS to GHS
├── components/             # Shared UI components
├── hooks/                  # Custom React hooks
└── lib/                    # Utilities and configurations
```

This structure keeps the codebase modular and scalable as the sGHS ecosystem grows.

## Getting Started

You can run the sGHS client platform locally using Bun (recommended) or Node.js, or deploy it instantly with Vercel.

### Prerequisites

- **Bun** (recommended): `curl -fsSL https://bun.sh/install | bash`
- **Node.js** (alternative): Version 18+
- **Git**: For cloning the repository

### Run with Bun (Recommended)

1. **Clone the repository**

   ```bash
   git clone https://github.com/Moneterea-Org/sGHS.git
   cd sGHS/client/frontend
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
- `bun start` / `npm start` - Start production server
- `bun test` / `npm test` - Run tests
- `bun run lint` / `npm run lint` - Run ESLint
- `bun run format` / `npm run format` - Format code with Prettier
- `bun run format:check` / `npm run format:check` - Check formatting

Once running, the sGHS client platform will be available at [http://localhost:3000](http://localhost:3000)

## sGHS Platform Features

### Send sGHS
- **Recipient Management**: Save and manage frequently used addresses
- **Memo Support**: Add personal notes to transactions
- **Network Fees**: Transparent fee calculation and display
- **Transaction Limits**: Daily limits with real-time tracking
- **Status Tracking**: Real-time transaction status updates

### Receive sGHS
- **QR Code Generation**: Shareable QR codes for easy payments
- **Wallet Address**: Copy-to-clipboard functionality
- **Network Information**: Clear display of supported networks
- **Transaction History**: Recent receipts and incoming payments

### Deposit Funds
- **Bank Transfer**: Direct bank account integration
- **Mobile Money**: MTN, Vodafone, AirtelTigo integration
- **Cash Deposit**: Physical cash deposit locations
- **Receipt Upload**: Digital receipt verification
- **Real-time Processing**: Live deposit status updates

### Withdraw Funds
- **Bank Transfer**: Withdraw to Ghanaian bank accounts
- **Mobile Money**: Transfer to mobile money accounts
- **Cash Pickup**: Physical cash pickup locations
- **Processing Times**: Clear processing time estimates
- **Fee Structure**: Transparent withdrawal fees

## Ghana Banking Partners

### Traditional Banks
- Bank of Ghana
- GCB Bank
- Ecobank Ghana
- Stanbic Bank Ghana
- Fidelity Bank Ghana
- Access Bank Ghana
- Standard Chartered Bank Ghana
- Zenith Bank Ghana

### Mobile Money Providers
- MTN Mobile Money
- Vodafone Cash
- AirtelTigo Money

### Cash Services
- Physical locations across all 16 regions of Ghana
- Partner locations in major cities and towns
- 24/7 availability at select locations

## Compliance & Security

This client platform is designed to meet the regulatory requirements of the Bank of Ghana (BoG) and follows international standards for digital financial services:

- **1:1 Reserve Backing**: All sGHS tokens backed by Ghana Cedi reserves
- **AML/KYC Compliance**: Anti-money laundering and know-your-customer procedures
- **Transaction Monitoring**: Real-time screening for suspicious activities
- **Audit Trails**: Complete transaction and operational logging
- **Data Protection**: GDPR-compliant data handling and privacy protection

## Contributing

The sGHS client platform is actively developed to support Ghana's digital economy. Contributions are welcome for:

- User experience improvements and new features
- Mobile money and banking integrations
- Security and compliance enhancements
- Accessibility and localization improvements
- Documentation and testing

## License

This project is part of the sGHS platform initiative to provide Ghana with a sovereign digital currency solution.

---

**Empowering Ghana's Digital Economy with sGHS! 🇬🇭**
