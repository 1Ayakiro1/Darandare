'use client';

import * as React from 'react';
import { Column } from '@tanstack/react-table';
import { ArrowDown, ArrowUp, CaretUpDown } from '@phosphor-icons/react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

interface DataTableColumnHeaderProps<TData, TValue>
  extends React.HTMLAttributes<HTMLDivElement> {
  column: Column<TData, TValue>;
  title: string;
}

export function DataTableColumnHeader<TData, TValue>({
  column,
  title,
  className,
}: DataTableColumnHeaderProps<TData, TValue>) {
  if (!column.getCanSort()) {
    return <div className={cn(className)}>{title}</div>;
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      className={cn('-ml-3 h-8 data-[state=open]:bg-accent', className)}
      onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
    >
      <span>{title}</span>
      {column.getIsSorted() === 'desc' ? (
        <ArrowDown size={16} className="ml-2" />
      ) : column.getIsSorted() === 'asc' ? (
        <ArrowUp size={16} className="ml-2" />
      ) : (
        <CaretUpDown size={16} className="ml-2" />
      )}
    </Button>
  );
}

