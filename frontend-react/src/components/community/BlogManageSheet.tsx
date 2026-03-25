/**
 * Sheet for blog owner: manage editors and banned users.
 * Uses Accordion like PostsFiltersDrawer for consistent style.
 */
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from '@/hooks/useTranslation';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import {
  getBlogEditors,
  getBlogBans,
  addBlogEditor,
  removeBlogEditor,
  banUserInBlog,
  unbanUserInBlog,
  updateBlog,
  deleteBlog,
} from '@/api/blogs';
import { searchProfilesByTag } from '@/api/profile';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetClose,
  SheetDescription,
} from '@/components/ui/sheet';
import { Drawer } from '@/components/ui/drawer';
import { Input } from '@/components/ui/input';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { queryKeys } from '@/lib/queryConstants';
import { MOBILE_BREAKPOINT } from '@/lib/constants';
import { toast } from 'sonner';
import { CircleNotch, UserPlus, Prohibit, Trash, Warning, X, Gear, Users, Shield } from '@phosphor-icons/react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';

interface BlogManageSheetProps {
  blogId: string;
  blog?: { 
    name: string; 
    description: string | null; 
    is_private?: boolean;
    hide_users?: boolean;
    hide_administration?: boolean;
    allow_comments?: boolean;
    allow_subscriptions?: boolean;
    require_approval_to_join?: boolean;
    show_subscribers_count?: boolean;
    show_members_list?: boolean;
  } | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called after blog is successfully deleted (navigate and close). */
  onDeleted?: () => void;
  /** Called after blog is successfully updated */
  onUpdated?: () => void;
}

export function BlogManageSheet({ blogId, blog, open, onOpenChange, onDeleted, onUpdated }: BlogManageSheetProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const isMobile = useMediaQuery(MOBILE_BREAKPOINT);
  const [editorSearch, setEditorSearch] = useState('');
  const [banSearch, setBanSearch] = useState('');
  const [banReason, setBanReason] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [searchResults, setSearchResults] = useState<Array<{ id: string; username: string; nickname?: string; tag?: string }>>([]);
  const [banSearchResults, setBanSearchResults] = useState<Array<{ id: string; username: string; nickname?: string; tag?: string }>>([]);
  const [accordionOpen, setAccordionOpen] = useState<string | undefined>(undefined);

  // Settings form state
  const [blogName, setBlogName] = useState(blog?.name ?? '');
  const [blogDescription, setBlogDescription] = useState(blog?.description ?? '');
  const [hideUsers, setHideUsers] = useState(blog?.hide_users ?? false);
  const [hideAdministration, setHideAdministration] = useState(blog?.hide_administration ?? false);
  const [allowComments, setAllowComments] = useState(blog?.allow_comments ?? true);
  const [allowSubscriptions, setAllowSubscriptions] = useState(blog?.allow_subscriptions ?? true);
  const [isPrivate, setIsPrivate] = useState(blog?.is_private ?? false);
  const [requireApprovalToJoin, setRequireApprovalToJoin] = useState(blog?.require_approval_to_join ?? false);
  const [showSubscribersCount, setShowSubscribersCount] = useState(blog?.show_subscribers_count ?? true);
  const [isSaving, setIsSaving] = useState(false);

  const editorsQuery = useQuery({
    queryKey: ['blog-editors', blogId],
    queryFn: () => getBlogEditors(blogId),
    enabled: open && !!blogId,
  });

  const bansQuery = useQuery({
    queryKey: ['blog-bans', blogId],
    queryFn: () => getBlogBans(blogId),
    enabled: open && !!blogId,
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
      await addBlogEditor(blogId, userId);
      queryClient.invalidateQueries({ queryKey: ['blog-editors', blogId] });
      setEditorSearch('');
      setSearchResults([]);
      toast.success(t('blog.editorAdded'));
    } catch (e) {
      toast.error(t('blog.failedToAddEditor'));
    }
  };

  const handleRemoveEditor = async (userId: string) => {
    try {
      await removeBlogEditor(blogId, userId);
      queryClient.invalidateQueries({ queryKey: ['blog-editors', blogId] });
      toast.success(t('blog.editorRemoved'));
    } catch (e) {
      toast.error(t('blog.failedToRemoveEditor'));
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
      await banUserInBlog(blogId, userId, banReason.trim() || undefined);
      queryClient.invalidateQueries({ queryKey: ['blog-bans', blogId] });
      setBanSearch('');
      setBanReason('');
      setBanSearchResults([]);
      toast.success(t('blog.userBanned'));
    } catch (e) {
      toast.error(t('blog.failedToBanUser'));
    }
  };

  const handleSaveSettings = async () => {
    try {
      setIsSaving(true);
      await updateBlog(blogId, {
        name: blogName.trim(),
        description: blogDescription.trim() || null,
        hide_users: hideUsers,
        hide_administration: hideAdministration,
        allow_comments: allowComments,
        allow_subscriptions: allowSubscriptions,
        is_private: isPrivate,
        require_approval_to_join: requireApprovalToJoin,
        show_subscribers_count: showSubscribersCount,
      });
      queryClient.invalidateQueries({ queryKey: ['blog', blogId] });
      queryClient.invalidateQueries({ queryKey: ['blog-by-slug'] });
      queryClient.invalidateQueries({ queryKey: ['blog-users', blogId] });
      toast.success(t('blog.settingsSaved') || 'Settings saved');
      onUpdated?.();
    } catch (e) {
      toast.error(t('blog.failedToSaveSettings') || 'Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  const handleUnban = async (userId: string) => {
    try {
      await unbanUserInBlog(blogId, userId);
      queryClient.invalidateQueries({ queryKey: ['blog-bans', blogId] });
      toast.success(t('blog.userUnbanned'));
    } catch (e) {
      toast.error(t('blog.failedToUnban'));
    }
  };

  const handleDeleteBlog = async () => {
    try {
      setIsDeleting(true);
      await deleteBlog(blogId);
      queryClient.invalidateQueries({ queryKey: queryKeys.subscribedBlogsPrefix() });
      queryClient.invalidateQueries({ queryKey: queryKeys.ownedBlogsPrefix() });
      queryClient.invalidateQueries({ queryKey: queryKeys.blogsPrefix() });
      toast.success(t('blog.deleteBlogSuccess'));
      setDeleteDialogOpen(false);
      onOpenChange(false);
      onDeleted?.();
    } catch (e) {
      toast.error(t('blog.failedToDeleteBlog'));
    } finally {
      setIsDeleting(false);
    }
  };

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) {
      setEditorSearch('');
      setSearchResults([]);
      setBanSearch('');
      setBanSearchResults([]);
      setBanReason('');
    }
    onOpenChange(nextOpen);
  };

  const content = (
    <>
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-b p-4">
        {isMobile ? (
          <Drawer.Title className="truncate text-base font-semibold text-foreground sm:text-lg">
            {t('blog.manage')}
          </Drawer.Title>
        ) : (
          <SheetTitle className="truncate text-base font-semibold text-foreground sm:text-lg">
            {t('blog.manage')}
          </SheetTitle>
        )}
        <span className="sr-only">
          {isMobile ? <Drawer.Description>{t('blog.manage')}</Drawer.Description> : <SheetDescription>{t('blog.manage')}</SheetDescription>}
        </span>
        <div className="flex items-center gap-1">
          {isMobile ? (
            <Drawer.Close asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 sm:h-9 sm:w-9" aria-label={t('common.close')}>
                <X className="h-4 w-4" />
              </Button>
            </Drawer.Close>
          ) : (
            <SheetClose asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 sm:h-9 sm:w-9" aria-label={t('common.close')}>
                <X className="h-4 w-4" />
              </Button>
            </SheetClose>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <div
          className={cn(
            "flex w-full min-w-0 shrink-0 flex-col gap-4 px-4 pb-4 text-left sm:px-5 sm:pb-5 max-md:pb-[calc(4.5rem+1.5rem+env(safe-area-inset-bottom,0px))]",
            isMobile ? "pt-5 sm:pt-6" : "pt-2 sm:pt-3"
          )}
        >
          <Accordion
            type="single"
            value={accordionOpen}
            onValueChange={setAccordionOpen}
            collapsible
            className="space-y-3"
          >
            {/* Settings Section */}
            <AccordionItem
              value="settings"
              className="border border-border/60 rounded-[var(--radius-md)] px-0 bg-surface-subtle"
            >
              <AccordionTrigger className="px-4 py-3 hover:no-underline">
                <div className="flex items-center gap-2">
                  <Gear className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm font-medium">{t('blog.settings')}</span>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-4 px-4 pb-4 pt-2">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">{t('blog.name')}</label>
                    <Input
                      value={blogName}
                      onChange={(e) => setBlogName(e.target.value)}
                      placeholder={t('blog.namePlaceholder')}
                      maxLength={100}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">{t('blog.description')}</label>
                    <textarea
                      value={blogDescription}
                      onChange={(e) => setBlogDescription(e.target.value)}
                      placeholder={t('blog.descriptionPlaceholder')}
                      maxLength={500}
                      className="w-full min-h-[100px] rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                    />
                  </div>
                  <Button 
                    onClick={handleSaveSettings} 
                    disabled={isSaving || !blogName.trim()}
                    className="w-full"
                  >
                    {isSaving ? t('common.saving') : t('common.save')}
                  </Button>
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Privacy Section */}
            <AccordionItem
              value="privacy"
              className="border border-border/60 rounded-[var(--radius-md)] px-0 bg-surface-subtle"
            >
              <AccordionTrigger className="px-4 py-3 hover:no-underline">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm font-medium">{t('blog.privacy')}</span>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-4 px-4 pb-4 pt-2">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between py-2">
                      <label htmlFor="hide-users" className="text-sm font-medium cursor-pointer">
                        {t('blog.hideUsers')}
                      </label>
                      <Checkbox
                        id="hide-users"
                        checked={hideUsers}
                        onCheckedChange={(checked) => setHideUsers(checked === true)}
                      />
                    </div>
                    <div className="flex items-center justify-between py-2">
                      <label htmlFor="hide-administration" className="text-sm font-medium cursor-pointer">
                        {t('blog.hideAdministration')}
                      </label>
                      <Checkbox
                        id="hide-administration"
                        checked={hideAdministration}
                        onCheckedChange={(checked) => setHideAdministration(checked === true)}
                      />
                    </div>
                    <div className="flex items-center justify-between py-2">
                      <label htmlFor="allow-comments" className="text-sm font-medium cursor-pointer">
                        {t('blog.allowComments')}
                      </label>
                      <Checkbox
                        id="allow-comments"
                        checked={allowComments}
                        onCheckedChange={(checked) => setAllowComments(checked === true)}
                      />
                    </div>
                    <div className="flex items-center justify-between py-2">
                      <label htmlFor="allow-subscriptions" className="text-sm font-medium cursor-pointer">
                        {t('blog.allowSubscriptions')}
                      </label>
                      <Checkbox
                        id="allow-subscriptions"
                        checked={allowSubscriptions}
                        onCheckedChange={(checked) => setAllowSubscriptions(checked === true)}
                      />
                    </div>
                    <div className="flex items-center justify-between py-2">
                      <label htmlFor="private-blog" className="text-sm font-medium cursor-pointer">
                        {t('blog.privateBlog')}
                      </label>
                      <Checkbox
                        id="private-blog"
                        checked={isPrivate}
                        onCheckedChange={(checked) => setIsPrivate(checked === true)}
                      />
                    </div>
                    <div className="flex items-center justify-between py-2">
                      <label htmlFor="require-approval" className="text-sm font-medium cursor-pointer">
                        {t('blog.requireApprovalToJoin')}
                      </label>
                      <Checkbox
                        id="require-approval"
                        checked={requireApprovalToJoin}
                        onCheckedChange={(checked) => setRequireApprovalToJoin(checked === true)}
                      />
                    </div>
                    <div className="flex items-center justify-between py-2">
                      <label htmlFor="show-subscribers-count" className="text-sm font-medium cursor-pointer">
                        {t('blog.showSubscribersCount')}
                      </label>
                      <Checkbox
                        id="show-subscribers-count"
                        checked={showSubscribersCount}
                        onCheckedChange={(checked) => setShowSubscribersCount(checked === true)}
                      />
                    </div>
                  </div>
                  <Button 
                    onClick={handleSaveSettings} 
                    disabled={isSaving || !blogName.trim()}
                    className="w-full"
                  >
                    {isSaving ? t('common.saving') : t('common.save')}
                  </Button>
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Danger Zone Section */}
            <AccordionItem
              value="danger"
              className="border border-destructive/60 rounded-[var(--radius-md)] px-0 bg-destructive/5"
            >
              <AccordionTrigger className="px-4 py-3 hover:no-underline">
                <div className="flex items-center gap-2">
                  <Warning className="w-4 h-4 text-destructive" />
                  <span className="text-sm font-medium text-destructive">{t('blog.dangerZone')}</span>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-4 px-4 pb-4 pt-2">
                  <div className="text-sm text-muted-foreground">
                    {t('blog.dangerZoneDescription') || 'Необратимые действия для вашего блога'}
                  </div>
                  <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                    <AlertDialogTrigger asChild>
                      <Button variant="destructive" size="sm" className="w-full gap-2" disabled={isDeleting}>
                        <Warning size={16} aria-hidden />
                        {t('blog.deleteBlog')}
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>{t('blog.deleteBlogTitle')}</AlertDialogTitle>
                        <AlertDialogDescription>{t('blog.deleteBlogConfirm')}</AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel disabled={isDeleting}>{t('common.cancel')}</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={(e) => {
                            e.preventDefault();
                            handleDeleteBlog();
                          }}
                          disabled={isDeleting}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                          {isDeleting ? t('common.deleting') : t('common.delete')}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>

          <Accordion
            type="single"
            collapsible
            className="space-y-3"
          >
            {/* Editors Section */}
            <AccordionItem
              value="editors"
              className="border border-border/60 rounded-[var(--radius-md)] px-0 bg-surface-subtle"
            >
              <AccordionTrigger className="px-4 py-3 hover:no-underline">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm font-medium">{t('blog.editors')}</span>
                  {editors.length > 0 && (
                    <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">
                      {editors.length}
                    </span>
                  )}
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-4 px-4 pb-4 pt-2">
                  <div className="flex gap-2">
                    <Input
                      placeholder={t('blog.searchByTag')}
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
                            {t('blog.addEditor')}
                          </Button>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-2">{t('blog.editorsList')}</p>
                    {editorsQuery.isLoading ? (
                      <CircleNotch size={20} className="animate-spin text-muted-foreground" />
                    ) : editors.length === 0 ? (
                      <p className="text-sm text-muted-foreground">{t('blog.noEditors')}</p>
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
                              <Trash size={16} />
                            </Button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Bans Section */}
            <AccordionItem
              value="bans"
              className="border border-border/60 rounded-[var(--radius-md)] px-0 bg-surface-subtle"
            >
              <AccordionTrigger className="px-4 py-3 hover:no-underline">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm font-medium">{t('blog.bans')}</span>
                  {bans.length > 0 && (
                    <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">
                      {bans.length}
                    </span>
                  )}
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-4 px-4 pb-4 pt-2">
                  <div className="flex gap-2">
                    <Input
                      placeholder={t('blog.searchByTag')}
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
                    placeholder={t('blog.banReasonOptional')}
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
                            <Prohibit size={14} />
                            {t('blog.ban')}
                          </Button>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-2">{t('blog.bannedList')}</p>
                    {bansQuery.isLoading ? (
                      <CircleNotch size={20} className="animate-spin text-muted-foreground" />
                    ) : bans.length === 0 ? (
                      <p className="text-sm text-muted-foreground">{t('blog.noBans')}</p>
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
                              {t('blog.unban')}
                            </Button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Danger Zone Section */}
            <AccordionItem
              value="danger"
              className="border border-destructive/60 rounded-[var(--radius-md)] px-0 bg-destructive/5"
            >
              <AccordionTrigger className="px-4 py-3 hover:no-underline">
                <div className="flex items-center gap-2">
                  <Warning className="w-4 h-4 text-destructive" />
                  <span className="text-sm font-medium text-destructive">{t('blog.dangerZone')}</span>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-4 px-4 pb-4 pt-2">
                  <div className="text-sm text-muted-foreground">
                    {t('blog.dangerZoneDescription') || 'Необратимые действия для вашего блога'}
                  </div>
                  <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                    <AlertDialogTrigger asChild>
                      <Button variant="destructive" size="sm" className="w-full gap-2" disabled={isDeleting}>
                        <Warning size={16} aria-hidden />
                        {t('blog.deleteBlog')}
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>{t('blog.deleteBlogTitle')}</AlertDialogTitle>
                        <AlertDialogDescription>{t('blog.deleteBlogConfirm')}</AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel disabled={isDeleting}>{t('common.cancel')}</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={(e) => {
                            e.preventDefault();
                            handleDeleteBlog();
                          }}
                          disabled={isDeleting}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                          {isDeleting ? t('common.deleting') : t('common.delete')}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </div>
    </>
  );


  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={handleClose} direction="right">
        <Drawer.Content
          className="h-[96dvh] min-h-[92vh] flex flex-col p-0 gap-0"
          hideCloseButton
          showHandle
        >
          {content}
        </Drawer.Content>
      </Drawer>
    );
  }

  return (
    <Sheet open={open} onOpenChange={handleClose}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-md flex flex-col p-0 gap-0"
        hideCloseButton
      >
        {content}
      </SheetContent>
    </Sheet>
  );
}
