/**
 * Create Blog page — name, slug, avatar (required), optional banner with crop (same UX as article cover).
 */
import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router';
import { useCommunityBasePath, useRealmId } from '@/hooks/useRealm';
import type { Area } from 'react-easy-crop';
import { useTranslation } from '@/hooks/useTranslation';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useAuthStore } from '@/stores/authStore';
import { createBlog } from '@/api/blogs';
import { uploadImage } from '@/lib/upload';
import {
  BLOG_NAME_MAX_LENGTH,
  BLOG_SLUG_MAX_LENGTH,
  BLOG_AVATAR_MAX_SIZE,
  BLOG_BANNER_MAX_SIZE,
} from '@/lib/blog-constants';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { CropPreviewDialog } from '@/components/article-editor/CropPreviewDialog';
import { createCroppedImageBlob } from '@/pages/create-edit/utils';
import { Crop, RefreshCw, XCircle, ImagePlus } from 'lucide-react';
import { toast } from 'sonner';
import { queryKeys } from '@/lib/queryConstants';
import { useQueryClient } from '@tanstack/react-query';

function slugFromName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9а-яё_-]/gi, '')
    .slice(0, BLOG_SLUG_MAX_LENGTH);
}

export default function CreateBlogPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const communityBase = useCommunityBasePath();
  const realmId = useRealmId();
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();

  useDocumentTitle(t('createBlog.title'));

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [bannerOriginalUrl, setBannerOriginalUrl] = useState<string | null>(null);
  const [bannerCroppedUrl, setBannerCroppedUrl] = useState<string | null>(null);
  const [bannerCroppedBlob, setBannerCroppedBlob] = useState<Blob | null>(null);
  const [bannerCrop, setBannerCrop] = useState({ x: 0, y: 0 });
  const [bannerZoom, setBannerZoom] = useState(1);
  const [bannerCroppedAreaPixels, setBannerCroppedAreaPixels] = useState<Area | null>(null);
  const [isBannerCropDialogOpen, setIsBannerCropDialogOpen] = useState(false);
  const [isBannerProcessingImage, setIsBannerProcessingImage] = useState(false);
  const bannerFileInputRef = useRef<HTMLInputElement | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const slugDerived = useMemo(() => slugFromName(name), [name]);
  const effectiveSlug = slug.trim() || slugDerived;

  const nameError =
    name.trim().length > BLOG_NAME_MAX_LENGTH
      ? t('createBlog.nameLabel') + ` (max ${BLOG_NAME_MAX_LENGTH})`
      : null;
  const slugError =
    effectiveSlug.length > BLOG_SLUG_MAX_LENGTH
      ? t('createBlog.slugLabel') + ` (max ${BLOG_SLUG_MAX_LENGTH})`
      : null;
  const avatarError = avatarFile && avatarFile.size > BLOG_AVATAR_MAX_SIZE ? t('createBlog.avatarHint') : null;

  const isValid =
    name.trim().length >= 1 &&
    name.trim().length <= BLOG_NAME_MAX_LENGTH &&
    effectiveSlug.length >= 1 &&
    effectiveSlug.length <= BLOG_SLUG_MAX_LENGTH &&
    !!avatarFile &&
    avatarFile.size <= BLOG_AVATAR_MAX_SIZE;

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

  const revokeBannerUrl = useCallback((url: string | null) => {
    if (url?.startsWith('blob:')) URL.revokeObjectURL(url);
  }, []);

  const handleBannerFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        toast.error(t('createArticle.unsupportedFile'));
        e.target.value = '';
        return;
      }
      if (file.size > CHANNEL_BANNER_MAX_SIZE) {
        toast.error(t('createArticle.fileTooLarge') ?? 'File too large');
        e.target.value = '';
        return;
      }
      revokeBannerUrl(bannerOriginalUrl);
      revokeBannerUrl(bannerCroppedUrl);
      const url = URL.createObjectURL(file);
      setBannerCroppedUrl(null);
      setBannerCroppedBlob(null);
      setBannerOriginalUrl(url);
      setBannerCrop({ x: 0, y: 0 });
      setBannerZoom(1);
      setBannerCroppedAreaPixels(null);
      e.target.value = '';
      setIsBannerCropDialogOpen(true);
    },
    [bannerOriginalUrl, bannerCroppedUrl, revokeBannerUrl, t]
  );

  const handleBannerCropComplete = useCallback((_area: Area, pixels: Area) => {
    setBannerCroppedAreaPixels(pixels);
  }, []);

  const handleBannerConfirmCrop = useCallback(async () => {
    if (!bannerOriginalUrl || !bannerCroppedAreaPixels) return;
    try {
      setIsBannerProcessingImage(true);
      const blob = await createCroppedImageBlob(bannerOriginalUrl, bannerCroppedAreaPixels);
      revokeBannerUrl(bannerCroppedUrl);
      setBannerCroppedBlob(blob);
      setBannerCroppedUrl(URL.createObjectURL(blob));
      setIsBannerCropDialogOpen(false);
      setBannerCrop({ x: 0, y: 0 });
      setBannerZoom(1);
      bannerFileInputRef.current && (bannerFileInputRef.current.value = '');
    } catch {
      toast.error(t('createArticle.imageProcessingFailed'));
    } finally {
      setIsBannerProcessingImage(false);
    }
  }, [bannerOriginalUrl, bannerCroppedAreaPixels, bannerCroppedUrl, revokeBannerUrl, t]);

  const handleBannerCancelCrop = useCallback(() => {
    setIsBannerCropDialogOpen(false);
    setIsBannerProcessingImage(false);
    if (!bannerCroppedUrl && bannerOriginalUrl) {
      revokeBannerUrl(bannerOriginalUrl);
      setBannerOriginalUrl(null);
      setBannerCroppedBlob(null);
    }
    setBannerCrop({ x: 0, y: 0 });
    setBannerZoom(1);
    setBannerCroppedAreaPixels(null);
    bannerFileInputRef.current && (bannerFileInputRef.current.value = '');
  }, [bannerCroppedUrl, bannerOriginalUrl, revokeBannerUrl]);

  const handleBannerAdjustCrop = useCallback(() => {
    if (!bannerOriginalUrl) return;
    setBannerCrop({ x: 0, y: 0 });
    setBannerZoom(1);
    setBannerCroppedAreaPixels(null);
    setIsBannerCropDialogOpen(true);
  }, [bannerOriginalUrl]);

  const handleBannerRemove = useCallback(() => {
    revokeBannerUrl(bannerOriginalUrl);
    revokeBannerUrl(bannerCroppedUrl);
    setBannerOriginalUrl(null);
    setBannerCroppedUrl(null);
    setBannerCroppedBlob(null);
    setBannerCrop({ x: 0, y: 0 });
    setBannerZoom(1);
    setBannerCroppedAreaPixels(null);
    bannerFileInputRef.current && (bannerFileInputRef.current.value = '');
  }, [bannerOriginalUrl, bannerCroppedUrl, revokeBannerUrl]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid || !user || isSubmitting) return;

    setIsSubmitting(true);
    try {
      let avatarUrl = '';
      if (avatarFile) {
        const res = await uploadImage(avatarFile, 'blogs');
        avatarUrl = res.url;
      }
      let bannerUrl: string | null = null;
      if (bannerCroppedBlob) {
        const file = new File([bannerCroppedBlob], 'banner.jpg', { type: 'image/jpeg' });
        const res = await uploadImage(file, 'blog-banners');
        bannerUrl = res.url;
      }
      if (!realmId) {
        toast.error(t('common.error') ?? 'Realm is required');
        return;
      }
      const blog = await createBlog({
        name: name.trim(),
        slug: effectiveSlug,
        avatar_url: avatarUrl,
        banner_url: bannerUrl,
        realm_id: realmId,
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.subscribedBlogsPrefix() });
      queryClient.invalidateQueries({ queryKey: queryKeys.blogsPrefix() });
      toast.success(t('createBlog.title'));
      navigate(`${communityBase}/blogs/${blog.slug}`, { replace: true });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to create blog';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!user) return null;

  return (
    <main
      id="main"
      className="container py-6 px-4 sm:px-6"
    >
      <Card className="border-border/60 bg-surface-subtle rounded-[var(--radius-md)]">
        <CardHeader>
          <h1 className="text-xl font-semibold">{t('createBlog.title')}</h1>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="blog-name">{t('createBlog.nameLabel')}</Label>
              <Input
                id="blog-name"
                value={name}
                onChange={handleNameChange}
                placeholder={t('createBlog.namePlaceholder')}
                maxLength={BLOG_NAME_MAX_LENGTH + 10}
                className="border-border/60 bg-background rounded-[var(--radius-md)]"
              />
              {nameError && <p className="text-sm text-destructive">{nameError}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="blog-slug">{t('createBlog.slugLabel')}</Label>
              <Input
                id="blog-slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder={slugDerived || t('createBlog.slugPlaceholder')}
                maxLength={BLOG_SLUG_MAX_LENGTH + 10}
                className="border-border/60 bg-background rounded-[var(--radius-md)]"
              />
              {slugError && <p className="text-sm text-destructive">{slugError}</p>}
            </div>

            <div className="space-y-2">
              <Label>{t('createBlog.avatarLabel')}</Label>
              <p className="text-xs text-muted-foreground">{t('createBlog.avatarHint')}</p>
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

            <div className="space-y-2">
              <Label className="text-sm font-semibold">{t('createBlog.bannerLabel')}</Label>
              <p className="text-xs text-muted-foreground">{t('createBlog.bannerHint')}</p>
              {bannerCroppedUrl ? (
                <>
                  <div className="relative overflow-hidden rounded-lg border border-border/60 bg-surface-subtle aspect-[21/9] w-full">
                    <img src={bannerCroppedUrl} alt="" className="w-full h-full object-cover" />
                  </div>
                  <p className="text-[10px] sm:text-xs text-muted-foreground">21:9</p>
                  <div className="flex flex-wrap gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleBannerAdjustCrop}
                      disabled={!bannerOriginalUrl}
                    >
                      <Crop className="h-3 w-3 mr-1" />
                      {t('createArticle.adjustCrop')}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => bannerFileInputRef.current?.click()}
                    >
                      <RefreshCw className="h-3 w-3 mr-1" />
                      {t('createArticle.replaceImage')}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive"
                      onClick={handleBannerRemove}
                    >
                      <XCircle className="h-3 w-3 mr-1" />
                      {t('createArticle.removeImage')}
                    </Button>
                  </div>
                </>
              ) : (
                <div
                  className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border/60 bg-muted/20 py-8 px-4 text-center aspect-[21/9] w-full cursor-pointer transition-colors hover:bg-muted/30"
                  role="button"
                  tabIndex={0}
                  onClick={() => bannerFileInputRef.current?.click()}
                  onKeyDown={(e) => e.key === 'Enter' && bannerFileInputRef.current?.click()}
                >
                  <ImagePlus className="h-8 w-8 text-muted-foreground mb-2" />
                  <p className="text-sm font-medium">{t('createBlog.addBannerImage')}</p>
                  <p className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">21:9</p>
                </div>
              )}
              <input
                ref={bannerFileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleBannerFileSelect}
              />
            </div>

            <CropPreviewDialog
              open={isBannerCropDialogOpen}
              onOpenChange={setIsBannerCropDialogOpen}
              imageUrl={bannerOriginalUrl}
              crop={bannerCrop}
              zoom={bannerZoom}
              onCropChange={setBannerCrop}
              onZoomChange={setBannerZoom}
              onCropComplete={handleBannerCropComplete}
              isProcessing={isBannerProcessingImage}
              hasCroppedArea={Boolean(bannerCroppedAreaPixels)}
              onConfirm={handleBannerConfirmCrop}
              onCancel={handleBannerCancelCrop}
              aspect={21 / 9}
              titleKey="createBlog.refineBannerImage"
            />

            <Button type="submit" disabled={!isValid || isSubmitting} className="min-w-[44px]">
              {isSubmitting ? t('createBlog.creating') : t('createBlog.submit')}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
