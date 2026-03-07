/**
 * Realm filter for admin sections (content, moderation, users).
 * Value: null = all realms; otherwise realm UUID.
 * Uses a non-empty sentinel for "all" because Radix Select forbids empty string as SelectItem value.
 */
import React from 'react'
import { SquaresFour, Laptop, Flask, Leaf } from '@phosphor-icons/react'
import { useRealmsQuery } from '@/hooks/useRealm'
import { REALMS, type RealmSlug } from '@/lib/realms'
import { useTranslation } from '@/hooks/useTranslation'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

/** Sentinel for "All realms"; must be non-empty (Radix Select requirement). */
const ALL_REALMS_VALUE = '__all_realms__'

const REALM_ICONS: Record<RealmSlug, React.ComponentType<{ size?: number; className?: string }>> = {
  it: Laptop,
  science: Flask,
  life: Leaf,
}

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
      <Select
        value={selectValue}
        onValueChange={(v) => onChange(v === ALL_REALMS_VALUE ? null : v)}
      >
        <SelectTrigger id={id} className="w-[180px]" aria-label={t('admin.realmFilter.label')}>
          <SelectValue placeholder={t('admin.realmFilter.allRealms')} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_REALMS_VALUE}>
            <span className="flex items-center gap-2">
              <SquaresFour size={16} className="shrink-0 text-muted-foreground" />
              {t('admin.realmFilter.allRealms')}
            </span>
          </SelectItem>
          {realmsList?.map((realm) => {
            const name = REALMS.find((r) => r.slug === realm.slug)?.name ?? realm.slug
            const slug = realm.slug as RealmSlug
            const Icon = REALM_ICONS[slug]
            return (
              <SelectItem key={realm.id} value={realm.id}>
                <span className="flex items-center gap-2">
                  {Icon ? <Icon size={16} className="shrink-0 text-muted-foreground" /> : null}
                  {name}
                </span>
              </SelectItem>
            )
          })}
        </SelectContent>
      </Select>
    </div>
  )
}
