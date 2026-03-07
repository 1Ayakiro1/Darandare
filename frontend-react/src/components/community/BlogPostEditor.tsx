/**
 * Post editor for a blog: content (required), optional title, one preview image.
 * Uses blog-constants for validation.
 */
import { useState, useRef, useCallback } from 'react';
import { CircleNotch, PaperPlaneTilt, X } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { useTranslation } from '@/hooks/useTranslation';
import { createPost } from '@/api/posts';
import { uploadImage } from '@/lib/upload';
import {
  POST_CONTENT_MAX_LENGTH,
  POST_TITLE_MAX_LENGTH,
  POST_PREVIEW_IMAGE_MAX_SIZE,
} from '@/lib/blog-constants';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const MIN_CONTENT_LENGTH = 1;

interface BlogPostEditorProps {
  blogId: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export function BlogPostEditor({ blogId, onSuccess, onCancel }: BlogPostEditorProps) {
  const { t } = useTranslation();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [content, setContent] = useState('');
  const [title, setTitle] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const contentLen = content.length;
  const titleLen = title.length;
  const contentValid =
    content.trim().length >= MIN_CONTENT_LENGTH && contentLen <= POST_CONTENT_MAX_LENGTH;
  const titleValid = titleLen <= POST_TITLE_MAX_LENGTH;
  const imageValid = !imageFile || imageFile.size <= POST_PREVIEW_IMAGE_MAX_SIZE;
  const isValid = contentValid && titleValid && imageValid;

  const handleContentChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    if (val.length <= POST_CONTENT_MAX_LENGTH) setContent(val);
    const ta = e.target;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 300) + 'px';
  }, []);

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (val.length <= POST_TITLE_MAX_LENGTH) setTitle(val);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setImageFile(file);
    if (file) setImagePreview(URL.createObjectURL(file));
    else setImagePreview(null);
  };

  const handleSubmit = async () => {
    if (!isValid || isSubmitting) return;
    if (imageFile && imageFile.size > POST_PREVIEW_IMAGE_MAX_SIZE) {
      toast.error(t('createBlog.avatarHint'));
      return;
    }

    setIsSubmitting(true);
    try {
      let imageUrl: string | undefined;
      if (imageFile) {
        const res = await uploadImage(imageFile, 'blogs', undefined, undefined, blogId);
        imageUrl = res.url;
      }
      await createPost({
        blog_id: blogId,
        content: content.trim(),
        title: title.trim() || undefined,
        image_url: imageUrl,
      });
      setContent('');
      setTitle('');
      setImageFile(null);
      setImagePreview(null);
      if (textareaRef.current) textareaRef.current.style.height = 'auto';
      onSuccess();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to publish');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="border-border/60 bg-surface-subtle rounded-[var(--radius-md)]">
      <CardContent className="p-4">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium">{t('blog.publish')}</h3>
            <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={onCancel} aria-label={t('common.cancel')}>
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="space-y-2">
            <Label htmlFor="post-title" className="text-xs text-muted-foreground">
              {t('discussion.titleLabel')} ({t('common.optional')})
            </Label>
            <Input
              id="post-title"
              value={title}
              onChange={handleTitleChange}
              placeholder={t('discussion.titlePlaceholder')}
              maxLength={POST_TITLE_MAX_LENGTH + 10}
              className="border-border/60 rounded-[var(--radius-md)]"
            />
            <span className="text-xs text-muted-foreground">
              {titleLen}/{POST_TITLE_MAX_LENGTH}
            </span>
          </div>

          <div className="space-y-2">
            <Label htmlFor="post-content" className="text-xs text-muted-foreground">
              {t('discussion.contentLabel')}
            </Label>
            <textarea
              ref={textareaRef}
              id="post-content"
              value={content}
              onChange={handleContentChange}
              placeholder={t('discussion.contentPlaceholder')}
              rows={3}
              className={cn(
                'w-full resize-none rounded-[var(--radius-md)] border border-border/60 bg-background px-3 py-2 text-sm',
                'placeholder:text-muted-foreground/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent'
              )}
            />
            <span
              className={cn(
                'text-xs tabular-nums',
                contentLen > POST_CONTENT_MAX_LENGTH * 0.9 ? 'text-destructive' : 'text-muted-foreground'
              )}
            >
              {contentLen}/{POST_CONTENT_MAX_LENGTH}
            </span>
          </div>

          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground">{t('createBlog.avatarLabel')} ({t('common.optional')})</Label>
            <p className="text-xs text-muted-foreground">{t('createBlog.avatarHint')}</p>
            <div className="flex items-center gap-3">
              {imagePreview && (
                <img
                  src={imagePreview}
                  alt=""
                  className="h-20 w-20 object-cover rounded-[var(--radius-md)] border border-border/60"
                />
              )}
              <Input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="border-border/60 rounded-[var(--radius-md)]"
              />
            </div>
            {imageFile && imageFile.size > POST_PREVIEW_IMAGE_MAX_SIZE && (
              <p className="text-xs text-destructive">{t('createBlog.avatarHint')}</p>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={onCancel} className="min-w-[44px]">
              {t('common.cancel')}
            </Button>
            <Button size="sm" disabled={!isValid || isSubmitting} onClick={handleSubmit} className="min-w-[44px]">
              {isSubmitting ? (
                <CircleNotch size={14} className="animate-spin" />
              ) : (
                <PaperPlaneTilt size={14} />
              )}
              {t('community.publish')}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
