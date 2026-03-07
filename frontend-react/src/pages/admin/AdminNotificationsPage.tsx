import { useState, useEffect, useCallback } from 'react';
import { PaperPlaneTilt, Users, CreditCard, Bell, Plus, MagnifyingGlass, Funnel, Megaphone } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { toast } from 'sonner';
import { adminPanelApi } from '@/api/adminPanel';
import { useTranslation } from '@/hooks/useTranslation';
import { useAppShell } from '@/components/app-shell';
import { AdminHeaderTotal } from '@/components/admin/AdminHeaderTotal';
import { AdminCreateFAB } from '@/components/app-shell/AdminCreateFAB';

interface AdminNotification {
  id: string;
  user_id: string;
  actor_id: string | null;
  type: string;
  metadata: {
    title?: string;
    message?: string;
    is_system?: boolean;
    from?: string;
    [key: string]: unknown;
  } | null;
  is_read: boolean;
  created_at: string;
  profiles?: {
    username: string;
    avatar_url: string | null;
  };
}

export default function AdminNotificationsPage() {
  const { t } = useTranslation();
  const { setRightActions } = useAppShell();
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('all');
  const [search, setSearch] = useState('');

  // Broadcast dialog state
  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [broadcastAudience, setBroadcastAudience] = useState('all');
  const [sending, setSending] = useState(false);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page, limit: 50 };
      if (typeFilter !== 'all') params.type_filter = typeFilter;
      const data = await adminPanelApi<{
        notifications: AdminNotification[];
        total: number;
      }>('notifications.list', params);
      setNotifications(data.notifications);
      setTotal(data.total);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [page, typeFilter]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  useEffect(() => {
    setRightActions(<AdminHeaderTotal total={total} />);
    return () => setRightActions(null);
  }, [total, setRightActions]);

  const handleBroadcast = async () => {
    if (!broadcastTitle.trim() || !broadcastMessage.trim()) return;
    setSending(true);
    try {
      const result = await adminPanelApi<{ sent: number }>(
        'notifications.broadcast',
        {
          title: broadcastTitle.trim(),
          message: broadcastMessage.trim(),
          audience: broadcastAudience,
        }
      );
      toast.success(t('admin.notifications.sent'));
      setBroadcastTitle('');
      setBroadcastMessage('');
      setBroadcastOpen(false);
      fetchNotifications();
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : String(e);
      toast.error(message || t('common.error'));
    } finally {
      setSending(false);
    }
  };

  const getTypeBadge = (type: string) => {
    const key = `admin.notifications.types.${type}`;
    const label = t(key);
    const text = label !== key ? label : type;
    switch (type) {
      case 'system_announcement':
        return (
          <Badge variant="default">
            <Megaphone className="h-3 w-3 mr-1" />
            {text}
          </Badge>
        );
      case 'like':
        return <Badge variant="secondary">{text}</Badge>;
      case 'comment':
        return <Badge variant="secondary">{text}</Badge>;
      case 'follow':
        return <Badge variant="outline">{text}</Badge>;
      case 'mention':
        return <Badge variant="outline">{text}</Badge>;
      default:
        return <Badge variant="outline">{text}</Badge>;
    }
  };

  const filteredNotifications = search
    ? notifications.filter(
        (n) =>
          n.metadata?.title?.toLowerCase().includes(search.toLowerCase()) ||
          n.metadata?.message?.toLowerCase().includes(search.toLowerCase()) ||
          n.profiles?.username?.toLowerCase().includes(search.toLowerCase()) ||
          n.type.toLowerCase().includes(search.toLowerCase())
      )
    : notifications;

  const totalPages = Math.ceil(total / 50);

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-row flex-nowrap items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <MagnifyingGlass className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t('admin.notifications.searchPlaceholder')}
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select
          value={typeFilter}
          onValueChange={(v) => {
            setTypeFilter(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-[140px] h-9">
            <Funnel className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('admin.notifications.filterAll')}</SelectItem>
            <SelectItem value="system_announcement">{t('admin.notifications.filterSystem')}</SelectItem>
            <SelectItem value="like">{t('admin.notifications.filterLike')}</SelectItem>
            <SelectItem value="comment">{t('admin.notifications.filterComment')}</SelectItem>
            <SelectItem value="follow">{t('admin.notifications.filterFollow')}</SelectItem>
            <SelectItem value="mention">{t('admin.notifications.filterMention')}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-lg border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('admin.notifications.type')}</TableHead>
              <TableHead>{t('admin.notifications.recipient')}</TableHead>
              <TableHead>{t('admin.notifications.content')}</TableHead>
              <TableHead>{t('admin.notifications.readStatus')}</TableHead>
              <TableHead>{t('admin.notifications.date')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 8 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                </TableRow>
              ))
            ) : filteredNotifications.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                  {t('admin.common.noResults')}
                </TableCell>
              </TableRow>
            ) : (
              filteredNotifications.map((n) => (
                <TableRow key={n.id} className="hover:bg-accent/50">
                  <TableCell>{getTypeBadge(n.type)}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={n.profiles?.avatar_url || undefined} />
                        <AvatarFallback>
                          {n.profiles?.username?.[0]?.toUpperCase() || '?'}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-sm">
                          {n.profiles?.username || t('admin.notifications.unknownUser')}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="max-w-sm min-w-0">
                      {n.metadata?.title && (
                        <p className="text-sm font-medium truncate">
                          {n.metadata.title}
                        </p>
                      )}
                      {n.metadata?.message && (
                        <p className="text-sm text-muted-foreground truncate">
                          {n.metadata.message}
                        </p>
                      )}
                      {!n.metadata?.title && !n.metadata?.message && (
                        <span className="text-sm text-muted-foreground">{n.type}</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    {n.is_read ? (
                      <Badge variant="secondary">
                        {t('admin.notifications.read')}
                      </Badge>
                    ) : (
                      <Badge variant="outline">
                        {t('admin.notifications.unread')}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                    {new Date(n.created_at).toLocaleString()}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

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

      {/* Broadcast Dialog */}

      <Dialog open={broadcastOpen} onOpenChange={setBroadcastOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              {t('admin.notifications.newBroadcast')}
            </DialogTitle>
            <DialogDescription>
              {t('admin.notifications.broadcastDesc')}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>{t('admin.notifications.notificationTitle')}</Label>
              <Input
                className="mt-1.5"
                placeholder={t('admin.notifications.titlePlaceholder')}
                value={broadcastTitle}
                onChange={(e) => setBroadcastTitle(e.target.value)}
              />
            </div>
            <div>
              <Label>{t('admin.notifications.message')}</Label>
              <Textarea
                className="mt-1.5 min-h-[100px]"
                placeholder={t('admin.notifications.messagePlaceholder')}
                value={broadcastMessage}
                onChange={(e) => setBroadcastMessage(e.target.value)}
              />
            </div>
            <div>
              <Label>{t('admin.notifications.audience')}</Label>
              <Select value={broadcastAudience} onValueChange={setBroadcastAudience}>
                <SelectTrigger className="mt-1.5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      {t('admin.notifications.allUsers')}
                    </div>
                  </SelectItem>
                  <SelectItem value="subscribers">
                    <div className="flex items-center gap-2">
                      <CreditCard className="h-4 w-4" />
                      {t('admin.notifications.subscribersOnly')}
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBroadcastOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              onClick={handleBroadcast}
              disabled={sending || !broadcastTitle.trim() || !broadcastMessage.trim()}
            >
              <PaperPlaneTilt className="h-4 w-4 mr-2" />
              {sending ? t('common.processing') : t('admin.notifications.send')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AdminCreateFAB
        items={[
          {
            labelKey: 'admin.notifications.newBroadcast',
            icon: <Plus className="h-4 w-4" />,
            onClick: () => setBroadcastOpen(true),
          },
        ]}
      />
    </div>
  );
}
