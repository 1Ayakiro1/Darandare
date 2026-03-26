import { useState } from 'react';
import { useTranslation } from '@/hooks/useTranslation';
import { useQueryClient } from '@tanstack/react-query';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { toast } from 'sonner';
import { addBlogEditor, removeBlogEditor, banUserInBlog } from '@/api/blogs';
import { Input } from '@/components/ui/input';

interface BlogUserManageDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  blogId: string;
  user: {
    id: string;
    username: string;
    avatar_url?: string | null;
    role?: string;
  };
  isCurrentUserOwner: boolean;
}

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export function BlogUserManageDialog({
  blogId,
  user,
  open,
  onOpenChange,
  isCurrentUserOwner,
}: BlogUserManageDialogProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [isLoading, setIsLoading] = useState(false);
  const [showBanInput, setShowBanInput] = useState(false);
  const [banReason, setBanReason] = useState('');
  const [banDuration, setBanDuration] = useState('24h');
  const [customHours, setCustomHours] = useState('');

  const handlePromote = async () => {
    try {
      setIsLoading(true);
      await addBlogEditor(blogId, user.id);
      queryClient.invalidateQueries({ queryKey: ['blog-users', blogId] });
      queryClient.invalidateQueries({ queryKey: ['blog-editors', blogId] });
      toast.success(t('blog.editorAdded') || 'User promoted to admin');
      onOpenChange(false);
    } catch (e) {
      toast.error(t('common.error') || 'Error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemote = async () => {
    try {
      setIsLoading(true);
      await removeBlogEditor(blogId, user.id);
      queryClient.invalidateQueries({ queryKey: ['blog-users', blogId] });
      queryClient.invalidateQueries({ queryKey: ['blog-editors', blogId] });
      toast.success(t('blog.editorRemoved') || 'User demoted to member');
      onOpenChange(false);
    } catch (e) {
      toast.error(t('common.error') || 'Error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBan = async () => {
    try {
      setIsLoading(true);
      let expiresAt: string | null = null;
      if (banDuration !== "permanent") {
        let hours = 24;
        if (banDuration === "custom") {
          hours = Number(customHours) || 24;
        } else {
          const match = banDuration.match(/^(\d+)(h|d)$/);
          if (match) {
            const val = parseInt(match[1], 10);
            if (match[2] === 'h') hours = val;
            if (match[2] === 'd') hours = val * 24;
          }
        }
        expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
      }

      await banUserInBlog(blogId, user.id, banReason.trim() || undefined, expiresAt || undefined);
      queryClient.invalidateQueries({ queryKey: ['blog-users', blogId] });
      queryClient.invalidateQueries({ queryKey: ['blog-bans', blogId] });
      queryClient.invalidateQueries({ queryKey: ['blog-members', blogId] });
      queryClient.invalidateQueries({ queryKey: ['blog-subscribed', blogId] });
      toast.success(t('blog.userBanned') || 'User has been banned');
      onOpenChange(false);
    } catch (e) {
      toast.error(t('common.error') || 'Error');
    } finally {
      setIsLoading(false);
    }
  };

  // Only the blog owner can promote/demote admins
  const canPromoteDemote = isCurrentUserOwner && user.role !== 'owner';
  
  // Admins can ban ordinary members. Owners can ban anyone except owners.
  const canBan = user.role !== 'owner';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{t('blog.manageUser') || 'Manage User'}</DialogTitle>
          <DialogDescription>
            {t('blog.manageUserDesc') || 'Change roles or restrict access for this user.'}
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-4 py-4">
          <Avatar className="h-10 w-10">
            <AvatarImage src={user.avatar_url ?? undefined} />
            <AvatarFallback>{user.username?.[0]?.toUpperCase() || '?'}</AvatarFallback>
          </Avatar>
          <div>
            <div className="font-semibold">@{user.username}</div>
            <div className="text-sm text-muted-foreground capitalize">{user.role || t('common.member')}</div>
          </div>
        </div>

        <div className="space-y-3 py-2">
          {canPromoteDemote && (
            user.role === 'admin' ? (
              <Button 
                variant="outline" 
                className="w-full justify-start" 
                onClick={handleDemote}
                disabled={isLoading}
              >
                {t('blog.demoteToMember') || 'Demote to Member'}
              </Button>
            ) : (
              <Button 
                variant="outline" 
                className="w-full justify-start" 
                onClick={handlePromote}
                disabled={isLoading}
              >
                {t('blog.promoteToAdmin') || 'Promote to Admin'}
              </Button>
            )
          )}

          {canBan && !showBanInput && (
            <Button 
              variant="destructive" 
              className="w-full justify-start" 
              onClick={() => setShowBanInput(true)}
              disabled={isLoading}
            >
              {t('blog.banUser') || 'Ban User'}
            </Button>
          )}

          {showBanInput && (
            <div className="space-y-4 mt-2 p-3 border rounded-md border-destructive/20 bg-destructive/5">
              <div>
                <Label className="text-xs mb-1 block">{t('admin.users.banDuration') || 'Срок бана'}</Label>
                <Select value={banDuration} onValueChange={setBanDuration}>
                  <SelectTrigger className="bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1h">1 {t('admin.users.hour') || 'час'}</SelectItem>
                    <SelectItem value="6h">6 {t('admin.users.hours') || 'часов'}</SelectItem>
                    <SelectItem value="12h">12 {t('admin.users.hours') || 'часов'}</SelectItem>
                    <SelectItem value="24h">24 {t('admin.users.hours') || 'часа'}</SelectItem>
                    <SelectItem value="3d">3 {t('admin.users.days') || 'дня'}</SelectItem>
                    <SelectItem value="7d">7 {t('admin.users.days') || 'дней'}</SelectItem>
                    <SelectItem value="14d">14 {t('admin.users.days') || 'дней'}</SelectItem>
                    <SelectItem value="30d">30 {t('admin.users.days') || 'дней'}</SelectItem>
                    <SelectItem value="permanent">{t('admin.users.permanent') || 'Навсегда'}</SelectItem>
                    <SelectItem value="custom">{t('admin.users.custom') || 'Свой срок (часы)'}</SelectItem>
                  </SelectContent>
                </Select>
                {banDuration === 'custom' && (
                  <div className="flex items-center gap-2 mt-2">
                    <Input
                      type="number"
                      min="1"
                      placeholder={t('admin.users.customHoursPlaceholder') || 'Кол-во часов'}
                      value={customHours}
                      onChange={(e) => setCustomHours(e.target.value)}
                      className="w-full bg-background"
                    />
                  </div>
                )}
              </div>
              <div>
                <Label className="text-xs mb-1 block">{t('blog.banReasonOptional') || 'Причина бана (необязательно)'}</Label>
                <Input
                  placeholder={t('blog.banReasonOptional') || 'Reason for ban (optional)...'}
                  value={banReason}
                  onChange={(e) => setBanReason(e.target.value)}
                  className="bg-background"
                  autoFocus
                />
              </div>
              <div className="flex gap-2 pt-2">
                <Button variant="destructive" size="sm" className="flex-1" disabled={isLoading} onClick={handleBan}>
                  {t('blog.confirmBan') || 'Confirm Ban'}
                </Button>
                <Button variant="ghost" size="sm" className="flex-1" disabled={isLoading} onClick={() => setShowBanInput(false)}>
                  {t('common.cancel') || 'Cancel'}
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
