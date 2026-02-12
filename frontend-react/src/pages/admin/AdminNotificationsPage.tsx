import { useState, useEffect, useCallback } from 'react';
import { Send, Users, CreditCard, Bell, Plus, Search, Filter, Megaphone } from 'lucide-react';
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
import { toast } from '@/components/ui/use-toast';
import { adminPanelApi } from '@/api/adminPanel';
import { useTranslation } from '@/hooks/useTranslation';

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
      toast({
        title: t('admin.notifications.sent'),
        description: `${t('admin.notifications.sentTo')} ${result.sent} ${t('admin.notifications.users')}`,
      });
      setBroadcastTitle('');
      setBroadcastMessage('');
      setBroadcastOpen(false);
      fetchNotifications();
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : String(e);
      toast({
        title: t('common.error'),
        description: message,
        variant: 'destructive',
      });
    } finally {
      setSending(false);
    }
  };

  const getTypeBadge = (type: string) => {
    switch (type) {
      case 'system_announcement':
        return (
          <Badge variant="default" className="text-[10px]">
            <Megaphone className="h-3 w-3 mr-1" />
            System
          </Badge>
        );
      case 'like':
        return <Badge variant="secondary" className="text-[10px]">Like</Badge>;
      case 'comment':
        return <Badge variant="secondary" className="text-[10px]">Comment</Badge>;
      case 'follow':
        return <Badge variant="outline" className="text-[10px]">Follow</Badge>;
      case 'mention':
        return <Badge variant="outline" className="text-[10px]">Mention</Badge>;
      default:
        return <Badge variant="outline" className="text-[10px]">{type}</Badge>;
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
          {t('admin.notifications.title')}
        </h1>
        <Button onClick={() => setBroadcastOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          {t('admin.notifications.newBroadcast')}
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t('admin.notifications.searchPlaceholder') || 'Search notifications...'}
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          <Select
            value={typeFilter}
            onValueChange={(v) => {
              setTypeFilter(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[180px] h-9">
              <Filter className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('admin.notifications.filterAll') || 'All types'}</SelectItem>
              <SelectItem value="system_announcement">
                {t('admin.notifications.filterSystem') || 'System announcements'}
              </SelectItem>
              <SelectItem value="like">{t('admin.notifications.filterLike') || 'Likes'}</SelectItem>
              <SelectItem value="comment">{t('admin.notifications.filterComment') || 'Comments'}</SelectItem>
              <SelectItem value="follow">{t('admin.notifications.filterFollow') || 'Follows'}</SelectItem>
              <SelectItem value="mention">{t('admin.notifications.filterMention') || 'Mentions'}</SelectItem>
            </SelectContent>
          </Select>
          <span className="text-sm text-muted-foreground whitespace-nowrap">
            {t('admin.common.total')}: {total}
          </span>
        </div>
      </div>

      {/* Notifications Table */}
      <div className="rounded-lg border overflow-x-auto">
        <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[50px]">{t('admin.notifications.type') || 'Type'}</TableHead>
                <TableHead>{t('admin.notifications.recipient') || 'Recipient'}</TableHead>
                <TableHead>{t('admin.notifications.content') || 'Content'}</TableHead>
                <TableHead className="w-[80px]">{t('admin.notifications.readStatus') || 'Read'}</TableHead>
                <TableHead className="w-[140px]">{t('admin.notifications.date') || 'Date'}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-28" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-10" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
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
                  <TableRow key={n.id}>
                    <TableCell>{getTypeBadge(n.type)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Avatar className="h-6 w-6">
                          <AvatarImage src={n.profiles?.avatar_url || undefined} />
                          <AvatarFallback className="text-[10px]">
                            {n.profiles?.username?.[0]?.toUpperCase() || '?'}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-sm truncate max-w-[120px]">
                          {n.profiles?.username || 'Unknown'}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="max-w-sm">
                        {n.metadata?.title && (
                          <p className="text-sm font-medium truncate">
                            {n.metadata.title}
                          </p>
                        )}
                        {n.metadata?.message && (
                          <p className="text-xs text-muted-foreground truncate">
                            {n.metadata.message}
                          </p>
                        )}
                        {!n.metadata?.title && !n.metadata?.message && (
                          <span className="text-xs text-muted-foreground">{n.type}</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {n.is_read ? (
                        <Badge variant="secondary" className="text-[10px]">
                          {t('admin.notifications.read') || 'Read'}
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px]">
                          {t('admin.notifications.unread') || 'Unread'}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(n.created_at).toLocaleDateString()}{' '}
                      {new Date(n.created_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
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
              <Send className="h-4 w-4 mr-2" />
              {sending ? t('common.processing') : t('admin.notifications.send')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
