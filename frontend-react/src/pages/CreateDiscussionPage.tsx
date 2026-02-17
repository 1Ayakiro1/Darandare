import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  MessageSquare,
  HelpCircle,
  BarChart3,
  Plus,
  X,
  Loader2,
} from 'lucide-react';
import { SiteHeader } from '@/components/SiteHeader';
import { useAppShell } from '@/components/app-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/hooks/useTranslation';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useAuthStore } from '@/stores/authStore';
import { createDiscussion } from '@/api/discussions';
import type { DiscussionType } from '@/types/discussion';

const typeOptions: { value: DiscussionType; icon: typeof MessageSquare; labelKey: string }[] = [
  { value: 'question', icon: HelpCircle, labelKey: 'discussion.typeQuestion' },
  { value: 'discussion', icon: MessageSquare, labelKey: 'discussion.typeDiscussion' },
  { value: 'poll', icon: BarChart3, labelKey: 'discussion.typePoll' },
];

export default function CreateDiscussionPage() {
  const { t } = useTranslation();
  const { insideAppShell } = useAppShell();
  useDocumentTitle(t('community.newDiscussion'));
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const user = useAuthStore((s) => s.user);

  const initialType = (searchParams.get('type') as DiscussionType) || 'question';

  const [type, setType] = useState<DiscussionType>(initialType);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');

  // Poll fields
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);
  const [pollMultipleChoice, setPollMultipleChoice] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const isValid =
    title.trim().length >= 5 &&
    content.trim().length >= 10 &&
    (type !== 'poll' || pollOptions.filter((o) => o.trim()).length >= 2);

  const addTag = () => {
    const tag = tagInput.trim().toLowerCase().replace(/[^a-z0-9а-яё_-]/gi, '');
    if (tag && !tags.includes(tag) && tags.length < 5) {
      setTags((prev) => [...prev, tag]);
      setTagInput('');
    }
  };

  const addPollOption = () => {
    if (pollOptions.length < 10) {
      setPollOptions((prev) => [...prev, '']);
    }
  };

  const removePollOption = (index: number) => {
    if (pollOptions.length > 2) {
      setPollOptions((prev) => prev.filter((_, i) => i !== index));
    }
  };

  const handleSubmit = async () => {
    if (!isValid || isSubmitting || !user) return;
    setIsSubmitting(true);
    try {
      const discussion = await createDiscussion({
        title: title.trim(),
        content: content.trim(),
        tags: tags.length > 0 ? tags : undefined,
        type,
        poll_options: type === 'poll' ? pollOptions.filter((o) => o.trim()) : undefined,
        poll_multiple_choice: type === 'poll' ? pollMultipleChoice : undefined,
      });
      navigate(`/community/discussions/${discussion.id}`);
    } catch {
      // Error handling in API layer
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!user) {
    navigate('/auth');
    return null;
  }

  return (
    <>
      {!insideAppShell && <SiteHeader />}
      <div className="mx-auto w-full max-w-2xl px-4 py-6">
        {/* Back */}
        <Button
          variant="ghost"
          size="sm"
          className="mb-4 gap-1.5"
          onClick={() => navigate('/community/discussions')}
        >
          <ArrowLeft className="h-4 w-4" />
          {t('community.backToCommunity')}
        </Button>

        <h1 className="mb-6 text-2xl font-bold">{t('community.newDiscussion')}</h1>

        <div className="space-y-6">
          {/* Type selector */}
          <div>
            <Label className="mb-2 block text-sm font-medium">{t('discussion.type')}</Label>
            <div className="flex gap-2">
              {typeOptions.map((opt) => {
                const Icon = opt.icon;
                return (
                  <Button
                    key={opt.value}
                    variant={type === opt.value ? 'default' : 'outline'}
                    size="sm"
                    className="gap-1.5"
                    onClick={() => setType(opt.value)}
                  >
                    <Icon className="h-4 w-4" />
                    {t(opt.labelKey)}
                  </Button>
                );
              })}
            </div>
          </div>

          {/* Title */}
          <div>
            <Label htmlFor="title" className="mb-2 block text-sm font-medium">
              {t('discussion.titleLabel')}
            </Label>
            <Input
              id="title"
              placeholder={
                type === 'question'
                  ? t('discussion.titlePlaceholderQuestion')
                  : t('discussion.titlePlaceholder')
              }
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={300}
            />
            <p className="mt-1 text-xs text-muted-foreground">
              {title.length}/300
            </p>
          </div>

          {/* Content */}
          <div>
            <Label htmlFor="content" className="mb-2 block text-sm font-medium">
              {t('discussion.contentLabel')}
            </Label>
            <textarea
              id="content"
              className={cn(
                'w-full rounded-md border border-input bg-background px-3 py-2 text-sm',
                'placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring',
                'min-h-[120px] resize-y'
              )}
              placeholder={t('discussion.contentPlaceholder')}
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
          </div>

          {/* Poll options */}
          {type === 'poll' && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">{t('poll.options')}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {pollOptions.map((option, idx) => (
                  <div key={idx} className="flex gap-2">
                    <Input
                      placeholder={`${t('poll.option')} ${idx + 1}`}
                      value={option}
                      onChange={(e) =>
                        setPollOptions((prev) =>
                          prev.map((o, i) => (i === idx ? e.target.value : o))
                        )
                      }
                      maxLength={200}
                    />
                    {pollOptions.length > 2 && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="shrink-0"
                        onClick={() => removePollOption(idx)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                ))}
                {pollOptions.length < 10 && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full gap-1.5"
                    onClick={addPollOption}
                  >
                    <Plus className="h-4 w-4" />
                    {t('poll.addOption')}
                  </Button>
                )}
                <div className="flex items-center gap-2 pt-2">
                  <Switch
                    checked={pollMultipleChoice}
                    onCheckedChange={setPollMultipleChoice}
                    id="multiple-choice"
                  />
                  <Label htmlFor="multiple-choice" className="text-sm">
                    {t('poll.multipleChoice')}
                  </Label>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Tags */}
          <div>
            <Label className="mb-2 block text-sm font-medium">{t('discussion.tags')}</Label>
            <div className="flex flex-wrap items-center gap-1.5">
              {tags.map((tag) => (
                <Badge key={tag} variant="secondary" className="gap-1 text-xs">
                  #{tag}
                  <button onClick={() => setTags((prev) => prev.filter((t) => t !== tag))}>
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
              {tags.length < 5 && (
                <Input
                  className="h-7 w-32 border-0 bg-transparent p-0 text-xs focus-visible:ring-0"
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
                />
              )}
            </div>
          </div>

          {/* Submit */}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => navigate('/community/discussions')}>
              {t('common.cancel')}
            </Button>
            <Button
              className="gap-1.5"
              disabled={!isValid || isSubmitting}
              onClick={handleSubmit}
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {t('community.publish')}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
