# Admin Frontend - Dokploy Deployment Guide

This guide explains how to deploy the Admin Frontend (Next.js) to Dokploy.

## Overview

The Admin Frontend is a Next.js 15 application that provides the admin dashboard for managing the sGHS platform.

## Prerequisites

- Dokploy instance set up and running
- Access to the repository
- Environment variables configured

## Deployment Configuration

### Service Settings in Dokploy

1. **Service Name**: `admin-frontend`
2. **Dockerfile Path**: `admin/frontend/Dockerfile.dokploy`
3. **Build Context**: `admin/frontend`
4. **Port**: `3000`
5. **Domain**: `admin.staging.sghs.so` (or your staging domain)

### Environment Variables

Add these environment variables in Dokploy:

```bash
# Node Environment
NODE_ENV=production

# Next.js Public API URL (Backend API)
NEXT_PUBLIC_API_URL=https://backend.admin.staging.sghs.so/api

# Cloudinary (for image uploads)
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=dyi5xozgr

# Next.js Telemetry (optional, disabled by default)
NEXT_TELEMETRY_DISABLED=1
```

### Required Environment Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `NEXT_PUBLIC_API_URL` | Backend API base URL | `https://backend.admin.staging.sghs.so/api` |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name for images | `dyi5xozgr` |
| `NODE_ENV` | Node environment | `production` |

## Dockerfile Details

The Dockerfile uses a multi-stage build:

1. **Build Stage**: Installs all dependencies and builds the Next.js application
2. **Production Stage**: Only includes production dependencies and built artifacts

### Key Features

- Uses `node:20-alpine` for smaller image size
- Multi-stage build for optimized production image
- Non-root user for security
- Health check endpoint
- Production-optimized Next.js build

## Build Process

1. **Install Dependencies**: `npm ci` installs all dependencies
2. **Build Application**: `npm run build` creates optimized production build
3. **Copy Artifacts**: Only necessary files are copied to production stage
4. **Start Server**: `npm start` runs the Next.js production server

## Health Check

The health check verifies that the Next.js server is responding. It checks the root path (`/`) and accepts both `200 OK` and `404 Not Found` responses (since Next.js may return 404 for the root if it's not defined, but the server is still running).

## Troubleshooting

### Build Fails

**Error**: `Cannot find module` or dependency issues
- **Solution**: Ensure `package.json` and `package-lock.json` are committed
- Check that all dependencies are listed in `package.json`

**Error**: Build timeout
- **Solution**: Increase build timeout in Dokploy settings
- Next.js builds can take several minutes depending on project size

### Runtime Issues

**Error**: `NEXT_PUBLIC_API_URL` not working
- **Solution**: Ensure the environment variable is set correctly
- Note: `NEXT_PUBLIC_*` variables must be set at build time, not runtime
- You may need to rebuild if you change these variables

**Error**: Images not loading from Cloudinary
- **Solution**: Verify `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` is set correctly
- Check `next.config.mjs` remote patterns match your Cloudinary setup

**Error**: API calls failing with CORS errors
- **Solution**: Ensure backend CORS is configured to allow requests from frontend domain
- Check `FRONTEND_URL` in backend environment variables

### Port Issues

**Error**: Port already in use
- **Solution**: Dokploy handles port mapping automatically
- Ensure no other service is using port 3000
- Each service in Dokploy can use the same port (3000) as they run in isolated containers

## Deployment Steps

1. **Create Service in Dokploy**:
   - Go to Dokploy dashboard
   - Click "New Service"
   - Select "Docker" type

2. **Configure Service**:
   - **Name**: `admin-frontend`
   - **Repository**: Your Git repository
   - **Branch**: `staging-deployed` (or your deployment branch)
   - **Dockerfile Path**: `admin/frontend/Dockerfile.dokploy`
   - **Build Context**: `admin/frontend`
   - **Port**: `3000`

3. **Set Environment Variables**:
   - Add all required environment variables listed above
   - Ensure `NEXT_PUBLIC_API_URL` points to your backend

4. **Configure Domain**:
   - Add domain: `admin.staging.sghs.so`
   - Dokploy will handle SSL certificates automatically

5. **Deploy**:
   - Click "Deploy" or "Redeploy"
   - Monitor build logs for any errors
   - Wait for health check to pass

## Post-Deployment

After successful deployment:

1. **Verify Health Check**: The service should show as healthy in Dokploy
2. **Test Frontend**: Visit `https://admin.staging.sghs.so` in your browser
3. **Test API Connection**: Try logging in to verify backend connectivity
4. **Check Logs**: Monitor logs for any runtime errors

## Notes

- **Next.js Public Variables**: Variables prefixed with `NEXT_PUBLIC_` are embedded at build time. If you change them, you must rebuild the application.
- **Static Assets**: The `public` folder is copied to the production image and served by Next.js
- **Build Output**: The `.next` folder contains the optimized production build
- **Port**: Next.js runs on port 3000 by default, but Dokploy can map it to any external port

## Related Services

- **Admin Backend**: `backend.admin.staging.sghs.so` - Provides API for admin frontend
- **Client Frontend**: `client.staging.sghs.so` - Client-facing application
- **Client Backend**: `backend.client.staging.sghs.so` - Provides API for client frontend

