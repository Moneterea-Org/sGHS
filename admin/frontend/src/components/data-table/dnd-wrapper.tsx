"use client";

import * as React from "react";

import {
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  DndContext,
  closestCenter,
  type DragEndEvent,
} from "@dnd-kit/core";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import { arrayMove } from "@dnd-kit/sortable";

interface DndWrapperProps<TData> {
  children: React.ReactNode;
  dataIds: (string | number)[];
  onReorder?: (newData: TData[]) => void;
  tableData: TData[];
  sortableId: string;
}

export function DndWrapper<TData>({
  children,
  dataIds,
  onReorder,
  tableData,
  sortableId,
}: DndWrapperProps<TData>) {
  // Hooks must be called at top level of component
  const sensors = useSensors(
    useSensor(MouseSensor, {}),
    useSensor(TouchSensor, {}),
    useSensor(KeyboardSensor, {})
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = dataIds.indexOf(active.id);
      const newIndex = dataIds.indexOf(over.id);
      const newData = arrayMove(tableData, oldIndex, newIndex);
      onReorder?.(newData);
    }
  }

  return (
    <DndContext
      collisionDetection={closestCenter}
      modifiers={[restrictToVerticalAxis]}
      onDragEnd={handleDragEnd}
      sensors={sensors}
      id={sortableId}
    >
      {children}
    </DndContext>
  );
}

