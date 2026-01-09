# Content Management System - Production Setup

## Overview

The content management system uses a centralized content directory (`content/`) that is synced to each frontend project before builds. This allows marketing to edit content through the admin panel without requiring code deployments.

## Architecture

```
content/                    # Source of truth (edited via admin panel)
├── frontend/
│   └── en.json            # Client frontend content
├── backend/
│   └── en.json            # Admin frontend content
└── website/
    └── en.json            # Marketing website content

client/frontend/src/content/    # Synced copy (used at build time)
admin/frontend/src/content/     # Synced copy (used at build time)
client/website/src/content/     # Synced copy (used at build time)
```

## How It Works

1. **Content Editing**: Marketing team edits content via admin panel at `/platform/management/content/{contentType}`
2. **Content Storage**: Changes are saved to `content/{contentType}/en.json` (source of truth)
3. **Content Sync**: Before each build, the sync script copies content files to each frontend's `src/content/` directory
4. **Build Time**: Frontend projects import from their local `src/content/` directory

## Production Workflow

### Automatic Sync (Recommended)

The sync script runs automatically before each build:

```bash
# Client Frontend
cd client/frontend
npm run build  # Automatically runs sync:content before build

# Admin Frontend
cd admin/frontend
npm run build  # Automatically runs sync:content before build
```

### Manual Sync

You can also run the sync script manually:

```bash
# From root directory
node scripts/sync-content.js

# Or from any frontend directory
npm run sync:content
```

### CI/CD Integration

In your CI/CD pipeline, ensure the sync script runs before building:

```yaml
# Example GitHub Actions
- name: Sync Content
  run: node scripts/sync-content.js

- name: Build Frontend
  run: |
    cd client/frontend
    npm run build
```

## Development Workflow

### For Developers

1. **Initial Setup**: Content files are already in place
2. **During Development**: Content is synced automatically via `prebuild` hook
3. **Manual Sync**: Run `npm run sync:content` if you need to update content during development

### For Marketing Team

1. **Edit Content**: Navigate to `/platform/management/content/{contentType}` in admin panel
2. **Save Changes**: Click "Save All" - changes are saved to `content/{contentType}/en.json`
3. **Commit & Push**: Marketing team commits and pushes changes to Git
4. **Deploy**: On deployment, the sync script automatically copies content to frontends before build

## File Locations

### Source Files (Source of Truth)
- `content/frontend/en.json` - Client frontend content
- `content/backend/en.json` - Admin frontend content
- `content/website/en.json` - Marketing website content

### Synced Files (Build Time)
- `client/frontend/src/content/en.json` - Auto-synced before build
- `admin/frontend/src/content/en.json` - Auto-synced before build
- `client/website/src/content/en.json` - Auto-synced before build

## Important Notes

1. **Never edit synced files directly** - Always edit the source files in `content/` directory
2. **Git commits** - Marketing should commit changes to `content/` directory, not the synced copies
3. **Build process** - The sync script ensures synced files are always up-to-date before builds
4. **Local development** - Run `npm run sync:content` if you pull changes to `content/` directory

## Troubleshooting

### Content not updating in frontend

1. Check if source file exists: `content/{contentType}/en.json`
2. Run sync manually: `npm run sync:content`
3. Verify synced file exists: `{frontend}/src/content/en.json`
4. Clear Next.js cache: `rm -rf .next` and rebuild

### Build fails with "Module not found"

1. Ensure sync script ran: Check if `src/content/en.json` exists
2. Run sync manually: `npm run sync:content`
3. Verify import path in `src/lib/content.ts` points to `../content/en.json`

### Content changes not reflecting

1. Ensure you're editing the source file in `content/` directory
2. Run sync script: `npm run sync:content`
3. Restart dev server if in development mode
4. Rebuild if in production

## Script Details

The sync script (`scripts/sync-content.js`):
- Copies all `.json` files from `content/{type}/` to `{frontend}/src/content/`
- Creates destination directories if they don't exist
- Provides clear success/error messages
- Exits with error code if sync fails (important for CI/CD)

## Future Enhancements

- [ ] Support for multiple locales (e.g., `en.json`, `ak.json`, `tw.json`)
- [ ] Automatic sync on file changes (watch mode)
- [ ] Content validation before sync
- [ ] Content versioning/history
- [ ] Hot reload of content in development mode

