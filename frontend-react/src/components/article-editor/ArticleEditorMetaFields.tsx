import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { PillsGroup } from '@/components/ui/pills-group'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { useTranslation } from '@/hooks/useTranslation'
import { getHubDisplayName, getHubGroupDisplayName } from '@/lib/hub-i18n'
import { getHubGroupsWithHubs, hubsQueryOptions } from '@/api/hubs'
import { queryKeys } from '@/lib/queryConstants'
import { TAG_MAX_LENGTH, MAX_TAGS, MAX_ARTICLE_HUBS } from '@/pages/create-edit/constants'
import { cn } from '@/lib/utils'
import type { PublicationType } from '@/types/article'
import { useRealmSlugOrDefault, useRealmId } from '@/hooks/useRealm'

export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced'

export interface ArticleEditorMetaFieldsProps {
  tags: string[]
  tagInput: string
  onTagInputChange: (value: string) => void
  onAddTag: () => void
  onRemoveTag: (tag: string) => void
  difficulty: DifficultyLevel
  onDifficultyChange: (level: DifficultyLevel) => void
  /** Publication type: article, tutorial, discuss, news */
  publicationType?: PublicationType
  onPublicationTypeChange?: (value: PublicationType) => void
  /** Selected hub IDs for the article (optional — shows hub selector when provided) */
  selectedHubIds?: string[]
  onHubIdsChange?: (ids: string[]) => void
  /** Show section labels (tags, difficulty, hubs). Default true. */
  showLabels?: boolean
}

/**
 * Compact metadata fields for Create/Edit article: tags (Badge-style) and difficulty (compact pills).
 * No section titles; short labels only.
 */
export function ArticleEditorMetaFields({
  tags,
  tagInput,
  onTagInputChange,
  onAddTag,
  onRemoveTag,
  difficulty,
  onDifficultyChange,
  publicationType = 'article',
  onPublicationTypeChange,
  selectedHubIds = [],
  onHubIdsChange,
  showLabels = true,
}: ArticleEditorMetaFieldsProps) {
  const { t } = useTranslation()
  const [isTagInputFocused, setIsTagInputFocused] = useState(false)
  const publicationTypes: PublicationType[] = ['article', 'tutorial', 'discuss', 'news']

  const realmSlug = useRealmSlugOrDefault()
  const realmId = useRealmId()

  const { data: hubGroups = [], isLoading: hubsLoading } = useQuery({
    queryKey: queryKeys.hubGroupsWithHubs(realmSlug),
    queryFn: () => getHubGroupsWithHubs(realmId),
    ...hubsQueryOptions,
  })

  const accordionDefaultValue = useMemo(() => {
    if (hubGroups.length === 0) return undefined
    const groupWithSelection = hubGroups.find((g) => g.hubs.some((h) => selectedHubIds.includes(h.id)))
    const firstGroup = hubGroups[0]
    return groupWithSelection?.id ?? firstGroup?.id ?? undefined
  }, [hubGroups, selectedHubIds])

  const toggleHub = (hubId: string) => {
    if (!onHubIdsChange) return
    if (selectedHubIds.includes(hubId)) {
      onHubIdsChange(selectedHubIds.filter((id) => id !== hubId))
    } else {
      if (selectedHubIds.length >= MAX_ARTICLE_HUBS) return
      onHubIdsChange([...selectedHubIds, hubId])
    }
  }
  const hubsAtLimit = selectedHubIds.length >= MAX_ARTICLE_HUBS

  return (
    <div className="space-y-4 sm:space-y-6 animate-in fade-in-0 slide-in-from-right-4 duration-300">
      {/* Publication type — optional; show when onPublicationTypeChange is provided */}
      {onPublicationTypeChange && (
        <div className="space-y-2">
          {showLabels && (
            <Label className="text-sm font-semibold">{t('createArticle.publicationTypeLabel')}</Label>
          )}
          <PillsGroup
            layoutId="article-publication-type-pill"
            value={publicationType}
            onChange={onPublicationTypeChange}
            unselectedVariant="card"
            compact
            inline
            options={publicationTypes.map((type) => ({
              value: type,
              label: t(`createArticle.publicationTypeOptions.${type}`),
            }))}
          />
        </div>
      )}

      {/* Hubs — optional; show when onHubIdsChange is provided */}
      {onHubIdsChange && (
        <div className="space-y-2">
          {showLabels && (
            <Label className="text-sm font-semibold">{t('createArticle.hubsLabel')}</Label>
          )}
          {hubsLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-4 w-32 rounded-[var(--radius-sm)]" />
              <Skeleton className="h-16 w-full rounded-[var(--radius-md)]" />
            </div>
          ) : (
            <Accordion
              type="single"
              collapsible
              defaultValue={accordionDefaultValue}
              className="space-y-3"
            >
              {hubGroups.map((group) => {
                const selectedInGroup = group.hubs.filter((h) => selectedHubIds.includes(h.id)).length
                return (
                  <AccordionItem
                    key={group.id}
                    value={group.id}
                    className="rounded-[var(--radius-md)] border border-border/60 px-4"
                  >
                    <AccordionTrigger className="py-3.5 text-sm font-semibold uppercase tracking-wider text-muted-foreground hover:no-underline hover:text-foreground data-[state=open]:text-foreground">
                      <span className="flex-1 truncate">
                        {getHubGroupDisplayName(group, t)}
                      </span>
                      {selectedInGroup > 0 && (
                        <Badge variant="secondary" className="shrink-0 text-xs tabular-nums">
                          {selectedInGroup}
                        </Badge>
                      )}
                    </AccordionTrigger>
                    <AccordionContent className="pb-3">
                      <div className="flex flex-wrap gap-1.5">
                        {group.hubs.map((hub) => {
                          const isSelected = selectedHubIds.includes(hub.id)
                          const disabled = !isSelected && hubsAtLimit
                          return (
                            <Badge
                              key={hub.id}
                              variant={isSelected ? 'default' : 'outline'}
                              className={cn(
                                'rounded-[var(--radius-sm)] text-xs px-2.5 py-0.5 font-medium transition-colors',
                                'focus:outline-none focus:ring-2 focus:ring-[hsl(var(--ring-secondary,var(--ring)))] focus:ring-offset-2',
                                'min-h-[32px] inline-flex items-center justify-center',
                                disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
                              )}
                              onClick={() => toggleHub(hub.id)}
                              aria-disabled={disabled}
                            >
                              {getHubDisplayName(hub, t)}
                            </Badge>
                          )
                        })}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                )
              })}
            </Accordion>
          )}
        </div>
      )}

      {/* Tags — compact, Badge-style like homepage; счётчик только при фокусе */}
      <div className="space-y-2">
        {showLabels && <Label className="text-sm font-semibold">{t('createArticle.tagsLabel')}</Label>}
        <div className="relative">
          <Input
            placeholder={t('createArticle.tagsPlaceholderShort')}
            value={tagInput}
            onChange={(e) => onTagInputChange(e.target.value.slice(0, TAG_MAX_LENGTH))}
            onFocus={() => setIsTagInputFocused(true)}
            onBlur={() => setIsTagInputFocused(false)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                onAddTag()
              }
            }}
            maxLength={TAG_MAX_LENGTH}
            className={cn(
              "flex w-full rounded-lg border border-input bg-background px-4 py-3 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring-secondary,var(--ring)))] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-all",
              isTagInputFocused ? "pr-14" : ""
            )}
          />
          {isTagInputFocused && (
            <span className="absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted-foreground tabular-nums pointer-events-none">
              {tagInput.length}/{TAG_MAX_LENGTH}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {tags.map((tag) => (
            <Badge
              key={tag}
              variant="secondary"
              className={cn(
                "cursor-pointer border border-transparent bg-primary/5 text-primary hover:bg-primary/10",
                "rounded-[var(--radius-sm)] text-xs px-2.5 py-0.5 font-semibold transition-colors",
                "focus:outline-none focus:ring-2 focus:ring-[hsl(var(--ring-secondary,var(--ring)))] focus:ring-offset-2"
              )}
              onClick={() => onRemoveTag(tag)}
            >
              #{tag}
            </Badge>
          ))}
        </div>
        <p className="text-[10px] sm:text-xs text-muted-foreground tabular-nums">
          {tags.length}/{MAX_TAGS}
        </p>
      </div>

      {/* Difficulty — compact pills */}
      <div className="space-y-2">
        {showLabels && <Label className="text-sm font-semibold">{t('createArticle.difficultyLabel')}</Label>}
        <PillsGroup
          layoutId="article-difficulty-pill"
          value={difficulty}
          onChange={onDifficultyChange}
          unselectedVariant="card"
          compact
          inline
          options={(['beginner', 'intermediate', 'advanced'] as const).map((level) => ({
            value: level,
            label: t(`createArticle.difficultyOptions.${level}`),
          }))}
        />
      </div>
    </div>
  )
}
