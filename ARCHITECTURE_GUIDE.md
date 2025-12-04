# Architecture Guide - Admin Frontend

**Framework**: Next.js 15 (App Router), TypeScript, Tailwind CSS v4  
**State Management**: React Query (TanStack Query), Zustand  
**Validation**: Zod  
**UI Components**: Shadcn UI

---

## Table of Contents

1. [Core Principles](#core-principles)
2. [Server/Client Component Pattern](#serverclient-component-pattern)
3. [Data Fetching Architecture](#data-fetching-architecture)
4. [File Structure & Naming Conventions](#file-structure--naming-conventions)
5. [Component Patterns](#component-patterns)
6. [React Query Integration](#react-query-integration)
7. [Type Safety](#type-safety)
8. [Error Handling](#error-handling)
9. [Implementation Checklist](#implementation-checklist)
10. [Code Examples](#code-examples)

---

## Core Principles

### 1. Server Components First
- **Always start with Server Components** for data fetching
- Use Client Components only when needed (interactivity, hooks, browser APIs)
- Server Components fetch data, Client Components handle interactivity

### 2. Zero Client-Side Loading States on Initial Load
- All initial data must be fetched server-side
- Pass `initialData` to client components for hydration
- Eliminate loading spinners on page load

### 3. Hybrid Approach
- **Server**: Initial data fetching, SEO, fast TTFB
- **Client**: Real-time updates, interactivity, mutations
- React Query handles client-side hydration and polling

### 4. Type Safety Throughout
- Consistent typing across server and client
- Zod schemas for validation
- Type-safe API responses

---

## Server/Client Component Pattern

### Pattern Overview

```
┌─────────────────────────────────────┐
│   Page (Server Component)          │
│   - Fetches initialData            │
│   - Passes to Client Wrapper        │
└──────────────┬──────────────────────┘
               │
               ▼
┌─────────────────────────────────────┐
│   *PageClient (Client Component)   │
│   - Accepts initialData prop        │
│   - Uses React Query with initialData│
│   - Handles loading/error states    │
│   - Renders child components         │
└──────────────┬──────────────────────┘
               │
               ▼
┌─────────────────────────────────────┐
│   Child Components                  │
│   - Receive hydrated data           │
│   - Handle UI/interactions          │
└─────────────────────────────────────┘
```

### Rules

1. **Page Component**: Always a Server Component (`async`)
2. **Client Wrapper**: Named `*PageClient.tsx` or `*Wrapper.tsx`
3. **Data Flow**: Server → Client → Children
4. **No Direct API Calls**: Client components use React Query hooks

---

## Data Fetching Architecture

### 1. Server-Side Service (`*.server.ts`)

**Location**: `src/services/[module]/[entity].server.ts`

**Pattern**:
```typescript
import { cookies } from "next/headers";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

export const [entity]ServerService = {
  /**
   * Get all [entities] (server-side)
   */
  getAll: async (): Promise<[Entity][]> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(`${API_BASE_URL}/[endpoint]`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      cache: "no-store", // Always fetch fresh data
    });

    if (!response.ok) {
      if (response.status === 401) {
        return []; // Not authenticated
      }
      throw new Error(`Failed to fetch [entities]: ${response.statusText}`);
    }

    const data = await response.json();
    // Map/transform data if needed
    return data;
  },

  /**
   * Get [entity] by ID (server-side)
   */
  getById: async (id: string): Promise<[Entity] | null> => {
    // Similar pattern...
  },
};
```

**Key Points**:
- Use `next/headers` `cookies()` for authentication
- Always use `cache: "no-store"` for fresh data
- Handle 401 (unauthorized) gracefully
- Return typed data matching client expectations
- Map/transform API responses if needed

### 2. Client-Side Service (`*.service.ts`)

**Location**: `src/services/[module]/[entity].service.ts`

**Pattern**:
```typescript
import axios from "axios";
import { [Entity] } from "@/types/[entity]";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

export const [entity]Service = {
  getAll: async (): Promise<[Entity][]> => {
    const response = await axios.get(`${API_BASE_URL}/[endpoint]`);
    return response.data;
  },

  getById: async (id: string): Promise<[Entity]> => {
    const response = await axios.get(`${API_BASE_URL}/[endpoint]/${id}`);
    return response.data;
  },

  create: async (data: Create[Entity]Dto): Promise<[Entity]> => {
    const response = await axios.post(`${API_BASE_URL}/[endpoint]`, data);
    return response.data;
  },

  update: async (id: string, data: Update[Entity]Dto): Promise<[Entity]> => {
    const response = await axios.put(`${API_BASE_URL}/[endpoint]/${id}`, data);
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await axios.delete(`${API_BASE_URL}/[endpoint]/${id}`);
  },
};
```

**Key Points**:
- Use `axios` for client-side requests
- Axios interceptor handles 401 redirects automatically
- Return typed responses

### 3. React Query Hook (`use-[entity].ts`)

**Location**: `src/hooks/[module]/use-[entity].ts`

**Pattern**:
```typescript
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { [entity]Service } from "@/services/[module]/[entity].service";
import { [Entity] } from "@/types/[entity]";

export const [entity]QueryKeys = {
  all: ["[entities]"] as const,
  lists: () => [...[entity]QueryKeys.all, "list"] as const,
  list: (filters?: string) => [...[entity]QueryKeys.lists(), { filters }] as const,
  details: () => [...[entity]QueryKeys.all, "detail"] as const,
  detail: (id: string) => [...[entity]QueryKeys.details(), id] as const,
};

export function use[Entities](
  initialData?: [Entity][],
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: [entity]QueryKeys.lists(),
    queryFn: () => [entity]Service.getAll(),
    initialData,
    initialDataUpdatedAt,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // Poll every 60 seconds
  });
}

export function use[Entity]ById(
  id: string,
  enabled = true,
  initialData?: [Entity] | null,
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: [entity]QueryKeys.detail(id),
    queryFn: () => [entity]Service.getById(id),
    enabled: enabled && !!id,
    initialData,
    initialDataUpdatedAt,
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
  });
}

export function useCreate[Entity]() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: [entity]Service.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [entity]QueryKeys.lists() });
    },
  });
}

export function useUpdate[Entity]() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Update[Entity]Dto }) =>
      [entity]Service.update(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [entity]QueryKeys.lists() });
      queryClient.invalidateQueries({ queryKey: [entity]QueryKeys.detail(variables.id) });
    },
  });
}

export function useDelete[Entity]() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: [entity]Service.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [entity]QueryKeys.lists() });
    },
  });
}
```

**Key Points**:
- Accept `initialData` and `initialDataUpdatedAt` for hydration
- Use structured query keys for cache management
- Set appropriate `staleTime` and `refetchInterval`
- Invalidate queries on mutations
- Use `enabled` flag for conditional fetching

---

## File Structure & Naming Conventions

### Directory Structure

```
src/
├── app/
│   └── (main)/
│       └── platform/
│           └── [module]/
│               └── [entity]/
│                   ├── page.tsx                    # Server Component
│                   ├── _components/
│                   │   ├── [entity]-page-client.tsx # Client Wrapper
│                   │   ├── data-table.tsx          # Data Table
│                   │   ├── columns.tsx             # Column Definitions
│                   │   └── [action]-dialog.tsx     # Action Dialogs
│                   └── [id]/
│                       ├── page.tsx                # Detail Server Component
│                       └── _components/
│                           └── [entity]-details-page-client.tsx
├── services/
│   ├── [module]/
│   │   ├── [entity].server.ts      # Server-side service
│   │   └── [entity].service.ts     # Client-side service
├── hooks/
│   └── [module]/
│       └── use-[entity].ts         # React Query hooks
└── types/
    └── [entity].ts                 # TypeScript types
```

### Naming Conventions

1. **Server Components**: `page.tsx` (no prefix)
2. **Client Wrappers**: `*-page-client.tsx` or `*-wrapper.tsx`
3. **Server Services**: `*.server.ts`
4. **Client Services**: `*.service.ts`
5. **Hooks**: `use-*.ts`
6. **Types**: `*.ts` in `types/` directory
7. **Components**: PascalCase (e.g., `DataTable.tsx`)
8. **Files**: kebab-case (e.g., `data-table.tsx`)

---

## Component Patterns

### 1. List Page Pattern

**Server Component** (`page.tsx`):
```typescript
import { [entity]ServerService } from "@/services/[module]/[entity].server";
import { [Entity]PageClient } from "./_components/[entity]-page-client";

export default async function [Entity]Page() {
  // Fetch initial data server-side
  const initialData = await [entity]ServerService.getAll();

  return <[Entity]PageClient initialData={initialData} />;
}
```

**Client Wrapper** (`[entity]-page-client.tsx`):
```typescript
"use client";

import { [Entity] } from "@/types/[entity]";
import { use[Entities] } from "@/hooks/[module]/use-[entity]";
import { DataTable } from "./data-table";

interface [Entity]PageClientProps {
  initialData: [Entity][];
}

export function [Entity]PageClient({ initialData }: [Entity]PageClientProps) {
  const { data, isLoading, error } = use[Entities](initialData);

  // Use queryData ?? initialData pattern
  const currentData = data ?? initialData;

  if (error && currentData.length === 0) {
    return <div>Error loading data</div>;
  }

  return (
    <div>
      <DataTable data={currentData} />
    </div>
  );
}
```

### 2. Detail Page Pattern

**Server Component** (`[id]/page.tsx`):
```typescript
import { [entity]ServerService } from "@/services/[module]/[entity].server";
import { [Entity]DetailsPageClient } from "./_components/[entity]-details-page-client";

export default async function [Entity]DetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  // Fetch all required data server-side
  const [initial[Entity], initialRelatedData] = await Promise.all([
    [entity]ServerService.getById(id),
    [entity]ServerService.getRelatedData(id),
  ]);

  if (!initial[Entity]) {
    notFound();
  }

  return (
    <[Entity]DetailsPageClient
      id={id}
      initial[Entity]={initial[Entity]}
      initialRelatedData={initialRelatedData}
    />
  );
}
```

**Client Wrapper** (`[entity]-details-page-client.tsx`):
```typescript
"use client";

import { [Entity] } from "@/types/[entity]";
import { use[Entity]ById } from "@/hooks/[module]/use-[entity]";
import { [Entity]Details } from "./[entity]-details";

interface [Entity]DetailsPageClientProps {
  id: string;
  initial[Entity]: [Entity];
  initialRelatedData?: RelatedData[];
}

export function [Entity]DetailsPageClient({
  id,
  initial[Entity],
  initialRelatedData,
}: [Entity]DetailsPageClientProps) {
  const { data, isLoading, error } = use[Entity]ById(id, true, initial[Entity]);

  // Use queryData ?? initialData pattern
  const current[Entity] = data ?? initial[Entity];

  if (isLoading && !initial[Entity]) {
    return <div>Loading...</div>;
  }

  if (error && !current[Entity]) {
    return <div>Error loading data</div>;
  }

  return <[Entity]Details [entity]={current[Entity]} />;
}
```

### 3. Data Table Pattern

**Data Table Component** (`data-table.tsx`):
```typescript
"use client";

import { [Entity] } from "@/types/[entity]";
import { useDataTableInstance } from "@/hooks/use-data-table-instance";
import { columns } from "./columns";

interface DataTableProps {
  data: [Entity][];
  initialData?: [Entity][]; // For server-side data
}

export function DataTable({ data, initialData }: DataTableProps) {
  const table = useDataTableInstance({
    data: data ?? initialData ?? [],
    columns,
    initialColumnVisibility: {
      createdAt: false, // Hide by default
    },
  });

  return (
    <div>
      {/* Table implementation */}
    </div>
  );
}
```

**Key Points**:
- Accept both `data` (from React Query) and `initialData` (from server)
- Use `data ?? initialData ?? []` pattern
- Configure `initialColumnVisibility` for hidden columns

### 4. Action Column Pattern

**Columns Definition** (`columns.tsx`):
```typescript
"use client";

import { ColumnDef } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal } from "lucide-react";

export const columns: ColumnDef<[Entity]>[] = [
  // ... other columns
  {
    id: "actions",
    cell: ({ row }) => {
      const [entity] = row.original;

      return (
        <div className="flex items-center gap-2">
          {/* Core actions - directly visible */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleView([entity].id)}
          >
            View
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleEdit([entity].id)}
          >
            Edit
          </Button>

          {/* Less frequent actions - in dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={() => handleExport([entity].id)}>
                Export
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleDelete([entity].id)}>
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      );
    },
  },
];
```

**Key Points**:
- Show core actions (View, Edit, Approve, Reject) as direct buttons
- Move less frequent actions to dropdown menu
- Use consistent button styling

---

## React Query Integration

### Query Configuration

```typescript
{
  queryKey: [entity]QueryKeys.lists(),
  queryFn: () => [entity]Service.getAll(),
  initialData,                    // Server-side data
  initialDataUpdatedAt,           // Timestamp for cache
  staleTime: 30 * 1000,          // 30 seconds
  refetchInterval: 60 * 1000,    // Poll every 60 seconds
}
```

### Data Resolution Pattern

```typescript
// Always use this pattern
const currentData = queryData ?? initialData ?? [];

// Check loading state
if (isLoading && !initialData) {
  // Show loading only if no initial data
}

// Check error state
if (error && currentData.length === 0) {
  // Show error only if no data available
}
```

### Mutation Pattern

```typescript
const mutation = useMutation({
  mutationFn: [entity]Service.create,
  onSuccess: () => {
    // Invalidate queries
    queryClient.invalidateQueries({ queryKey: [entity]QueryKeys.lists() });
    
    // Show success toast
    toast.success("[Entity] created successfully");
  },
  onError: (error) => {
    // Show error toast
    toast.error("Failed to create [entity]");
  },
});
```

---

## Type Safety

### Type Definitions

**Location**: `src/types/[entity].ts`

```typescript
export interface [Entity] {
  id: string;
  name: string;
  // ... other fields
  createdAt: string;
  updatedAt: string;
}

export interface Create[Entity]Dto {
  name: string;
  // ... required fields
}

export interface Update[Entity]Dto {
  name?: string;
  // ... optional fields
}
```

### Zod Schemas

**Location**: Component `schema.ts` files

```typescript
import { z } from "zod";

export const [entity]Schema = z.object({
  name: z.string().min(1, "Name is required"),
  // ... other validations
});

export type [Entity]FormData = z.infer<typeof [entity]Schema>;
```

### Type Consistency

- Server services return typed data
- Client services use typed requests/responses
- React Query hooks are fully typed
- Components use typed props

---

## Error Handling

### Server-Side Error Handling

```typescript
try {
  const data = await [entity]ServerService.getAll();
  return data;
} catch (error) {
  console.error("Failed to fetch [entities]:", error);
  // Return empty array or null
  return [];
}
```

### Client-Side Error Handling

```typescript
const { data, error, isLoading } = use[Entities](initialData);

if (error && !data) {
  return <ErrorComponent message="Failed to load data" />;
}

// Always check for data availability
const currentData = data ?? initialData ?? [];
```

### Error Boundaries

- Implement error boundaries for component trees
- Handle 401 (unauthorized) gracefully
- Show user-friendly error messages
- Log errors for debugging

---

## Implementation Checklist

### For New List Page

- [ ] Create type definitions (`types/[entity].ts`)
- [ ] Create server service (`services/[module]/[entity].server.ts`)
- [ ] Create client service (`services/[module]/[entity].service.ts`)
- [ ] Create React Query hook (`hooks/[module]/use-[entity].ts`)
- [ ] Create page component (`app/.../[entity]/page.tsx`) - Server Component
- [ ] Create client wrapper (`_components/[entity]-page-client.tsx`)
- [ ] Create data table (`_components/data-table.tsx`)
- [ ] Create columns (`_components/columns.tsx`)
- [ ] Configure `initialColumnVisibility` for hidden columns
- [ ] Show core actions directly, move others to dropdown
- [ ] Test server-side data loading
- [ ] Test client-side hydration
- [ ] Test real-time updates

### For New Detail Page

- [ ] Create detail page (`app/.../[entity]/[id]/page.tsx`) - Server Component
- [ ] Fetch all required data server-side (main entity + related data)
- [ ] Create client wrapper (`_components/[entity]-details-page-client.tsx`)
- [ ] Create detail component (`_components/[entity]-details.tsx`)
- [ ] Use `use[Entity]ById` hook with `initialData`
- [ ] Handle loading/error states
- [ ] Test server-side data loading
- [ ] Test client-side hydration

### For New Action Dialog

- [ ] Create dialog component (`_components/[action]-dialog.tsx`)
- [ ] Create Zod schema for validation
- [ ] Use React Hook Form with Zod resolver
- [ ] Create mutation hook
- [ ] Handle success/error with toast notifications
- [ ] Invalidate queries on success

---

## Code Examples

### Complete List Page Example

**1. Types** (`types/example.ts`):
```typescript
export interface Example {
  id: string;
  name: string;
  status: "active" | "inactive";
  createdAt: string;
}
```

**2. Server Service** (`services/example.server.ts`):
```typescript
import { cookies } from "next/headers";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

export const exampleServerService = {
  getAll: async (): Promise<Example[]> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    const response = await fetch(`${API_BASE_URL}/examples`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      cache: "no-store",
    });

    if (!response.ok) {
      if (response.status === 401) {
        return [];
      }
      throw new Error(`Failed to fetch examples: ${response.statusText}`);
    }

    return await response.json();
  },
};
```

**3. Client Service** (`services/example.service.ts`):
```typescript
import axios from "axios";
import { Example } from "@/types/example";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

export const exampleService = {
  getAll: async (): Promise<Example[]> => {
    const response = await axios.get(`${API_BASE_URL}/examples`);
    return response.data;
  },
};
```

**4. React Query Hook** (`hooks/use-example.ts`):
```typescript
import { useQuery } from "@tanstack/react-query";
import { exampleService } from "@/services/example.service";
import { Example } from "@/types/example";

export const exampleQueryKeys = {
  all: ["examples"] as const,
  lists: () => [...exampleQueryKeys.all, "list"] as const,
};

export function useExamples(
  initialData?: Example[],
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: exampleQueryKeys.lists(),
    queryFn: () => exampleService.getAll(),
    initialData,
    initialDataUpdatedAt,
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
  });
}
```

**5. Page Component** (`app/.../examples/page.tsx`):
```typescript
import { exampleServerService } from "@/services/example.server";
import { ExamplesPageClient } from "./_components/examples-page-client";

export default async function ExamplesPage() {
  const initialData = await exampleServerService.getAll();

  return <ExamplesPageClient initialData={initialData} />;
}
```

**6. Client Wrapper** (`_components/examples-page-client.tsx`):
```typescript
"use client";

import { Example } from "@/types/example";
import { useExamples } from "@/hooks/use-example";
import { DataTable } from "./data-table";

interface ExamplesPageClientProps {
  initialData: Example[];
}

export function ExamplesPageClient({ initialData }: ExamplesPageClientProps) {
  const { data, isLoading, error } = useExamples(initialData);

  const currentData = data ?? initialData;

  if (error && currentData.length === 0) {
    return <div>Error loading examples</div>;
  }

  return (
    <div>
      <DataTable data={currentData} initialData={initialData} />
    </div>
  );
}
```

**7. Data Table** (`_components/data-table.tsx`):
```typescript
"use client";

import { Example } from "@/types/example";
import { useDataTableInstance } from "@/hooks/use-data-table-instance";
import { columns } from "./columns";

interface DataTableProps {
  data: Example[];
  initialData?: Example[];
}

export function DataTable({ data, initialData }: DataTableProps) {
  const table = useDataTableInstance({
    data: data ?? initialData ?? [],
    columns,
    initialColumnVisibility: {
      createdAt: false,
    },
  });

  return (
    <div>
      {/* Table implementation */}
    </div>
  );
}
```

---

## Best Practices Summary

1. ✅ **Always fetch initial data server-side**
2. ✅ **Use Server Components for data fetching**
3. ✅ **Create client wrappers for interactivity**
4. ✅ **Pass `initialData` to React Query hooks**
5. ✅ **Use `queryData ?? initialData` pattern**
6. ✅ **Configure `initialColumnVisibility` for hidden columns**
7. ✅ **Show core actions directly, move others to dropdown**
8. ✅ **Handle loading states: `isLoading && !initialData`**
9. ✅ **Handle error states: `error && !data`**
10. ✅ **Invalidate queries on mutations**
11. ✅ **Use structured query keys**
12. ✅ **Set appropriate `staleTime` and `refetchInterval`**
13. ✅ **Maintain type safety throughout**
14. ✅ **Use Zod for validation**
15. ✅ **Show toast notifications for mutations**

---

## Common Pitfalls to Avoid

1. ❌ **Don't fetch data in client components on initial load**
2. ❌ **Don't show loading spinners when `initialData` exists**
3. ❌ **Don't forget to pass `initialData` to React Query hooks**
4. ❌ **Don't use `data` directly without fallback to `initialData`**
5. ❌ **Don't forget to invalidate queries on mutations**
6. ❌ **Don't mix server and client component patterns**
7. ❌ **Don't forget to handle 401 errors gracefully**
8. ❌ **Don't skip type definitions**
9. ❌ **Don't forget to configure `initialColumnVisibility`**
10. ❌ **Don't hide core actions in dropdown menus**

---

**Last Updated**: Current Session  
**Version**: 1.0  
**Status**: ✅ Active

