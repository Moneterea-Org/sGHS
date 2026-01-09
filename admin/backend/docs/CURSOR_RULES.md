# Cursor Rules - Admin Frontend Architecture

## Core Principles

1. **Server Components First**: Always start with Server Components for data fetching
2. **Zero Client-Side Loading on Initial Load**: All initial data must be fetched server-side
3. **Hybrid Approach**: Server fetches initial data, Client handles interactivity via React Query
4. **Type Safety**: Consistent typing across server and client

## File Structure Pattern

```
app/[module]/[entity]/
├── page.tsx                    # Server Component - fetches initialData
├── _components/
│   ├── [entity]-page-client.tsx # Client Wrapper - accepts initialData
│   ├── data-table.tsx          # Data Table - accepts data & initialData
│   ├── columns.tsx             # Column definitions
│   └── [action]-dialog.tsx     # Action dialogs
```

## Implementation Pattern

### 1. Server Service (`*.server.ts`)
```typescript
import { cookies } from "next/headers";

export const [entity]ServerService = {
  getAll: async (): Promise<[Entity][]> => {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.getAll().map(c => `${c.name}=${c.value}`).join("; ");
    
    const response = await fetch(`${API_BASE_URL}/[endpoint]`, {
      method: "GET",
      headers: { "Content-Type": "application/json", Cookie: cookieHeader },
      cache: "no-store", // Always fresh
    });
    
    if (!response.ok) {
      if (response.status === 401) return [];
      throw new Error(`Failed: ${response.statusText}`);
    }
    
    return await response.json();
  },
};
```

### 2. React Query Hook (`use-[entity].ts`)
```typescript
export function use[Entities](
  initialData?: [Entity][],
  initialDataUpdatedAt?: number
) {
  return useQuery({
    queryKey: [[entity]QueryKeys.lists()],
    queryFn: () => [entity]Service.getAll(),
    initialData,
    initialDataUpdatedAt,
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
  });
}
```

### 3. Page Component (Server)
```typescript
export default async function [Entity]Page() {
  const initialData = await [entity]ServerService.getAll();
  return <[Entity]PageClient initialData={initialData} />;
}
```

### 4. Client Wrapper
```typescript
"use client";

export function [Entity]PageClient({ initialData }: { initialData: [Entity][] }) {
  const { data, isLoading, error } = use[Entities](initialData);
  const currentData = data ?? initialData; // Always use this pattern
  
  if (error && currentData.length === 0) return <Error />;
  
  return <DataTable data={currentData} initialData={initialData} />;
}
```

### 5. Data Table
```typescript
"use client";

export function DataTable({ data, initialData }: DataTableProps) {
  const table = useDataTableInstance({
    data: data ?? initialData ?? [],
    columns,
    initialColumnVisibility: { createdAt: false }, // Hide by default
  });
  
  return <div>{/* Table */}</div>;
}
```

## Data Resolution Pattern

**ALWAYS use this pattern:**
```typescript
const currentData = queryData ?? initialData ?? [];
```

**Loading state check:**
```typescript
if (isLoading && !initialData) {
  // Show loading only if no initial data
}
```

**Error state check:**
```typescript
if (error && currentData.length === 0) {
  // Show error only if no data available
}
```

## Action Column Pattern

**Show core actions directly, move others to dropdown:**
```typescript
{
  id: "actions",
  cell: ({ row }) => (
    <div className="flex items-center gap-2">
      {/* Core actions - visible */}
      <Button onClick={() => handleView(row.original.id)}>View</Button>
      <Button onClick={() => handleEdit(row.original.id)}>Edit</Button>
      
      {/* Less frequent - dropdown */}
      <DropdownMenu>
        <DropdownMenuTrigger><MoreHorizontal /></DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onClick={() => handleExport(row.original.id)}>Export</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  ),
}
```

## Column Visibility

**Hide columns by default:**
```typescript
initialColumnVisibility: {
  createdAt: false,
  updatedAt: false,
  // ... other columns to hide
}
```

## Mutation Pattern

```typescript
const mutation = useMutation({
  mutationFn: [entity]Service.create,
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: [entity]QueryKeys.lists() });
    toast.success("Created successfully");
  },
});
```

## Checklist for New Pages

### List Page
- [ ] Create `types/[entity].ts`
- [ ] Create `services/[module]/[entity].server.ts`
- [ ] Create `services/[module]/[entity].service.ts`
- [ ] Create `hooks/[module]/use-[entity].ts` with `initialData` support
- [ ] Create `page.tsx` (Server Component) - fetches `initialData`
- [ ] Create `[entity]-page-client.tsx` - accepts `initialData`
- [ ] Create `data-table.tsx` - accepts `data` and `initialData`
- [ ] Create `columns.tsx` - core actions visible, others in dropdown
- [ ] Configure `initialColumnVisibility`
- [ ] Use `data ?? initialData ?? []` pattern

### Detail Page
- [ ] Create `[id]/page.tsx` (Server Component) - fetches all required data
- [ ] Create `[entity]-details-page-client.tsx` - accepts `initialData`
- [ ] Use `use[Entity]ById` with `initialData`
- [ ] Use `data ?? initialData` pattern

## Rules

1. ✅ **Server Components fetch data, Client Components handle interactivity**
2. ✅ **Always pass `initialData` from server to client**
3. ✅ **Always use `queryData ?? initialData ?? []` pattern**
4. ✅ **Check `isLoading && !initialData` for loading states**
5. ✅ **Check `error && !data` for error states**
6. ✅ **Show core actions directly, move others to dropdown**
7. ✅ **Configure `initialColumnVisibility` for hidden columns**
8. ✅ **Invalidate queries on mutations**
9. ✅ **Use structured query keys**
10. ✅ **Set `staleTime` and `refetchInterval` appropriately**

## Anti-Patterns (Don't Do This)

1. ❌ Fetch data in client components on initial load
2. ❌ Show loading spinner when `initialData` exists
3. ❌ Use `data` directly without fallback to `initialData`
4. ❌ Forget to pass `initialData` to React Query hooks
5. ❌ Hide core actions in dropdown menus
6. ❌ Mix server and client component patterns incorrectly

