import * as React from "react";
import dynamic from "next/dynamic";

import {
  ColumnDef,
  flexRender,
  type Table as TanStackTable,
} from "@tanstack/react-table";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

// Lazy load DnD functionality only when needed (saves ~50KB)
const DraggableRow = dynamic(
  () => import("./draggable-row").then((mod) => ({ default: mod.DraggableRow })),
  { ssr: false }
);

// Lazy load DnD wrapper component (hooks are called at top level in that component)
const DndWrapper = dynamic(
  () => import("./dnd-wrapper").then((mod) => ({ default: mod.DndWrapper })),
  { ssr: false }
);

interface DataTableProps<TData, TValue> {
  table: TanStackTable<TData>;
  columns: ColumnDef<TData, TValue>[];
  dndEnabled?: boolean;
  onReorder?: (newData: TData[]) => void;
}

type UniqueIdentifier = string | number;

function renderTableBody<TData, TValue>({
  table,
  columns,
  dndEnabled,
  dataIds,
}: {
  table: TanStackTable<TData>;
  columns: ColumnDef<TData, TValue>[];
  dndEnabled: boolean;
  dataIds: UniqueIdentifier[];
}) {
  if (!table.getRowModel().rows.length) {
    return (
      <TableRow>
        <TableCell colSpan={columns.length} className="h-24 text-center">
          No results.
        </TableCell>
      </TableRow>
    );
  }

  // Non-DnD rendering (always available)
  const regularRows = table.getRowModel().rows.map((row) => (
    <TableRow key={row.id} data-state={row.getIsSelected() && "selected"}>
      {row.getVisibleCells().map((cell) => (
        <TableCell key={cell.id}>
          {flexRender(cell.column.columnDef.cell, cell.getContext())}
        </TableCell>
      ))}
    </TableRow>
  ));

  // If DnD is not enabled, return regular rows immediately
  if (!dndEnabled) {
    return <>{regularRows}</>;
  }

  // DnD rendering (lazy loaded)
  return (
    <React.Suspense fallback={<>{regularRows}</>}>
      <DndSortableWrapper dataIds={dataIds}>
        {table.getRowModel().rows.map((row) => (
          <DraggableRow key={row.id} row={row} />
        ))}
      </DndSortableWrapper>
    </React.Suspense>
  );
}

// Wrapper component for DnD sortable context (lazy loaded)
function DndSortableWrapper({
  children,
  dataIds,
}: {
  children: React.ReactNode;
  dataIds: UniqueIdentifier[];
}) {
  const [DndSortableComponents, setDndSortableComponents] = React.useState<{
    SortableContext: typeof import("@dnd-kit/sortable").SortableContext;
    verticalListSortingStrategy: typeof import("@dnd-kit/sortable").verticalListSortingStrategy;
  } | null>(null);

  React.useEffect(() => {
    import("@dnd-kit/sortable").then((sortableMod) => {
      setDndSortableComponents({
        SortableContext: sortableMod.SortableContext,
        verticalListSortingStrategy: sortableMod.verticalListSortingStrategy,
      });
    });
  }, []);

  if (!DndSortableComponents) {
    return <>{children}</>;
  }

  return (
    <DndSortableComponents.SortableContext
      items={dataIds}
      strategy={DndSortableComponents.verticalListSortingStrategy}
    >
      {children}
    </DndSortableComponents.SortableContext>
  );
}


export function DataTable<TData, TValue>({
  table,
  columns,
  dndEnabled = false,
  onReorder,
}: DataTableProps<TData, TValue>) {
  const dataIds: UniqueIdentifier[] = table
    .getRowModel()
    .rows.map((row) => row.id as UniqueIdentifier);
  const sortableId = React.useId();

  const tableContent = (
    <Table>
      <TableHeader className="bg-muted sticky top-0 z-10">
        {table.getHeaderGroups().map((headerGroup) => (
          <TableRow key={headerGroup.id}>
            {headerGroup.headers.map((header) => {
              return (
                <TableHead key={header.id} colSpan={header.colSpan}>
                  {header.isPlaceholder
                    ? null
                    : flexRender(
                        header.column.columnDef.header,
                        header.getContext()
                      )}
                </TableHead>
              );
            })}
          </TableRow>
        ))}
      </TableHeader>
      <TableBody className="**:data-[slot=table-cell]:first:w-8">
        {renderTableBody({ table, columns, dndEnabled, dataIds })}
      </TableBody>
    </Table>
  );

  if (dndEnabled) {
    return (
      <React.Suspense fallback={tableContent}>
        <DndWrapper
          dataIds={dataIds}
          onReorder={onReorder}
          tableData={table.options.data}
          sortableId={sortableId}
        >
          {tableContent}
        </DndWrapper>
      </React.Suspense>
    );
  }

  // Fallback: render without DnD if not enabled
  return tableContent;
}
