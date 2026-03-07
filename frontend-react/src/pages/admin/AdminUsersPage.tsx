import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router';
import { MagnifyingGlass, Prohibit, ShieldSlash, Funnel } from '@phosphor-icons/react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { adminPanelApi } from '@/api/adminPanel';
import { useEffect } from 'react';
import { useTranslation } from '@/hooks/useTranslation';
import { useAppShell } from '@/components/app-shell';
import { AdminRealmFilter } from '@/components/admin/AdminRealmFilter';
import { AdminHeaderTotal } from '@/components/admin/AdminHeaderTotal';
import type { AdminUser } from '@/types/admin';

type StatusFilter = 'all' | 'active' | 'banned';

export default function AdminUsersPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { setRightActions } = useAppShell();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [realmId, setRealmId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [banDialogOpen, setBanDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [banReason, setBanReason] = useState('');
  const [banDuration, setBanDuration] = useState('24h');
  const [customHours, setCustomHours] = useState('');
  const [processing, setProcessing] = useState(false);
  const [selectedUsers, setSelectedUsers] = useState<Set<string>>(new Set());

  const toggleSelect = (id: string) => {
    setSelectedUsers((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedUsers.size === users.length) {
      setSelectedUsers(new Set());
    } else {
      setSelectedUsers(new Set(users.map((u) => u.id)));
    }
  };

  const isAllSelected = users.length > 0 && selectedUsers.size === users.length;

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminPanelApi<{ users: AdminUser[]; total: number }>('users.list', {
        page,
        search,
        filter: statusFilter,
        limit: 20,
        realm_id: realmId ?? undefined,
      });
      setUsers(data.users);
      setTotal(data.total);
      setSelectedUsers(new Set());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, realmId]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    setRightActions(<AdminHeaderTotal total={total} />);
    return () => setRightActions(null);
  }, [total, setRightActions]);

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const openBanDialog = (user: AdminUser) => {
    setSelectedUser(user);
    setBanReason('');
    setBanDuration('24h');
    setCustomHours('');
    setBanDialogOpen(true);
  };

  const handleBan = async () => {
    if (!selectedUser || !banReason.trim()) return;
    setProcessing(true);
    try {
      const params: Record<string, unknown> = {
        user_id: selectedUser.id,
        reason: banReason,
        duration: banDuration,
      };
      if (banDuration === 'custom' && customHours) {
        params.custom_hours = Number(customHours);
      }
      await adminPanelApi('users.ban', params);
      toast.success(t('admin.users.banSuccess'));
      setBanDialogOpen(false);
      setSelectedUsers(new Set());
      fetchUsers();
    } catch (e: any) {
      toast.error(e.message || t('common.error'));
    } finally {
      setProcessing(false);
    }
  };

  const handleUnban = async (userId: string) => {
    try {
      await adminPanelApi('users.unban', { user_id: userId });
      toast.success(t('admin.users.unbanSuccess'));
      setSelectedUsers(new Set());
      fetchUsers();
    } catch (e: any) {
      toast.error(e.message || t('common.error'));
    }
  };

  const totalPages = Math.ceil(total / 20);

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-row flex-nowrap items-center gap-3">
        <AdminRealmFilter
          value={realmId}
          onChange={(id) => { setRealmId(id); setPage(1); }}
        />
        <div className="relative flex-1 max-w-sm">
          <MagnifyingGlass className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t('admin.users.searchPlaceholder')}
            className="pl-9"
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v as StatusFilter); setPage(1); }}>
            <SelectTrigger className="w-[140px] h-9">
              <Funnel className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('admin.users.filterAll')}</SelectItem>
              <SelectItem value="active">{t('admin.users.filterActive')}</SelectItem>
              <SelectItem value="banned">{t('admin.users.filterBanned')}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {selectedUsers.size > 0 && (
        <div className="flex items-center gap-3 rounded-lg border bg-muted/30 px-4 py-2">
          <span className="text-sm font-medium">{t('common.selected', { count: selectedUsers.size })}</span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              toast.info(t('common.notImplemented'));
              setSelectedUsers(new Set());
            }}
          >
            {t('admin.users.banSelected')}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              toast.info(t('common.notImplemented'));
              setSelectedUsers(new Set());
            }}
          >
            {t('admin.users.unbanSelected')}
          </Button>
        </div>
      )}

      <div className="rounded-lg border overflow-x-auto">
        <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10"></TableHead>
                <TableHead>{t('admin.users.user')}</TableHead>
                <TableHead>{t('admin.users.role')}</TableHead>
                <TableHead>{t('admin.users.joined')}</TableHead>
                <TableHead>{t('admin.users.status')}</TableHead>
                <TableHead className="text-right">{t('admin.common.actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-4" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                    {t('admin.common.noResults')}
                  </TableCell>
                </TableRow>
              ) : (
                users.map((user) => (
                  <TableRow
                    key={user.id}
                    className="cursor-pointer hover:bg-accent/50"
                    onClick={() => navigate(`/admin/users/${user.id}`)}
                  >
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        checked={selectedUsers.has(user.id)}
                        onCheckedChange={() => toggleSelect(user.id)}
                        aria-label={t('common.selected', { count: 1 })}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={user.avatar_url || undefined} />
                          <AvatarFallback>{user.username?.[0]?.toUpperCase() || '?'}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium text-sm">{user.username}</p>
                          {user.nickname && <p className="text-xs text-muted-foreground">{user.nickname}</p>}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">
                      {(() => {
                        const key = `admin.roles.${user.role}`;
                        const label = t(key);
                        return label !== key ? label : user.role;
                      })()}
                    </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {new Date(user.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      {user.blocked ? (
                        <div className="space-y-1">
                          <Badge variant="destructive">{t('admin.users.banned')}</Badge>
                          {(user as any).ban_expires_at && (
                            <p className="text-[10px] text-muted-foreground">
                              {t('banned.until')} {new Date((user as any).ban_expires_at).toLocaleDateString()}{' '}
                              {new Date((user as any).ban_expires_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </p>
                          )}
                        </div>
                      ) : (
                        <Badge variant="secondary">{t('admin.users.active')}</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                      {user.blocked ? (
                        <Button size="sm" variant="outline" onClick={() => handleUnban(user.id)}>
                          <ShieldSlash className="h-3.5 w-3.5 mr-1" />
                          {t('admin.users.unban')}
                        </Button>
                      ) : (
                        <Button size="sm" variant="destructive" onClick={() => openBanDialog(user)}>
                          <Prohibit className="h-3.5 w-3.5 mr-1" />
                          {t('admin.users.ban')}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            {t('admin.common.prev')}
          </Button>
          <span className="text-sm text-muted-foreground">
            {page} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            {t('admin.common.next')}
          </Button>
        </div>
      )}

      {/* Ban Dialog */}
      <Dialog open={banDialogOpen} onOpenChange={setBanDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('admin.users.banTitle')}</DialogTitle>
            <DialogDescription>
              {t('admin.users.banDescription', { username: selectedUser?.username || '' })}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>{t('admin.users.banDuration')}</Label>
              <Select value={banDuration} onValueChange={setBanDuration}>
                <SelectTrigger className="mt-1.5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1h">1 {t('admin.users.hour')}</SelectItem>
                  <SelectItem value="6h">6 {t('admin.users.hours')}</SelectItem>
                  <SelectItem value="12h">12 {t('admin.users.hours')}</SelectItem>
                  <SelectItem value="24h">24 {t('admin.users.hours')}</SelectItem>
                  <SelectItem value="3d">3 {t('admin.users.days')}</SelectItem>
                  <SelectItem value="7d">7 {t('admin.users.days')}</SelectItem>
                  <SelectItem value="14d">14 {t('admin.users.days')}</SelectItem>
                  <SelectItem value="30d">30 {t('admin.users.days')}</SelectItem>
                  <SelectItem value="90d">90 {t('admin.users.days')}</SelectItem>
                  <SelectItem value="permanent">{t('admin.users.permanent')}</SelectItem>
                  <SelectItem value="custom">{t('admin.users.customDuration')}</SelectItem>
                </SelectContent>
              </Select>
              {banDuration === 'custom' && (
                <div className="mt-2 flex items-center gap-2">
                  <Input
                    type="number"
                    min="1"
                    placeholder={t('admin.users.customHoursPlaceholder')}
                    value={customHours}
                    onChange={(e) => setCustomHours(e.target.value)}
                    className="w-32"
                  />
                  <span className="text-sm text-muted-foreground">{t('admin.users.hours')}</span>
                </div>
              )}
            </div>
            <div>
              <Label>{t('admin.users.banReason')}</Label>
              <Textarea
                className="mt-1.5"
                placeholder={t('admin.users.banReasonPlaceholder')}
                value={banReason}
                onChange={(e) => setBanReason(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBanDialogOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="destructive" onClick={handleBan} disabled={processing || !banReason.trim()}>
              {processing ? t('common.processing') : t('admin.users.confirmBan')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
