import { useState, useRef, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { CaretDown, CaretRight } from '@phosphor-icons/react'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { PillsGroup } from '@/components/ui/pills-group'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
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

  const [openGroupIds, setOpenGroupIds] = useState<Set<string>>(new Set())
  const hubGroupsOpenInitializedRef = useRef(false)
  useEffect(() => {
    if (hubGroups.length === 0 || hubGroupsOpenInitializedRef.current) return
    hubGroupsOpenInitializedRef.current = true
    setOpenGroupIds((prev) => {
      const next = new Set(prev)
      hubGroups.forEach((g, i) => {
        const hasSelected = g.hubs.some((h) => selectedHubIds.includes(h.id))
        if (i === 0 || hasSelected) next.add(g.id)
      })
      return next
    })
  }, [hubGroups, selectedHubIds])

  const setGroupOpen = (groupId: string, open: boolean) => {
    setOpenGroupIds((prev) => {
      const next = new Set(prev)
      if (open) next.add(groupId)
      else next.delete(groupId)
      return next
    })
  }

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
            <div>
              <Label className="text-sm font-semibold">{t('createArticle.publicationTypeLabel')}</Label>
              <p className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                {t('createArticle.publicationTypeDescription')}
              </p>
            </div>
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
            <div>
              <Label className="text-sm font-semibold">{t('createArticle.hubsLabel')}</Label>
              <p className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                {t('createArticle.hubsMaxHint')}
              </p>
            </div>
          )}
          {hubsLoading ? (
            <Skeleton className="h-20 w-full rounded-lg" />
          ) : (
            <div className="space-y-1">
              {hubGroups.map((group) => {
                const isOpen = openGroupIds.has(group.id)
                const selectedInGroup = group.hubs.filter((h) => selectedHubIds.includes(h.id)).length
                return (
                  <Collapsible
                    key={group.id}
                    open={isOpen}
                    onOpenChange={(open) => setGroupOpen(group.id, open)}
                  >
                    <CollapsibleTrigger
                      className={cn(
                        'flex w-full items-center gap-2 rounded-lg border border-transparent px-3 py-2.5 text-left text-sm font-medium transition-colors',
                        'hover:bg-muted/60 hover:border-border/50',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
                      )}
                      aria-expanded={isOpen}
                    >
                      {isOpen ? (
                        <CaretDown size={16} className="shrink-0 text-muted-foreground" aria-hidden />
                      ) : (
                        <CaretRight size={16} className="shrink-0 text-muted-foreground" aria-hidden />
                      )}
                      <span className="flex-1 truncate uppercase tracking-wider text-muted-foreground">
                        {getHubGroupDisplayName(group, t)}
                      </span>
                      {selectedInGroup > 0 && (
                        <Badge variant="secondary" className="shrink-0 text-xs tabular-nums">
                          {selectedInGroup}
                        </Badge>
                      )}
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {group.hubs.length}
                      </span>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <div className="flex flex-wrap gap-1.5 border-border/40 pl-6 pr-2 pb-2 pt-1">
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
                                'min-h-[44px] min-w-[44px] inline-flex items-center justify-center',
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
                    </CollapsibleContent>
                  </Collapsible>
                )
              })}
            </div>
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
