/**
 * Sheet for channel owner: manage editors and banned users.
 */
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from '@/hooks/useTranslation';
import {
  getChannelEditors,
  getChannelBans,
  addChannelEditor,
  removeChannelEditor,
  banUserInChannel,
  unbanUserInChannel,
} from '@/api/channels';
import { searchProfilesByTag } from '@/api/profile';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { queryKeys } from '@/lib/queryConstants';
import { toast } from 'sonner';
import { Loader2, UserPlus, Ban, Trash2 } from 'lucide-react';

interface ChannelManageSheetProps {
  channelId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ChannelManageSheet({ channelId, open, onOpenChange }: ChannelManageSheetProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [editorSearch, setEditorSearch] = useState('');
  const [banSearch, setBanSearch] = useState('');
  const [banReason, setBanReason] = useState('');
  const [searchResults, setSearchResults] = useState<Array<{ id: string; username: string; nickname?: string; tag?: string }>>([]);
  const [banSearchResults, setBanSearchResults] = useState<Array<{ id: string; username: string; nickname?: string; tag?: string }>>([]);

  const editorsQuery = useQuery({
    queryKey: ['channel-editors', channelId],
    queryFn: () => getChannelEditors(channelId),
    enabled: open && !!channelId,
  });

  const bansQuery = useQuery({
    queryKey: ['channel-bans', channelId],
    queryFn: () => getChannelBans(channelId),
    enabled: open && !!channelId,
  });

  const editors = editorsQuery.data ?? [];
  const bans = bansQuery.data ?? [];

  const handleEditorSearch = async () => {
    const q = editorSearch.trim();
    if (q.length < 2) return;
    const results = await searchProfilesByTag(q, 10);
    setSearchResults(results);
  };

  const handleAddEditor = async (userId: string) => {
    try {
      await addChannelEditor(channelId, userId);
      queryClient.invalidateQueries({ queryKey: ['channel-editors', channelId] });
      setEditorSearch('');
      setSearchResults([]);
      toast.success(t('channel.editorAdded'));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to add editor');
    }
  };

  const handleRemoveEditor = async (userId: string) => {
    try {
      await removeChannelEditor(channelId, userId);
      queryClient.invalidateQueries({ queryKey: ['channel-editors', channelId] });
      toast.success(t('channel.editorRemoved'));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to remove editor');
    }
  };

  const handleBanSearch = async () => {
    const q = banSearch.trim();
    if (q.length < 2) return;
    const results = await searchProfilesByTag(q, 10);
    setBanSearchResults(results);
  };

  const handleBanUser = async (userId: string) => {
    try {
      await banUserInChannel(channelId, userId, banReason.trim() || undefined);
      queryClient.invalidateQueries({ queryKey: ['channel-bans', channelId] });
      setBanSearch('');
      setBanReason('');
      setBanSearchResults([]);
      toast.success(t('channel.userBanned'));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to ban user');
    }
  };

  const handleUnban = async (userId: string) => {
    try {
      await unbanUserInChannel(channelId, userId);
      queryClient.invalidateQueries({ queryKey: ['channel-bans', channelId] });
      toast.success(t('channel.userUnbanned'));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to unban');
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex flex-col sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{t('channel.manage')}</SheetTitle>
        </SheetHeader>
        <Tabs defaultValue="editors" className="flex-1 flex flex-col min-h-0 mt-4">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="editors">{t('channel.editors')}</TabsTrigger>
            <TabsTrigger value="bans">{t('channel.bans')}</TabsTrigger>
          </TabsList>
          <TabsContent value="editors" className="flex-1 flex flex-col min-h-0 mt-4 space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder={t('channel.searchByTag')}
                value={editorSearch}
                onChange={(e) => setEditorSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleEditorSearch()}
                className="flex-1"
              />
              <Button size="sm" onClick={handleEditorSearch} disabled={editorSearch.trim().length < 2}>
                {t('common.search')}
              </Button>
            </div>
            {searchResults.length > 0 && (
              <ul className="space-y-1 border rounded-md p-2 max-h-40 overflow-auto">
                {searchResults.map((u) => (
                  <li key={u.id} className="flex items-center justify-between gap-2 py-1">
                    <span className="text-sm truncate">{u.nickname || u.username || u.tag || u.id}</span>
                    <Button size="sm" variant="ghost" className="h-7 gap-1 shrink-0" onClick={() => handleAddEditor(u.id)}>
                      <UserPlus className="h-3.5 w-3.5" />
                      {t('channel.addEditor')}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-2">{t('channel.editorsList')}</p>
              {editorsQuery.isLoading ? (
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              ) : editors.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t('channel.noEditors')}</p>
              ) : (
                <ul className="space-y-2">
                  {editors.map((e) => (
                    <li key={e.user_id} className="flex items-center justify-between gap-2 py-2 border-b border-border/60 last:border-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <Avatar className="h-8 w-8 shrink-0">
                          <AvatarImage src={e.user?.avatar_url ?? undefined} />
                          <AvatarFallback className="text-xs">{(e.user?.nickname || '?')[0]}</AvatarFallback>
                        </Avatar>
                        <span className="text-sm truncate">{e.user?.nickname || e.user?.username || e.user_id}</span>
                      </div>
                      <Button size="sm" variant="ghost" className="h-8 w-8 p-0 shrink-0 text-destructive" onClick={() => handleRemoveEditor(e.user_id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </TabsContent>
          <TabsContent value="bans" className="flex-1 flex flex-col min-h-0 mt-4 space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder={t('channel.searchByTag')}
                value={banSearch}
                onChange={(e) => setBanSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleBanSearch()}
                className="flex-1"
              />
              <Button size="sm" onClick={handleBanSearch} disabled={banSearch.trim().length < 2}>
                {t('common.search')}
              </Button>
            </div>
            <Input
              placeholder={t('channel.banReasonOptional')}
              value={banReason}
              onChange={(e) => setBanReason(e.target.value)}
              className="text-sm"
            />
            {banSearchResults.length > 0 && (
              <ul className="space-y-1 border rounded-md p-2 max-h-40 overflow-auto">
                {banSearchResults.map((u) => (
                  <li key={u.id} className="flex items-center justify-between gap-2 py-1">
                    <span className="text-sm truncate">{u.nickname || u.username || u.tag || u.id}</span>
                    <Button size="sm" variant="ghost" className="h-7 gap-1 shrink-0 text-destructive" onClick={() => handleBanUser(u.id)}>
                      <Ban className="h-3.5 w-3.5" />
                      {t('channel.ban')}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-2">{t('channel.bannedList')}</p>
              {bansQuery.isLoading ? (
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              ) : bans.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t('channel.noBans')}</p>
              ) : (
                <ul className="space-y-2">
                  {bans.map((b) => (
                    <li key={b.user_id} className="flex items-center justify-between gap-2 py-2 border-b border-border/60 last:border-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <Avatar className="h-8 w-8 shrink-0">
                          <AvatarImage src={b.user?.avatar_url ?? undefined} />
                          <AvatarFallback className="text-xs">{(b.user?.nickname || '?')[0]}</AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <span className="text-sm truncate block">{b.user?.nickname || b.user?.username || b.user_id}</span>
                          {b.reason && <span className="text-xs text-muted-foreground truncate block">{b.reason}</span>}
                        </div>
                      </div>
                      <Button size="sm" variant="outline" className="shrink-0" onClick={() => handleUnban(b.user_id)}>
                        {t('channel.unban')}
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}
