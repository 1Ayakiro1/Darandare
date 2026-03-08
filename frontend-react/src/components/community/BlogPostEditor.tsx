/**
 * Post editor for a blog: content (required), optional title, one preview image.
 * Layout and styling aligned with article editor (CreateArticleStepMeta): sections, labels, sticky bar.
 * Preview image: same crop dialog as article editor; cropped image is uploaded as cover.
 * Supports create and edit (when post prop is set).
 */
import { useState, useRef, useCallback, useEffect } from 'react';
import type { Area } from 'react-easy-crop';
import { CircleNotch, PaperPlaneTilt, Plus, ArrowClockwise, XCircle, Crop, Link } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useTranslation } from '@/hooks/useTranslation';
import { createPost, updatePost } from '@/api/posts';
import { uploadImage } from '@/lib/upload';
import {
  POST_CONTENT_MAX_LENGTH,
  POST_TITLE_MAX_LENGTH,
  POST_PREVIEW_IMAGE_MAX_SIZE,
} from '@/lib/blog-constants';
import { createCroppedImageBlob } from '@/pages/create-edit/utils';
import { CropPreviewDialog } from '@/components/article-editor/CropPreviewDialog';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { logger } from '@/lib/logger';
import type { Post } from '@/types/post';

const MIN_CONTENT_LENGTH = 1;

interface BlogPostEditorProps {
  blogId: string;
  /** When set, editor is in edit mode: form pre-filled, submit calls updatePost. */
  post?: Post | null;
  onSuccess: () => void;
  onCancel: () => void;
}

export function BlogPostEditor({ blogId, post, onSuccess, onCancel }: BlogPostEditorProps) {
  const { t } = useTranslation();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [content, setContent] = useState('');
  const [title, setTitle] = useState('');
  /** Blob URL of the selected file (before crop); used as source in crop dialog. */
  const [originalImageUrl, setOriginalImageUrl] = useState<string | null>(null);
  /** Preview URL after crop (object URL of croppedImageBlob). */
  const [croppedImageUrl, setCroppedImageUrl] = useState<string | null>(null);
  /** Cropped blob to upload on submit. */
  const [croppedImageBlob, setCroppedImageBlob] = useState<Blob | null>(null);
  /** Current image URL in edit mode (from post.image_url); shown when no new/cropped image. */
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCropDialogOpen, setIsCropDialogOpen] = useState(false);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [isExternalImageDialogOpen, setIsExternalImageDialogOpen] = useState(false);
  const [externalImageUrl, setExternalImageUrl] = useState('');

  useEffect(() => {
    if (post) {
      setTitle(post.title ?? '');
      setContent(post.content ?? '');
      setExistingImageUrl(post.image_url ?? null);
      setOriginalImageUrl(null);
      setCroppedImageUrl(null);
      setCroppedImageBlob(null);
    } else {
      setTitle('');
      setContent('');
      setExistingImageUrl(null);
      setOriginalImageUrl(null);
      setCroppedImageUrl(null);
      setCroppedImageBlob(null);
    }
  }, [post?.id]);

  const contentLen = content.length;
  const titleLen = title.length;
  const contentValid =
    content.trim().length >= MIN_CONTENT_LENGTH && contentLen <= POST_CONTENT_MAX_LENGTH;
  const titleValid = titleLen <= POST_TITLE_MAX_LENGTH;
  const imageValid = !croppedImageBlob || croppedImageBlob.size <= POST_PREVIEW_IMAGE_MAX_SIZE;
  const isValid = contentValid && titleValid && imageValid;

  const handleContentChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    if (val.length <= POST_CONTENT_MAX_LENGTH) setContent(val);
    const ta = e.target;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 400) + 'px';
  }, []);

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (val.length <= POST_TITLE_MAX_LENGTH) setTitle(val);
  };

  const revokeBlobUrl = useCallback((url: string | null) => {
    if (url?.startsWith('blob:')) URL.revokeObjectURL(url);
  }, []);

  const handleImageSelection = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    e.target.value = '';
    if (!file) return;
    if (file.size > POST_PREVIEW_IMAGE_MAX_SIZE) {
      toast.error(t('blog.postPreviewImageHint'));
      return;
    }
    revokeBlobUrl(originalImageUrl);
    revokeBlobUrl(croppedImageUrl);
    const url = URL.createObjectURL(file);
    setOriginalImageUrl(url);
    setCroppedImageUrl(null);
    setCroppedImageBlob(null);
    setCroppedAreaPixels(null);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    requestAnimationFrame(() => setIsCropDialogOpen(true));
  };

  const onCropComplete = useCallback((_area: Area, pixels: Area) => {
    setCroppedAreaPixels(pixels);
  }, []);

  const handleConfirmCrop = useCallback(async () => {
    if (!originalImageUrl || !croppedAreaPixels) return;
    try {
      setIsProcessingImage(true);
      const blob = await createCroppedImageBlob(originalImageUrl, croppedAreaPixels);
      revokeBlobUrl(croppedImageUrl);
      const objectUrl = URL.createObjectURL(blob);
      setCroppedImageBlob(blob);
      setCroppedImageUrl(objectUrl);
      setIsCropDialogOpen(false);
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setCroppedAreaPixels(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      logger.error('Failed to crop image', err);
      const isExternalUrl =
        typeof originalImageUrl === 'string' &&
        (originalImageUrl.startsWith('http://') || originalImageUrl.startsWith('https://'));
      toast.error(
        isExternalUrl
          ? t('createArticle.externalImageLoadFailed')
          : t('createArticle.imageProcessingFailed')
      );
    } finally {
      setIsProcessingImage(false);
    }
  }, [originalImageUrl, croppedAreaPixels, croppedImageUrl, revokeBlobUrl, t, toast]);

  const handleCancelCrop = useCallback(() => {
    setIsCropDialogOpen(false);
    setIsProcessingImage(false);
    if (!croppedImageUrl && originalImageUrl) {
      revokeBlobUrl(originalImageUrl);
      setOriginalImageUrl(null);
      setCroppedImageBlob(null);
    }
    setCroppedAreaPixels(null);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    if (!croppedImageBlob && !croppedImageUrl && fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [croppedImageBlob, croppedImageUrl, originalImageUrl, revokeBlobUrl]);

  const handleAdjustCrop = useCallback(() => {
    if (!originalImageUrl) return;
    setCroppedAreaPixels(null);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setIsCropDialogOpen(true);
  }, [originalImageUrl]);

  const applyExternalImageUrl = useCallback(() => {
    const url = externalImageUrl.trim();
    if (!url.startsWith('http')) {
      toast.error(t('createArticle.invalidImageUrl') || t('common.error'));
      return;
    }
    revokeBlobUrl(croppedImageUrl);
    setOriginalImageUrl(url);
    setCroppedImageUrl(null);
    setCroppedImageBlob(null);
    setCroppedAreaPixels(null);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setIsExternalImageDialogOpen(false);
    setExternalImageUrl('');
    requestAnimationFrame(() => setIsCropDialogOpen(true));
  }, [externalImageUrl, croppedImageUrl, revokeBlobUrl, t]);

  const handleRemoveImage = useCallback(() => {
    revokeBlobUrl(originalImageUrl);
    revokeBlobUrl(croppedImageUrl);
    setOriginalImageUrl(null);
    setCroppedImageUrl(null);
    setCroppedImageBlob(null);
    setExistingImageUrl(null);
    setCroppedAreaPixels(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, [originalImageUrl, croppedImageUrl, revokeBlobUrl]);

  const handleSubmit = async () => {
    if (!isValid || isSubmitting) return;
    if (croppedImageBlob && croppedImageBlob.size > POST_PREVIEW_IMAGE_MAX_SIZE) {
      toast.error(t('blog.postPreviewImageHint'));
      return;
    }

    setIsSubmitting(true);
    try {
      let imageUrl: string | undefined;
      if (croppedImageBlob) {
        const file = new File(
          [croppedImageBlob],
          `post-preview-${Date.now()}.jpg`,
          { type: croppedImageBlob.type || 'image/jpeg' }
        );
        const res = await uploadImage(file, 'blogs', undefined, undefined, blogId);
        imageUrl = res.url;
      } else if (post && existingImageUrl != null) {
        imageUrl = post.image_url ?? undefined;
      } else {
        imageUrl = undefined;
      }

      if (post) {
        await updatePost(post.id, {
          content: content.trim(),
          title: title.trim() || undefined,
          image_url: imageUrl ?? undefined,
        });
      } else {
        await createPost({
          blog_id: blogId,
          content: content.trim(),
          title: title.trim() || undefined,
          image_url: imageUrl,
        });
      }

      setContent('');
      setTitle('');
      revokeBlobUrl(croppedImageUrl);
      revokeBlobUrl(originalImageUrl);
      setOriginalImageUrl(null);
      setCroppedImageUrl(null);
      setCroppedImageBlob(null);
      setExistingImageUrl(null);
      if (textareaRef.current) textareaRef.current.style.height = 'auto';
      onSuccess();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to publish');
    } finally {
      setIsSubmitting(false);
    }
  };

  const hasPreview = !!(croppedImageUrl || existingImageUrl);
  const cropDialogImageUrl = originalImageUrl;

  return (
    <div className="min-h-full flex flex-col bg-background">
      <div className="flex-1 min-h-0 w-full">
        <div className="mx-auto w-full max-w-2xl space-y-6 sm:space-y-8 pt-4 sm:pt-6 pb-28 sm:pb-24">
          {/* Заголовок (необязательно) */}
          <div className="space-y-1.5">
            <Label htmlFor="post-title" className="text-sm font-semibold">
              {t('discussion.titleLabel')} ({t('common.optional')})
            </Label>
            <div className="relative">
              <Input
                id="post-title"
                value={title}
                onChange={handleTitleChange}
                placeholder={t('discussion.titlePlaceholder')}
                maxLength={POST_TITLE_MAX_LENGTH}
                className={cn(
                  'rounded-lg border bg-background px-4 py-3 text-base font-medium outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring-secondary,var(--ring)))] focus-visible:ring-offset-2 transition-all'
                )}
              />
              <span className="absolute bottom-3 right-3 text-xs text-muted-foreground tabular-nums pointer-events-none">
                {titleLen}/{POST_TITLE_MAX_LENGTH}
              </span>
            </div>
          </div>

          {/* Контент */}
          <div className="space-y-1.5">
            <Label htmlFor="post-content" className="text-sm font-semibold">
              {t('discussion.contentLabel')}
              {content.trim().length < MIN_CONTENT_LENGTH && (
                <span className="text-destructive ml-0.5">*</span>
              )}
            </Label>
            <div className="relative">
              <Textarea
                ref={textareaRef}
                id="post-content"
                value={content}
                onChange={handleContentChange}
                placeholder={t('discussion.contentPlaceholder')}
                rows={5}
                className={cn(
                  'min-h-[140px] sm:min-h-[180px] w-full resize-none rounded-lg border bg-background px-4 py-3 text-sm leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring-secondary,var(--ring)))] focus-visible:ring-offset-2 transition-all',
                  'placeholder:text-muted-foreground/60'
                )}
              />
              <span
                className={cn(
                  'absolute bottom-3 right-3 text-xs tabular-nums pointer-events-none',
                  contentLen > POST_CONTENT_MAX_LENGTH * 0.9 ? 'text-destructive' : 'text-muted-foreground'
                )}
              >
                {contentLen}/{POST_CONTENT_MAX_LENGTH}
              </span>
            </div>
            {content.trim().length < MIN_CONTENT_LENGTH && (
              <p className="text-xs text-muted-foreground">{t('blog.contentRequired')}</p>
            )}
          </div>

          {/* Превью поста */}
          <div className="space-y-2">
            <Label className="text-sm font-semibold">{t('blog.postPreviewImageLabel')}</Label>
            <p className="text-xs text-muted-foreground">{t('blog.postPreviewImageHint')}</p>
            {hasPreview ? (
              <>
                <div className="relative overflow-hidden rounded-lg border border-border/60 bg-surface-subtle aspect-video w-full">
                  <img
                    src={croppedImageUrl ?? existingImageUrl ?? ''}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {originalImageUrl && (
                    <Button variant="outline" size="sm" type="button" onClick={handleAdjustCrop}>
                      <Crop size={12} className="mr-1" />
                      {t('createArticle.adjustCrop')}
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <ArrowClockwise size={12} className="mr-1" />
                    {t('createArticle.replaceImage')}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    type="button"
                    onClick={() => setIsExternalImageDialogOpen(true)}
                  >
                    <Link size={12} className="mr-1" />
                    {t('createArticle.useExternalImage')}
                  </Button>
                  <Button variant="destructive" size="sm" type="button" onClick={handleRemoveImage}>
                    <XCircle size={12} className="mr-1" />
                    {t('createArticle.removeImage')}
                  </Button>
                </div>
              </>
            ) : (
              <div
                className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border/60 bg-muted/20 py-8 px-4 text-center aspect-video w-full cursor-pointer hover:bg-muted/30 transition-colors"
                role="button"
                tabIndex={0}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => e.key === 'Enter' && fileInputRef.current?.click()}
              >
                <Plus size={32} className="text-muted-foreground mb-2" />
                <p className="text-sm font-medium">{t('createArticle.addCoverImage')}</p>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleImageSelection}
            />
            {croppedImageBlob && croppedImageBlob.size > POST_PREVIEW_IMAGE_MAX_SIZE && (
              <p className="text-xs text-destructive">{t('blog.postPreviewImageHint')}</p>
            )}
          </div>
        </div>
      </div>

      {/* Sticky bottom bar (article-editor style) */}
      <div
        className={cn(
          'sticky bottom-0 z-10 w-full min-h-[44px] shrink-0',
          'mt-auto pt-5 pb-5 sm:pt-4 sm:pb-4',
          'bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 border-t border-border/80 shadow-[0_-4px_12px_-2px_rgba(0,0,0,0.08)] dark:shadow-[0_-4px_12px_-2px_rgba(0,0,0,0.25)]'
        )}
      >
        <div className="container flex flex-wrap justify-end gap-2 sm:gap-4 px-4 sm:px-6">
          <Button
            variant="outline"
            onClick={onCancel}
            className="min-h-[44px] min-w-[44px] gap-1.5 text-sm sm:h-10 sm:gap-2"
          >
            {t('common.cancel')}
          </Button>
          <Button
            disabled={!isValid || isSubmitting}
            onClick={handleSubmit}
            className="min-h-[44px] min-w-[44px] gap-1.5 text-sm sm:h-10 sm:gap-2"
          >
            {isSubmitting ? (
              <CircleNotch size={18} className="animate-spin shrink-0" />
            ) : (
              <PaperPlaneTilt size={18} className="shrink-0" />
            )}
            {t('community.publish')}
          </Button>
        </div>
      </div>

      <Dialog open={isExternalImageDialogOpen} onOpenChange={setIsExternalImageDialogOpen}>
        <DialogContent className="max-w-[min(400px,calc(100vw-2rem))] p-4 sm:p-6">
          <DialogHeader>
            <DialogTitle>{t('createArticle.externalImageTitle') || 'Image URL'}</DialogTitle>
            <DialogDescription>
              {t('createArticle.externalImageDescription') || 'Paste a direct image link (https).'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 pt-2">
            <Label htmlFor="post-external-image-url">{t('createArticle.externalImageLabel') || 'URL'}</Label>
            <Input
              id="post-external-image-url"
              placeholder="https://…"
              value={externalImageUrl}
              onChange={(e) => setExternalImageUrl(e.target.value)}
            />
          </div>
          <DialogFooter className="pt-4">
            <Button variant="ghost" onClick={() => setIsExternalImageDialogOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button onClick={applyExternalImageUrl}>{t('common.apply')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <CropPreviewDialog
        open={isCropDialogOpen}
        onOpenChange={setIsCropDialogOpen}
        imageUrl={cropDialogImageUrl}
        crop={crop}
        zoom={zoom}
        onCropChange={setCrop}
        onZoomChange={setZoom}
        onCropComplete={onCropComplete}
        isProcessing={isProcessingImage}
        hasCroppedArea={croppedAreaPixels !== null}
        onConfirm={handleConfirmCrop}
        onCancel={handleCancelCrop}
      />
    </div>
  );
}
