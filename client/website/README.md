# sGHS (Stable Ghana Cedis) - Website

A modern Next.js website for sGHS (Stable Ghana Cedis), a Ghana cedi-pegged, fiat-collateralized stablecoin designed to enable fast, low-cost, and programmable GHS-denominated payments.

## 🚀 Getting Started

### Prerequisites

- [Bun](https://bun.sh) (recommended) or Node.js 18+
- npm or yarn if not using Bun
- npm or yarn if not using Bun

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd client/website

# Install dependencies using Bun (recommended)
bun install

# Or using npm
npm install

# Or using yarn
yarn install
```

### Development

Run the development server:

```bash
# Using Bun (recommended)
bun run dev

# Or using npm
npm run dev

# Or using yarn
yarn dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

The page auto-updates as you edit the file. The `app` directory is where you'll find most of your pages.

## 📁 Project Structure

```
client/website/
├── app/                    # Next.js app directory
├── src/
│   ├── components/         # React components
│   │   ├── about-us/       # About page components
│   │   ├── faq/            # FAQ page components
│   │   ├── homes/          # Home page components
│   │   ├── transparency/   # Transparency page components
│   │   └── ...
│   ├── data/               # Data files
│   ├── layouts/            # Layout components
│   └── public/             # Static assets
├── public/
│   └── assets/             # Images, fonts, etc.
└── ...
```

## 🛠️ Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4, Bootstrap
- **Components**: Shadcn UI
- **Charts**: Recharts
- **Package Manager**: Bun
- **Deployment**: Vercel (recommended)

## 📝 Scripts

```bash
# Development
bun run dev          # Start development server

# Build
bun run build        # Build for production

# Start production server
bun run start        # Start production server

# Linting
bun run lint         # Run ESLint

# Type checking
bunx tsc --noEmit    # Check TypeScript types
```

## 🐳 Docker

### Prerequisites

- [Docker](https://www.docker.com/get-started) installed on your system
- [Docker Compose](https://docs.docker.com/compose/install/) (optional, for easier management)

### Development with Docker

Run the development server in a Docker container:

```bash
# Using docker-compose (recommended)
docker-compose -f docker-compose.dev.yml up

# Or build and run manually
docker build -f Dockerfile.dev -t sghs-website-dev .
docker run -p 3000:3000 -v $(pwd):/app sghs-website-dev
```

The development server will be available at [http://localhost:3000](http://localhost:3000) with hot-reload enabled.

### Production Build with Docker

Build and run the production image:

```bash
# Using docker-compose (recommended)
docker-compose up -d

# Or build and run manually
docker build -t sghs-website .
docker run -p 3000:3000 sghs-website
```

### Docker Commands

```bash
# Build production image
docker build -t sghs-website .

# Run production container
docker run -p 3000:3000 sghs-website

# Build and run with docker-compose
docker-compose up --build

# Stop containers
docker-compose down

# View logs
docker-compose logs -f

# Rebuild without cache
docker-compose build --no-cache
```

### Docker Image Optimization

The production Dockerfile uses a multi-stage build to:
- Minimize image size (only includes necessary files)
- Use Node.js Alpine for smaller footprint
- Enable standalone Next.js output for optimal performance
- Run as non-root user for security

## 🌐 Deployment

### Deploy to Vercel (Recommended)

The easiest way to deploy is using the [Vercel Platform](https://vercel.com):

1. Push your code to GitHub/GitLab/Bitbucket
2. Import your repository to Vercel
3. Configure environment variables (if needed)
4. Deploy

### Deploy to Custom Branch (fiifidev)

```bash
# Switch to fiifidev branch
git checkout fiifidev

# Pull latest changes
git pull origin fiifidev

# Build the project
bun run build

# Deploy (example with Vercel CLI)
vercel --prod

# Or deploy to specific environment
vercel deploy --prod
```

### Manual Deployment

```bash
# Build the project
bun run build

# Start the production server
bun run start
```

## 🔧 Environment Variables

Create a `.env.local` file in the root directory:

```env
# Add your environment variables here
# Example:
# NEXT_PUBLIC_API_URL=https://api.sghs.gh
```

## 📚 Learn More

To learn more about the technologies used:

- [Next.js Documentation](https://nextjs.org/docs) - Next.js features and API
- [Bun Documentation](https://bun.sh/docs) - Bun runtime and package manager
- [Recharts Documentation](https://recharts.org) - React charting library
- [Tailwind CSS Documentation](https://tailwindcss.com) - Utility-first CSS framework

## 📄 License

Copyright © 2025 sGHS (Stable Ghana Cedis). All rights reserved.

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!

## 📞 Contact

- **Website**: [sghs.gh](https://sghs.gh)
- **Email**: <info@sghs.gh>
- **Support**: <support@sghs.gh>
- **Compliance**: <compliance@sghs.gh>
