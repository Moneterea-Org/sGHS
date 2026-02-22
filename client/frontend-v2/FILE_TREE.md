# File Tree Structure - frontend-v2

```
client/frontend-v2/
│
├── .gitignore                          # Git ignore rules
├── .husky/                             # Git hooks
│   └── pre-commit                       # Pre-commit hook
│
├── biome.json                          # Biome linter/formatter config
├── components.json                     # Shadcn UI components config
├── CONTRIBUTING.md                     # Contribution guidelines
├── LICENSE                             # License file
├── next.config.mjs                     # Next.js configuration
├── package.json                        # NPM dependencies & scripts
├── package-lock.json                   # NPM lock file
├── postcss.config.mjs                  # PostCSS configuration
├── README.md                           # Project documentation
├── tsconfig.json                       # TypeScript configuration
│
├── media/                              # Media assets
│   └── dashboard.png                   # Dashboard screenshot
│
└── src/                                # Source code
    │
    ├── app/                            # Next.js App Router
    │   ├── (external)/                 # External route group
    │   │   └── page.tsx                # External landing page
    │   │
    │   ├── (main)/                     # Main route group
    │   │   ├── auth/                   # Authentication routes
    │   │   │   ├── _components/        # Auth components
    │   │   │   │   ├── login-form.tsx
    │   │   │   │   ├── register-form.tsx
    │   │   │   │   └── social-auth/
    │   │   │   │       └── google-button.tsx
    │   │   │   │
    │   │   │   ├── v1/                 # Auth version 1
    │   │   │   │   ├── login/
    │   │   │   │   │   └── page.tsx
    │   │   │   │   └── register/
    │   │   │   │       └── page.tsx
    │   │   │   │
    │   │   │   └── v2/                 # Auth version 2
    │   │   │       ├── layout.tsx
    │   │   │       ├── login/
    │   │   │       │   └── page.tsx
    │   │   │       └── register/
    │   │   │           └── page.tsx
    │   │   │
    │   │   ├── dashboard/              # Dashboard routes
    │   │   │   ├── _components/         # Dashboard components
    │   │   │   │   └── sidebar/        # Sidebar components
    │   │   │   │       ├── account-switcher.tsx
    │   │   │   │       ├── app-sidebar.tsx
    │   │   │   │       ├── layout-controls.tsx
    │   │   │   │       ├── nav-documents.tsx
    │   │   │   │       ├── nav-main.tsx
    │   │   │   │       ├── nav-secondary.tsx
    │   │   │   │       ├── nav-user.tsx
    │   │   │   │       ├── search-dialog.tsx
    │   │   │   │       └── theme-switcher.tsx
    │   │   │   │
    │   │   │   ├── [...not-found]/     # Catch-all not found
    │   │   │   │   └── page.tsx
    │   │   │   │
    │   │   │   ├── coming-soon/        # Coming soon page
    │   │   │   │   └── page.tsx
    │   │   │   │
    │   │   │   ├── crm/                # CRM Dashboard
    │   │   │   │   ├── _components/
    │   │   │   │   │   ├── columns.crm.tsx
    │   │   │   │   │   ├── crm.config.ts
    │   │   │   │   │   ├── insight-cards.tsx
    │   │   │   │   │   ├── operational-cards.tsx
    │   │   │   │   │   ├── overview-cards.tsx
    │   │   │   │   │   ├── schema.ts
    │   │   │   │   │   └── table-cards.tsx
    │   │   │   │   └── page.tsx
    │   │   │   │
    │   │   │   ├── default/            # Default Dashboard
    │   │   │   │   ├── _components/
    │   │   │   │   │   ├── chart-area-interactive.tsx
    │   │   │   │   │   ├── columns.tsx
    │   │   │   │   │   ├── data-table.tsx
    │   │   │   │   │   ├── data.json
    │   │   │   │   │   ├── schema.ts
    │   │   │   │   │   ├── section-cards.tsx
    │   │   │   │   │   └── table-cell-viewer.tsx
    │   │   │   │   └── page.tsx
    │   │   │   │
    │   │   │   ├── finance/            # Finance Dashboard
    │   │   │   │   ├── _components/
    │   │   │   │   │   ├── card-overview.tsx
    │   │   │   │   │   ├── cash-flow-overview.tsx
    │   │   │   │   │   ├── income-reliability.tsx
    │   │   │   │   │   ├── kpis/
    │   │   │   │   │   │   ├── monthly-cash-flow.tsx
    │   │   │   │   │   │   ├── net-worth.tsx
    │   │   │   │   │   │   ├── primary-account.tsx
    │   │   │   │   │   │   └── savings-rate.tsx
    │   │   │   │   │   └── spending-breakdown.tsx
    │   │   │   │   └── page.tsx
    │   │   │   │
    │   │   │   ├── layout.tsx          # Dashboard layout
    │   │   │   └── page.tsx            # Dashboard index
    │   │   │
    │   │   └── unauthorized/           # Unauthorized page
    │   │       └── page.tsx
    │   │
    │   ├── favicon.ico                 # Site favicon
    │   ├── globals.css                 # Global styles
    │   ├── layout.tsx                  # Root layout
    │   └── not-found.tsx               # 404 page
    │
    ├── components/                     # Shared components
    │   ├── data-table/                 # Data table components
    │   │   ├── data-table-column-header.tsx
    │   │   ├── data-table-pagination.tsx
    │   │   ├── data-table-view-options.tsx
    │   │   ├── data-table.tsx
    │   │   ├── drag-column.tsx
    │   │   ├── draggable-row.tsx
    │   │   └── table-utils.ts
    │   │
    │   ├── simple-icon.tsx             # Simple icon component
    │   │
    │   └── ui/                         # Shadcn UI components
    │       ├── accordion.tsx
    │       ├── alert-dialog.tsx
    │       ├── alert.tsx
    │       ├── aspect-ratio.tsx
    │       ├── avatar.tsx
    │       ├── badge.tsx
    │       ├── breadcrumb.tsx
    │       ├── button-group.tsx
    │       ├── button.tsx
    │       ├── calendar.tsx
    │       ├── card.tsx
    │       ├── carousel.tsx
    │       ├── chart.tsx
    │       ├── checkbox.tsx
    │       ├── collapsible.tsx
    │       ├── command.tsx
    │       ├── context-menu.tsx
    │       ├── dialog.tsx
    │       ├── drawer.tsx
    │       ├── dropdown-menu.tsx
    │       ├── empty.tsx
    │       ├── field.tsx
    │       ├── form.tsx
    │       ├── hover-card.tsx
    │       ├── input-group.tsx
    │       ├── input-otp.tsx
    │       ├── input.tsx
    │       ├── item.tsx
    │       ├── kbd.tsx
    │       ├── label.tsx
    │       ├── menubar.tsx
    │       ├── navigation-menu.tsx
    │       ├── pagination.tsx
    │       ├── popover.tsx
    │       ├── progress.tsx
    │       ├── radio-group.tsx
    │       ├── resizable.tsx
    │       ├── scroll-area.tsx
    │       ├── select.tsx
    │       ├── separator.tsx
    │       ├── sheet.tsx
    │       ├── sidebar.tsx
    │       ├── skeleton.tsx
    │       ├── slider.tsx
    │       ├── sonner.tsx
    │       ├── spinner.tsx
    │       ├── switch.tsx
    │       ├── table.tsx
    │       ├── tabs.tsx
    │       ├── textarea.tsx
    │       ├── toggle-group.tsx
    │       ├── toggle.tsx
    │       └── tooltip.tsx
    │
    ├── config/                         # Configuration files
    │   └── app-config.ts               # App configuration
    │
    ├── data/                           # Static data
    │   └── users.ts                    # User data
    │
    ├── hooks/                          # Custom React hooks
    │   ├── use-data-table-instance.ts  # Data table hook
    │   └── use-mobile.ts               # Mobile detection hook
    │
    ├── lib/                            # Utility libraries
    │   ├── cookie.client.ts            # Cookie utilities (client)
    │   ├── fonts/                      # Font configuration
    │   │   └── registry.ts             # Font registry
    │   ├── local-storage.client.ts     # LocalStorage utilities (client)
    │   ├── preferences/                # User preferences
    │   │   ├── layout-utils.ts         # Layout utilities
    │   │   ├── layout.ts               # Layout preferences
    │   │   ├── preferences-config.ts   # Preferences config
    │   │   ├── preferences-storage.ts  # Preferences storage
    │   │   ├── theme-utils.ts          # Theme utilities
    │   │   └── theme.ts                # Theme preferences
    │   └── utils.ts                    # General utilities
    │
    ├── navigation/                     # Navigation configuration
    │   └── sidebar/
    │       └── sidebar-items.ts        # Sidebar navigation items
    │
    ├── proxy.disabled.ts               # Proxy configuration (disabled)
    │
    ├── scripts/                        # Build/utility scripts
    │   ├── generate-theme-presets.ts  # Theme preset generator
    │   └── theme-boot.tsx              # Theme boot script
    │
    ├── server/                         # Server-side code
    │   └── server-actions.ts           # Server actions
    │
    ├── stores/                         # State management (Zustand)
    │   └── preferences/
    │       ├── preferences-provider.tsx # Preferences provider
    │       └── preferences-store.ts    # Preferences store
    │
    └── styles/                         # Global styles
        └── presets/                    # Theme presets
            ├── brutalist.css           # Brutalist theme
            ├── soft-pop.css            # Soft Pop theme
            └── tangerine.css           # Tangerine theme
```

## Project Structure Overview

### Architecture Pattern
This project follows a **colocation-based architecture** where:
- Each feature keeps its own pages, components, and logic inside its route folder
- Shared UI, hooks, and configuration live at the top level
- Makes the codebase modular, scalable, and easier to maintain

### Key Directories

1. **`src/app/`** - Next.js App Router structure
   - Route groups: `(external)`, `(main)`
   - Feature-based organization with colocated components

2. **`src/components/`** - Shared components
   - `data-table/` - Reusable data table components
   - `ui/` - Shadcn UI component library (50+ components)

3. **`src/lib/`** - Utility libraries
   - Preferences system (theme, layout)
   - Font management
   - Client-side utilities

4. **`src/stores/`** - State management
   - Zustand stores for preferences

5. **`src/styles/`** - Theme system
   - Multiple theme presets (Brutalist, Soft Pop, Tangerine)

### Technology Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4
- **UI Components**: Shadcn UI
- **Forms**: React Hook Form + Zod
- **State**: Zustand
- **Tables**: TanStack Table
- **Linting**: Biome
- **Git Hooks**: Husky

### Dashboard Variants

1. **Default Dashboard** (`/dashboard/default`)
2. **CRM Dashboard** (`/dashboard/crm`)
3. **Finance Dashboard** (`/dashboard/finance`)

### Authentication

- Two versions: `v1` and `v2`
- Social auth support (Google)
- Login and registration forms

---

*Generated: December 2024*

