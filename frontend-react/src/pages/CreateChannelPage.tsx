/**
 * Create Channel page — name, slug, avatar (required). Redirects to channel page on success.
 */
import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from '@/hooks/useTranslation';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useAuthStore } from '@/stores/authStore';
import { createChannel } from '@/api/channels';
import { uploadImage } from '@/lib/upload';
import { CHANNEL_NAME_MAX_LENGTH, CHANNEL_SLUG_MAX_LENGTH, CHANNEL_AVATAR_MAX_SIZE } from '@/lib/channel-constants';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { toast } from 'sonner';
import { queryKeys } from '@/lib/queryConstants';
import { useQueryClient } from '@tanstack/react-query';
import { useAppShell } from '@/components/app-shell';

function slugFromName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9а-яё_-]/gi, '')
    .slice(0, CHANNEL_SLUG_MAX_LENGTH);
}

export default function CreateChannelPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const { insideAppShell } = useAppShell();

  useDocumentTitle(t('createChannel.title'));

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const slugDerived = useMemo(() => slugFromName(name), [name]);
  const effectiveSlug = slug.trim() || slugDerived;

  const nameError =
    name.trim().length > CHANNEL_NAME_MAX_LENGTH
      ? t('createChannel.nameLabel') + ` (max ${CHANNEL_NAME_MAX_LENGTH})`
      : null;
  const slugError =
    effectiveSlug.length > CHANNEL_SLUG_MAX_LENGTH
      ? t('createChannel.slugLabel') + ` (max ${CHANNEL_SLUG_MAX_LENGTH})`
      : null;
  const avatarError = avatarFile && avatarFile.size > CHANNEL_AVATAR_MAX_SIZE ? t('createChannel.avatarHint') : null;

  const isValid =
    name.trim().length >= 1 &&
    name.trim().length <= CHANNEL_NAME_MAX_LENGTH &&
    effectiveSlug.length >= 1 &&
    effectiveSlug.length <= CHANNEL_SLUG_MAX_LENGTH &&
    !!avatarFile &&
    avatarFile.size <= CHANNEL_AVATAR_MAX_SIZE;

  useEffect(() => {
    if (!user) {
      navigate('/auth', { replace: true });
    }
  }, [user, navigate]);

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    setName(v);
    if (!slug.trim()) setSlug(slugFromName(v));
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setAvatarFile(file);
    if (file) {
      setAvatarPreview(URL.createObjectURL(file));
    } else {
      setAvatarPreview(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid || !user || isSubmitting) return;

    setIsSubmitting(true);
    try {
      let avatarUrl = '';
      if (avatarFile) {
        const res = await uploadImage(avatarFile, 'channels');
        avatarUrl = res.url;
      }
      const channel = await createChannel({
        name: name.trim(),
        slug: effectiveSlug,
        avatar_url: avatarUrl,
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.subscribedChannels() });
      toast.success(t('createChannel.title'));
      navigate(`/community/channels/${channel.slug}`, { replace: true });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to create channel';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!user) return null;

  return (
    <main
      id="main"
      className={insideAppShell ? 'container py-6 px-4 sm:px-6' : 'container py-8 px-4 sm:px-6 max-w-lg mx-auto'}
    >
      <Card className="border-border/60 bg-surface-subtle rounded-[var(--radius-md)]">
        <CardHeader>
          <h1 className="text-xl font-semibold">{t('createChannel.title')}</h1>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="channel-name">{t('createChannel.nameLabel')}</Label>
              <Input
                id="channel-name"
                value={name}
                onChange={handleNameChange}
                placeholder={t('createChannel.namePlaceholder')}
                maxLength={CHANNEL_NAME_MAX_LENGTH + 10}
                className="border-border/60 bg-background rounded-[var(--radius-md)]"
              />
              {nameError && <p className="text-sm text-destructive">{nameError}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="channel-slug">{t('createChannel.slugLabel')}</Label>
              <Input
                id="channel-slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder={slugDerived || t('createChannel.slugPlaceholder')}
                maxLength={CHANNEL_SLUG_MAX_LENGTH + 10}
                className="border-border/60 bg-background rounded-[var(--radius-md)]"
              />
              {slugError && <p className="text-sm text-destructive">{slugError}</p>}
            </div>

            <div className="space-y-2">
              <Label>{t('createChannel.avatarLabel')}</Label>
              <p className="text-xs text-muted-foreground">{t('createChannel.avatarHint')}</p>
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16 rounded-[var(--radius-md)]">
                  <AvatarImage src={avatarPreview ?? undefined} alt="" />
                  <AvatarFallback className="rounded-[var(--radius-md)]">?</AvatarFallback>
                </Avatar>
                <Input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  className="border-border/60 rounded-[var(--radius-md)]"
                />
              </div>
              {avatarError && <p className="text-sm text-destructive">{avatarError}</p>}
            </div>

            <Button type="submit" disabled={!isValid || isSubmitting} className="min-w-[44px]">
              {isSubmitting ? t('createChannel.creating') : t('createChannel.submit')}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
