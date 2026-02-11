import { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Hash, Loader2, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/hooks/useTranslation';
import { useAuthStore } from '@/stores/authStore';
import { createPost } from '@/api/posts';
import { normalizeR2Url } from '@/lib/r2-url-helper';

const MAX_LENGTH = 4000;
const MIN_LENGTH = 10;

interface PostEditorProps {
  onPostCreated?: () => void;
}

export function PostEditor({ onPostCreated }: PostEditorProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [content, setContent] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [showTagInput, setShowTagInput] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const charCount = content.length;
  const isValid = charCount >= MIN_LENGTH && charCount <= MAX_LENGTH;

  const handleContentChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const val = e.target.value;
      if (val.length <= MAX_LENGTH) {
        setContent(val);
      }
      // Auto-resize
      const textarea = e.target;
      textarea.style.height = 'auto';
      textarea.style.height = Math.min(textarea.scrollHeight, 300) + 'px';
    },
    []
  );

  const addTag = useCallback(() => {
    const tag = tagInput.trim().toLowerCase().replace(/[^a-z0-9а-яё_-]/gi, '');
    if (tag && !tags.includes(tag) && tags.length < 5) {
      setTags((prev) => [...prev, tag]);
      setTagInput('');
    }
  }, [tagInput, tags]);

  const removeTag = (tag: string) => {
    setTags((prev) => prev.filter((t) => t !== tag));
  };

  const handleSubmit = async () => {
    if (!isValid || isSubmitting || !user) return;
    setIsSubmitting(true);
    try {
      await createPost({
        content,
        tags: tags.length > 0 ? tags : undefined,
      });
      setContent('');
      setTags([]);
      setShowTagInput(false);
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
      onPostCreated?.();
    } catch {
      // Error handling is done in the API layer
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!user) {
    return (
      <Card className="border-dashed">
        <CardContent className="flex flex-col items-center gap-2 py-6">
          <p className="text-sm text-muted-foreground">{t('community.loginToPost')}</p>
          <Button variant="outline" size="sm" onClick={() => navigate('/auth')}>
            {t('common.signIn')}
          </Button>
        </CardContent>
      </Card>
    );
  }

  const userObj = user as unknown as Record<string, unknown>;
  const authorInitial = ((userObj.nickname as string) || '?')[0]?.toUpperCase();

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex gap-3">
          <Avatar className="h-9 w-9 shrink-0">
            <AvatarImage
              src={normalizeR2Url((userObj.avatar_url as string) || '') ?? undefined}
              alt="You"
            />
            <AvatarFallback className="text-xs">{authorInitial}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <textarea
              ref={textareaRef}
              className={cn(
                'w-full resize-none border-0 bg-transparent text-sm leading-relaxed',
                'placeholder:text-muted-foreground/60 focus:outline-none',
                'min-h-[60px]'
              )}
              placeholder={t('community.postPlaceholder')}
              value={content}
              onChange={handleContentChange}
              rows={2}
            />

            {/* Tags */}
            {(tags.length > 0 || showTagInput) && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="gap-1 text-xs">
                    #{tag}
                    <button onClick={() => removeTag(tag)}>
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
                {showTagInput && tags.length < 5 && (
                  <Input
                    className="h-6 w-24 border-0 bg-transparent p-0 text-xs focus-visible:ring-0"
                    placeholder={t('community.addTag')}
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ',') {
                        e.preventDefault();
                        addTag();
                      }
                    }}
                    onBlur={addTag}
                    autoFocus
                  />
                )}
              </div>
            )}

            {/* Actions */}
            <div className="mt-3 flex items-center justify-between">
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => setShowTagInput(!showTagInput)}
                  title={t('community.addTags')}
                >
                  <Hash className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    'text-xs tabular-nums',
                    charCount > MAX_LENGTH * 0.9 ? 'text-destructive' : 'text-muted-foreground'
                  )}
                >
                  {charCount}/{MAX_LENGTH}
                </span>
                <Button
                  size="sm"
                  className="h-8 gap-1.5 px-3"
                  disabled={!isValid || isSubmitting}
                  onClick={handleSubmit}
                >
                  {isSubmitting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  {t('community.publish')}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
