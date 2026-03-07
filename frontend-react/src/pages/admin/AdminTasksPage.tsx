import { useEffect, useState, useCallback, useMemo } from 'react';
import { Plus, Trash, DotsThree, Check, MagnifyingGlass } from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { DataTable } from '@/components/ui/data-table/data-table';
import { DataTableColumnHeader } from '@/components/ui/data-table/data-table-column-header';
import { DataTableFacetedFilter } from '@/components/ui/data-table/data-table-faceted-filter';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { adminPanelApi } from '@/api/adminPanel';
import { AdminCreateFAB } from '@/components/app-shell/AdminCreateFAB';
import { useAppShell } from '@/components/app-shell';
import { AdminHeaderTotal } from '@/components/admin/AdminHeaderTotal';
import { useTranslation } from '@/hooks/useTranslation';
import type { AdminTask } from '@/types/admin';

const PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;
const STATUSES = ['todo', 'in_progress', 'done', 'cancelled'] as const;
const LABELS = ['bug', 'feature', 'documentation', 'improvement', 'other'] as const;

// Localized options are built inside the component to use t()

export default function AdminTasksPage() {
  const { t } = useTranslation();
  const { setRightActions } = useAppShell();
  const [tasks, setTasks] = useState<AdminTask[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newTask, setNewTask] = useState({ title: '', description: '', priority: 'medium', label: '', status: 'todo' });

  const STATUS_OPTIONS = useMemo(() => STATUSES.map((status) => ({
    label: t(`admin.tasks.statuses.${status}`) || status.replace('_', ' '),
    value: status,
  })), [t]);

  const PRIORITY_OPTIONS = useMemo(() => PRIORITIES.map((priority) => ({
    label: t(`admin.tasks.priorities.${priority}`) || priority,
    value: priority,
  })), [t]);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminPanelApi<{ tasks: AdminTask[]; total: number }>(
        'tasks.list',
        { page, limit: 50 }
      );
      setTasks(data.tasks);
      setTotal(data.total);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  useEffect(() => {
    setRightActions(<AdminHeaderTotal total={total} />);
    return () => setRightActions(null);
  }, [total, setRightActions]);

  const handleCreate = async () => {
    if (!newTask.title.trim()) return;
    try {
      await adminPanelApi('tasks.create', {
        title: newTask.title.trim(),
        description: newTask.description.trim() || null,
        priority: newTask.priority,
        label: newTask.label || null,
        status: newTask.status,
      });
      toast.success(t('admin.tasks.created'));
      setCreateDialogOpen(false);
      setNewTask({ title: '', description: '', priority: 'medium', label: '', status: 'todo' });
      fetchTasks();
    } catch (e: any) {
      toast.error(e.message || t('common.error'));
    }
  };

  const handleStatusChange = async (taskId: string, newStatus: string) => {
    try {
      await adminPanelApi('tasks.update', { task_id: taskId, status: newStatus });
      fetchTasks();
    } catch (e: any) {
      toast.error(e.message || t('common.error'));
    }
  };

  const handleDelete = async (taskId: string) => {
    try {
      await adminPanelApi('tasks.delete', { task_id: taskId });
      toast.success(t('admin.tasks.deleted'));
      fetchTasks();
    } catch (e: any) {
      toast.error(e.message || t('common.error'));
    }
  };

  const priorityColors: Record<string, string> = {
    low: 'secondary',
    medium: 'outline',
    high: 'default',
    urgent: 'destructive',
  };

  const columns: ColumnDef<AdminTask>[] = useMemo(
    () => [
      {
        accessorKey: 'title',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title={t('admin.tasks.taskTitle')}
          />
        ),
        cell: ({ row }) => {
          const task = row.original;
          return (
            <div>
              <p className="font-medium text-sm">{task.title}</p>
              {task.description && (
                <p className="text-sm text-muted-foreground truncate max-w-xs">
                  {task.description}
                </p>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: 'status',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title={t('admin.tasks.status')}
          />
        ),
        cell: ({ row }) => {
          const status = row.getValue<string>('status');
          const key = `admin.tasks.statuses.${status}`;
          const label = t(key);
          return (
            <span className="text-sm capitalize">
              {label !== key ? label : status.replace('_', ' ')}
            </span>
          );
        },
        filterFn: (row, id, value: string[]) => {
          if (!value?.length) return true;
          return value.includes(row.getValue(id) as string);
        },
      },
      {
        accessorKey: 'priority',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title={t('admin.tasks.priority')}
          />
        ),
        cell: ({ row }) => {
          const priority = row.getValue<string>('priority');
          const key = `admin.tasks.priorities.${priority}`;
          const label = t(key);
          return (
            <Badge variant={priorityColors[priority] as any}>
              {label !== key ? label : priority}
            </Badge>
          );
        },
        filterFn: (row, id, value: string[]) => {
          if (!value?.length) return true;
          return value.includes(row.getValue(id) as string);
        },
      },
      {
        accessorKey: 'label',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title={t('admin.tasks.label')}
          />
        ),
        cell: ({ row }) => {
          const labelVal = row.getValue<string | undefined>('label');
          if (!labelVal) return '—';
          const key = `admin.tasks.labels.${labelVal}`;
          const translated = t(key);
          return (
            <Badge variant="outline">
              {translated !== key ? translated : labelVal}
            </Badge>
          );
        },
        enableSorting: false,
      },
      {
        accessorKey: 'created_at',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title={t('admin.tasks.createdAt')}
          />
        ),
        cell: ({ row }) => {
          const value = row.getValue<string>('created_at');
          const date = value ? new Date(value) : null;
          return (
            <span className="text-sm text-muted-foreground">
              {date ? date.toLocaleString() : '—'}
            </span>
          );
        },
      },
      {
        id: 'actions',
        header: () => (
          <span className="sr-only">{t('admin.common.actions')}</span>
        ),
        cell: ({ row }) => {
          const task = row.original;

          return (
            <div className="flex justify-end">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    aria-label={t('admin.common.actions')}
                  >
                    <DotsThree className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>
                    {t('admin.common.actions')}
                  </DropdownMenuLabel>
                  <DropdownMenuLabel className="text-xs text-muted-foreground">
                    {t('admin.tasks.status')}
                  </DropdownMenuLabel>
                  {STATUSES.map((status) => (
                    <DropdownMenuItem
                      key={status}
                      className="flex items-center gap-2 text-sm"
                      onClick={() => handleStatusChange(task.id, status)}
                    >
                      {task.status === status && (
                        <Check className="h-3.5 w-3.5 text-primary" />
                      )}
                      <span className="capitalize">
                        {(() => {
                          const k = `admin.tasks.statuses.${status}`;
                          const l = t(k);
                          return l !== k ? l : status.replace('_', ' ');
                        })()}
                      </span>
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => handleDelete(task.id)}
                    className="flex items-center gap-2 px-2 py-2 text-sm text-destructive focus:text-destructive"
                  >
                    <Trash className="h-3.5 w-3.5" />
                    <span>{t('common.delete')}</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t]
  );

  const totalPages = Math.ceil(total / 50);

  return (
    <div className="space-y-4 sm:space-y-6">
      {loading ? (
        <div className="rounded-lg border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('admin.tasks.taskTitle')}</TableHead>
                <TableHead>{t('admin.tasks.status')}</TableHead>
                <TableHead>{t('admin.tasks.priority')}</TableHead>
                <TableHead>{t('admin.tasks.label')}</TableHead>
                <TableHead>{t('admin.tasks.createdAt')}</TableHead>
                <TableHead className="text-right">{t('admin.common.actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <DataTable<AdminTask, unknown>
          columns={columns}
          data={tasks}
          pagination={false}
          emptyMessage={t('admin.common.noResults')}
          toolbar={(table) => (
            <div className="flex flex-row flex-nowrap items-center gap-3">
              <div className="relative flex-1 max-w-sm">
                <MagnifyingGlass className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder={t('admin.tasks.searchPlaceholder')}
                  className="h-9 pl-9"
                  value={(table.getColumn('title')?.getFilterValue() as string) ?? ''}
                  onChange={(event) =>
                    table.getColumn('title')?.setFilterValue(event.target.value)
                  }
                />
              </div>
              <DataTableFacetedFilter
                column={table.getColumn('status')}
                title={t('admin.tasks.status')}
                options={STATUS_OPTIONS}
              />
              <DataTableFacetedFilter
                column={table.getColumn('priority')}
                title={t('admin.tasks.priority')}
                options={PRIORITY_OPTIONS}
              />
              {table.getState().columnFilters.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9 px-2 text-xs shrink-0"
                  onClick={() => table.resetColumnFilters()}
                >
                  {t('common.clear')}
                </Button>
              )}
            </div>
          )}
        />
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            {t('admin.common.prev')}
          </Button>
          <span className="text-sm text-muted-foreground">{page} / {totalPages}</span>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
            {t('admin.common.next')}
          </Button>
        </div>
      )}

      {/* Create task dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('admin.tasks.createTitle')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>{t('admin.tasks.taskTitle')}</Label>
              <Input className="mt-1.5" value={newTask.title} onChange={(e) => setNewTask((p) => ({ ...p, title: e.target.value }))} />
            </div>
            <div>
              <Label>{t('admin.tasks.taskDescription')}</Label>
              <Textarea className="mt-1.5" value={newTask.description} onChange={(e) => setNewTask((p) => ({ ...p, description: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>{t('admin.tasks.priority')}</Label>
                <Select value={newTask.priority} onValueChange={(v) => setNewTask((p) => ({ ...p, priority: v }))}>
                  <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PRIORITIES.map((p) => (
                      <SelectItem key={p} value={p}>{t(`admin.tasks.priorities.${p}`) || p}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>{t('admin.tasks.label')}</Label>
                <Select value={newTask.label || 'none'} onValueChange={(v) => setNewTask((p) => ({ ...p, label: v === 'none' ? '' : v }))}>
                  <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">—</SelectItem>
                    {LABELS.map((l) => (
                      <SelectItem key={l} value={l}>{t(`admin.tasks.labels.${l}`) || l}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>{t('common.cancel')}</Button>
            <Button onClick={handleCreate} disabled={!newTask.title.trim()}>{t('admin.tasks.create')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AdminCreateFAB
        items={[
          {
            labelKey: 'admin.tasks.create',
            icon: <Plus className="h-4 w-4" />,
            onClick: () => setCreateDialogOpen(true),
          },
        ]}
      />
    </div>
  );
}
