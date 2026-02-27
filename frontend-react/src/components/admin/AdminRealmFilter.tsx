/**
 * Realm filter for admin sections (content, moderation, users).
 * Value: null = all realms; otherwise realm UUID.
 * Uses a non-empty sentinel for "all" because Radix Select forbids empty string as SelectItem value.
 */
import { useRealmsQuery } from '@/hooks/useRealm'
import { REALMS } from '@/lib/realms'
import { useTranslation } from '@/hooks/useTranslation'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'

/** Sentinel for "All realms"; must be non-empty (Radix Select requirement). */
const ALL_REALMS_VALUE = '__all_realms__'

export interface AdminRealmFilterProps {
  value: string | null
  onChange: (realmId: string | null) => void
  id?: string
  className?: string
}

export function AdminRealmFilter({ value, onChange, id = 'admin-realm-filter', className }: AdminRealmFilterProps) {
  const { t } = useTranslation()
  const { data: realmsList } = useRealmsQuery()

  const selectValue = value ?? ALL_REALMS_VALUE

  return (
    <div className={className}>
      <Label htmlFor={id} className="text-sm font-medium text-muted-foreground mb-1.5 block">
        {t('admin.realmFilter.label')}
      </Label>
      <Select
        value={selectValue}
        onValueChange={(v) => onChange(v === ALL_REALMS_VALUE ? null : v)}
      >
        <SelectTrigger id={id} className="w-[180px]">
          <SelectValue placeholder={t('admin.realmFilter.allRealms')} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_REALMS_VALUE}>{t('admin.realmFilter.allRealms')}</SelectItem>
          {realmsList?.map((realm) => {
            const name = REALMS.find((r) => r.slug === realm.slug)?.name ?? realm.slug
            return (
              <SelectItem key={realm.id} value={realm.id}>
                {name}
              </SelectItem>
            )
          })}
        </SelectContent>
      </Select>
    </div>
  )
}
