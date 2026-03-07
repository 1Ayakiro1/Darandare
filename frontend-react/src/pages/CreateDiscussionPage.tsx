import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useCommunityBasePath, useRealmId } from '@/hooks/useRealm';
import {
  ChatCircle,
  ChartBar,
  Plus,
  X,
  CircleNotch,
} from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { MetaSection } from '@/components/forms/MetaSection';
import {
  DISCUSSION_TITLE_MAX_LENGTH,
  DISCUSSION_CONTENT_MAX_LENGTH,
  DISCUSSION_MAX_TAGS,
  DISCUSSION_TAG_MAX_LENGTH,
} from '@/lib/discussion-constants';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/hooks/useTranslation';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useAuthStore } from '@/stores/authStore';
import { createDiscussion } from '@/api/discussions';
import type { Discussion, DiscussionType } from '@/types/discussion';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getDiscussionCategories } from '@/api/discussionCategories';
import {
  getDiscussionCategoryDisplayName,
  getDiscussionCategoryGroupDisplayName,
} from '@/lib/discussion-i18n';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const typeOptions: { value: DiscussionType; icon: typeof ChatCircle; labelKey: string }[] = [
  { value: 'discussion', icon: ChatCircle, labelKey: 'discussion.typeDiscussion' },
  { value: 'poll', icon: ChartBar, labelKey: 'discussion.typePoll' },
];

export default function CreateDiscussionPage() {
  const { t } = useTranslation();
  useDocumentTitle(t('community.newDiscussion'));
  const navigate = useNavigate();
  const communityBase = useCommunityBasePath();
  const realmId = useRealmId();
  const [searchParams] = useSearchParams();
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();

  const initialTypeParam = searchParams.get('type');
  const initialType: DiscussionType =
    initialTypeParam === 'poll' ? 'poll' : 'discussion';
  const initialChannelSlug = searchParams.get('channel');

  const [type, setType] = useState<DiscussionType>(initialType);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');

  // Poll fields
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);
  const [pollMultipleChoice, setPollMultipleChoice] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const { data: categoryGroups = [], isLoading: categoriesLoading } = useQuery({
    queryKey: ['discussion-categories', realmId ?? ''],
    queryFn: () => getDiscussionCategories(realmId ?? null),
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    enabled: !!realmId,
  });

  const flatCategories = useMemo(
    () =>
      categoryGroups.flatMap((group) =>
        group.categories.map((cat) => ({
          ...cat,
          group_name: group.group_name,
        }))
      ),
    [categoryGroups]
  );

  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);

  useEffect(() => {
    if (!realmId || !flatCategories.length) return;

    setSelectedCategoryId((prev) => {
      if (prev) return prev;

      if (initialChannelSlug) {
        const bySlug = flatCategories.find((c) => c.slug === initialChannelSlug);
        if (bySlug) return bySlug.id;
      }

      const general = flatCategories.find((c) => c.group_name === 'General');
      if (general) return general.id;

      return flatCategories[0]?.id ?? null;
    });
  }, [realmId, flatCategories, initialChannelSlug]);

  const isValid =
    !!selectedCategoryId &&
    title.trim().length >= 5 &&
    content.trim().length >= 10 &&
    (type !== 'poll' || pollOptions.filter((o) => o.trim()).length >= 2);

  const addTag = () => {
    const tag = tagInput
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9а-яё_-]/gi, '')
      .slice(0, DISCUSSION_TAG_MAX_LENGTH);
    if (tag && !tags.includes(tag) && tags.length < DISCUSSION_MAX_TAGS) {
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
    if (!isValid || isSubmitting || !user || !realmId || !selectedCategoryId) return;
    setIsSubmitting(true);
    try {
      const discussion = await createDiscussion({
        title: title.trim(),
        content: content.trim(),
        tags: tags.length > 0 ? tags : undefined,
        type,
        realmId,
        category_id: selectedCategoryId,
        poll_options: type === 'poll' ? pollOptions.filter((o) => o.trim()) : undefined,
        poll_multiple_choice: type === 'poll' ? pollMultipleChoice : undefined,
      });

      // Optimistically update cached discussions lists so the new topic appears immediately
      const newDiscussion = discussion as Discussion;
      const realmKey = realmId ?? '';

      const discussionQueries =
        queryClient.getQueriesData<{ discussions: Discussion[]; total: number }>({
          queryKey: ['discussions'],
          exact: false,
        });

      discussionQueries.forEach(([key]) => {
        const queryKey = key as (string | number | null | undefined)[];
        if (!Array.isArray(queryKey) || queryKey.length < 12) return;

        const [
          _root,
          page,
          _pageSize,
          sort,
          typeFilter,
          statusFilter,
          searchQuery,
          tagFilter,
          _categorySlug,
          categoryId,
          _userId,
          queryRealmId,
        ] = queryKey;

        // Only touch lists for the current realm
        if (queryRealmId !== realmKey) return;

        // Only first page for "newest" sort; other sorts будут пересчитаны сервером при будущем refetch
        if (page !== 1 || sort !== 'newest') return;

        // Не лезем в сильно отфильтрованные списки (по статусу, поиску, тегам)
        if (statusFilter != null || searchQuery || tagFilter) return;

        // Respect type filter: либо "all", либо конкретный тип, совпадающий с новой темой
        if (
          typeFilter &&
          typeFilter !== 'all' &&
          typeFilter !== newDiscussion.type
        ) {
          return;
        }

        // Respect category filter: либо без канала, либо канал совпадает
        if (categoryId && categoryId !== newDiscussion.category_id) return;

        queryClient.setQueryData(key, (oldData?: { discussions: Discussion[]; total: number }) => {
          if (!oldData) return oldData;
          if (oldData.discussions.some((d) => d.id === newDiscussion.id)) return oldData;
          return {
            ...oldData,
            discussions: [newDiscussion, ...oldData.discussions],
            total: oldData.total + 1,
          };
        });
      });

      // Update "unanswered" sidebar optimistically for this realm
      if (!newDiscussion.accepted_reply_id && newDiscussion.status === 'open') {
        queryClient.setQueryData(
          ['sidebar-unanswered', realmKey],
          (oldData?: { discussions: Discussion[]; total: number }) => {
            if (!oldData) return oldData;
            if (oldData.discussions.some((d) => d.id === newDiscussion.id)) {
              return oldData;
            }
            const updated = [newDiscussion, ...oldData.discussions];
            return {
              ...oldData,
              discussions: updated.slice(0, 5),
              total: oldData.total + 1,
            };
          }
        );
      }

      navigate(`${communityBase}/discussions/${discussion.id}`);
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
    <div className="mx-auto w-full max-w-2xl px-4 py-6">
        <h1 className="mb-6 text-2xl font-bold">{t('community.newDiscussion')}</h1>

        <div className="space-y-6">
          {/* Type selector */}
          <div>
            <Label className="mb-2 block text-sm font-semibold">{t('discussion.type')}</Label>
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

          {/* Channel selector */}
          <div>
            <Label className="mb-2 block text-sm font-semibold">
              {t('discussions.channels.title')}
            </Label>
            <Select
              value={selectedCategoryId ?? ''}
              onValueChange={(value) => setSelectedCategoryId(value)}
              disabled={categoriesLoading || !flatCategories.length}
            >
              <SelectTrigger>
                <SelectValue
                  placeholder={
                    categoriesLoading
                      ? t('common.loading')
                      : t('discussions.channels.all')
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {categoryGroups.map((group) => (
                  <SelectGroup key={group.group_name}>
                    <SelectLabel>
                      {getDiscussionCategoryGroupDisplayName(group.group_name, t)}
                    </SelectLabel>
                    {group.categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {getDiscussionCategoryDisplayName(cat.slug, t, cat.name)}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Title */}
          <MetaSection
            label={t('discussion.titleLabel')}
            required
            hasValue={!!title.trim()}
            htmlFor="title"
          >
            <div className="relative">
              <Input
                id="title"
                placeholder={t('discussion.titlePlaceholder')}
                value={title}
                onChange={(e) =>
                  setTitle(e.target.value.slice(0, DISCUSSION_TITLE_MAX_LENGTH))
                }
                maxLength={DISCUSSION_TITLE_MAX_LENGTH}
                className={cn(
                  'rounded-lg border bg-background px-4 py-3 text-base sm:text-lg font-semibold outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring-secondary,var(--ring)))] focus-visible:ring-offset-2 transition-all'
                )}
              />
              <span className="absolute bottom-3 right-3 text-xs text-muted-foreground tabular-nums">
                {title.length}/{DISCUSSION_TITLE_MAX_LENGTH}
              </span>
            </div>
          </MetaSection>

          {/* Content */}
          <MetaSection
            label={t('discussion.contentLabel')}
            required
            hasValue={!!content.trim()}
            htmlFor="content"
          >
            <div className="relative">
              <Textarea
                id="content"
                placeholder={t('discussion.contentPlaceholder')}
                value={content}
                onChange={(e) =>
                  setContent(
                    e.target.value.slice(0, DISCUSSION_CONTENT_MAX_LENGTH)
                  )
                }
                maxLength={DISCUSSION_CONTENT_MAX_LENGTH}
                rows={4}
                className={cn(
                  'min-h-[100px] sm:min-h-[120px] w-full resize-none rounded-lg border bg-background px-4 py-3 text-sm leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring-secondary,var(--ring)))] focus-visible:ring-offset-2 transition-all'
                )}
              />
              <span className="absolute bottom-3 right-3 text-xs text-muted-foreground tabular-nums">
                {content.length}/{DISCUSSION_CONTENT_MAX_LENGTH}
              </span>
            </div>
          </MetaSection>

          {/* Poll options */}
          {type === 'poll' && (
            <Card className="border-0 shadow-none bg-surface-subtle">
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
          <MetaSection label={t('discussion.tags')}>
            <div className="space-y-2">
              <div className="relative">
                <Input
                  placeholder={t('community.addTag')}
                  value={tagInput}
                  onChange={(e) =>
                    setTagInput(e.target.value.slice(0, DISCUSSION_TAG_MAX_LENGTH))
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault();
                      addTag();
                    }
                  }}
                  onBlur={addTag}
                  maxLength={DISCUSSION_TAG_MAX_LENGTH}
                  disabled={tags.length >= DISCUSSION_MAX_TAGS}
                  className={cn(
                    'rounded-lg border border-input bg-background px-4 py-3 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring-secondary,var(--ring)))] focus-visible:ring-offset-2 transition-all'
                  )}
                />
                <span className="absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted-foreground tabular-nums pointer-events-none">
                  {tagInput.length}/{DISCUSSION_TAG_MAX_LENGTH}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {tags.map((tag) => (
                  <Badge
                    key={tag}
                    variant="secondary"
                    className={cn(
                      'cursor-pointer rounded-[var(--radius-sm)] text-xs px-2.5 py-0.5 font-semibold transition-colors',
                      'border border-transparent bg-primary/5 text-primary hover:bg-primary/10',
                      'focus:outline-none focus:ring-2 focus:ring-[hsl(var(--ring-secondary,var(--ring)))] focus:ring-offset-2'
                    )}
                    onClick={() => setTags((prev) => prev.filter((x) => x !== tag))}
                  >
                    #{tag}
                  </Badge>
                ))}
              </div>
              <p className="text-[10px] sm:text-xs text-muted-foreground tabular-nums">
                {tags.length}/{DISCUSSION_MAX_TAGS}
              </p>
            </div>
          </MetaSection>

          {/* Submit */}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => navigate(`${communityBase}/discussions`)}>
              {t('common.cancel')}
            </Button>
            <Button
              className="gap-1.5"
              disabled={!isValid || isSubmitting}
              onClick={handleSubmit}
            >
              {isSubmitting && <CircleNotch size={16} className="animate-spin" />}
              {t('community.publish')}
            </Button>
          </div>
        </div>
      </div>
  );
}
