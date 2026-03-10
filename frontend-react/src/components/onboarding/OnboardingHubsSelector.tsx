import { useTranslation } from '@/hooks/useTranslation'
import type { HubGroup } from '@/types/hub'
import { Badge } from '@/components/ui/badge'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { cn } from '@/lib/utils'
import { getHubDisplayName, getHubGroupDisplayName } from '@/lib/hub-i18n'

interface OnboardingHubsSelectorProps {
  groups: HubGroup[]
  selectedHubIds: Set<string>
  onToggle: (hubId: string) => void
  disabled?: boolean
}

export function OnboardingHubsSelector({
  groups,
  selectedHubIds,
  onToggle,
  disabled = false,
}: OnboardingHubsSelectorProps) {
  const { t } = useTranslation()

  if (!groups.length) return null

  const firstGroupId = groups[0]?.id

  return (
    <div className="w-full space-y-6 sm:space-y-8">
      <Accordion
        type="single"
        collapsible
        defaultValue={firstGroupId}
        className="space-y-3"
      >
        {groups.map((group) => {
          const selectedInGroup = group.hubs.filter((h) => selectedHubIds.has(h.id)).length
          const sectionId = `onboarding-hub-group-${group.id}`

          return (
            <AccordionItem
              key={group.id}
              value={group.id}
              className="rounded-[var(--radius-md)] border border-border/60 bg-surface-subtle/60 px-4"
            >
              <AccordionTrigger
                className="py-3.5 text-sm font-semibold uppercase tracking-wider text-muted-foreground hover:no-underline hover:text-foreground data-[state=open]:text-foreground"
                aria-controls={sectionId}
              >
                <span className="flex-1 truncate">
                  {getHubGroupDisplayName(group, t)}
                </span>
                {selectedInGroup > 0 && (
                  <Badge variant="secondary" className="shrink-0 text-xs tabular-nums">
                    {selectedInGroup}
                  </Badge>
                )}
              </AccordionTrigger>
              <AccordionContent id={sectionId} className="pb-3">
                {group.hubs.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-2">{t('feedSettings.noHubs')}</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {group.hubs.map((hub) => {
                      const isSelected = selectedHubIds.has(hub.id)
                      const name = getHubDisplayName(hub, t)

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
                          onClick={() => !disabled && onToggle(hub.id)}
                          aria-disabled={disabled}
                        >
                          {name}
                        </Badge>
                      )
                    })}
                  </div>
                )}
              </AccordionContent>
            </AccordionItem>
          )
        })}
      </Accordion>
    </div>
  )
}

