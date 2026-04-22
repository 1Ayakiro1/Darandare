import { useCallback, useEffect, useState } from 'react'
import { MagnifyingGlass, XCircle, CircleNotch, CalendarPlus, Prohibit, Trash, Plus } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { adminPanelApi } from '@/api/adminPanel'
import type { AdminUser } from '@/types/admin'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

import { toast } from 'sonner'
import { useTranslation } from '@/hooks/useTranslation'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useAppShell } from '@/components/app-shell'
import { AdminHeaderTotal } from '@/components/admin/AdminHeaderTotal'
import { AdminCreateFAB } from '@/components/app-shell/AdminCreateFAB'
import {
  listSubscriptions,
  adminExtendSubscription,
  adminCancelSubscription,
  adminExpireSubscription,
} from '@/api/admin'
import type { AdminSubscription } from '@/api/admin'

type ModalAction = {
  type: 'extend' | 'cancel' | 'expire'
  subscription: AdminSubscription
} | null

export default function AdminSubscriptionsPage() {
  const { t } = useTranslation()
  const { setRightActions } = useAppShell()
  useDocumentTitle(t('admin.subscriptions.pageTitle'))

  const [subscriptions, setSubscriptions] = useState<AdminSubscription[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [modal, setModal] = useState<ModalAction>(null)
  const [extendDays, setExtendDays] = useState('30')

  // Create subscription state
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [createUserSearch, setCreateUserSearch] = useState('')
  const [createUsers, setCreateUsers] = useState<AdminUser[]>([])
  const [createUsersLoading, setCreateUsersLoading] = useState(false)
  const [selectedUserId, setSelectedUserId] = useState('')
  const [createPlan, setCreatePlan] = useState('monthly')
  const [createDuration, setCreateDuration] = useState('30')
  const [createLoading, setCreateLoading] = useState(false)
  const [selectedSubs, setSelectedSubs] = useState<Set<string>>(new Set())

  const toggleSelect = (id: string) => {
    setSelectedSubs((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleSelectAll = () => {
    if (selectedSubs.size === subscriptions.length) {
      setSelectedSubs(new Set())
    } else {
      setSelectedSubs(new Set(subscriptions.map((s) => s.id)))
    }
  }

  const isAllSelected = subscriptions.length > 0 && selectedSubs.size === subscriptions.length

  const limit = 20

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const data = await listSubscriptions(page, search, limit)
      setSubscriptions(data.subscriptions)
      setTotal(data.total)
      setSelectedSubs(new Set())
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('admin.subscriptions.error'))
    } finally {
      setLoading(false)
    }
  }, [page, search, limit, t])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  useEffect(() => {
    setRightActions(
      <AdminHeaderTotal
        total={total}
        labelKey="admin.subscriptions.totalLabel"
        useCountInterpolation
      />
    )
    return () => setRightActions(null)
  }, [total, setRightActions])

  const handleSearchChange = (value: string) => {
    setSearch(value)
    setPage(1)
  }

  const handleAction = async () => {
    if (!modal) return
    setActionLoading(true)

    try {
      switch (modal.type) {
        case 'extend': {
          const days = parseInt(extendDays, 10)
          if (!days || days < 1 || days > 365) {
            toast.error(t('admin.subscriptions.invalidDays'))
            setActionLoading(false)
            return
          }
          await adminExtendSubscription(modal.subscription.id, days)
          toast.success(t('admin.subscriptions.extendSuccess', { days: String(days) }))
          break
        }
        case 'cancel':
          await adminCancelSubscription(modal.subscription.id)
          toast.success(t('admin.subscriptions.cancelSuccess'))
          break
        case 'expire':
          await adminExpireSubscription(modal.subscription.id)
          toast.success(t('admin.subscriptions.expireSuccess'))
          break
      }

      setModal(null)
      setSelectedSubs(new Set())
      await fetchData()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('admin.subscriptions.actionError'))
    } finally {
      setActionLoading(false)
    }
  }

  const statusBadge = (status: string, cancelAtPeriodEnd: boolean) => {
    if (status === 'active' && cancelAtPeriodEnd) {
      return (
        <Badge variant="outline">
          {t('admin.subscriptions.statusCancelling')}
        </Badge>
      )
    }
    switch (status) {
      case 'active':
        return (
          <Badge variant="secondary">
            {t('admin.subscriptions.statusActive')}
          </Badge>
        )
      case 'expired':
        return (
          <Badge variant="outline" className="text-muted-foreground">
            {t('admin.subscriptions.statusExpired')}
          </Badge>
        )
      case 'cancelled':
        return (
          <Badge variant="outline" className="text-destructive">
            {t('admin.subscriptions.statusCancelled')}
          </Badge>
        )
      default:
        return (
          <Badge variant="outline">
            {t('admin.subscriptions.statusUnknown')}
          </Badge>
        )
    }
  }

  const searchUsersForCreate = async (query: string) => {
    if (!query.trim()) {
      setCreateUsers([])
      return
    }
    setCreateUsersLoading(true)
    try {
      const data = await adminPanelApi<{ users: AdminUser[] }>('users.list', { search: query, limit: 10 })
      setCreateUsers(data.users || [])
    } catch {
      setCreateUsers([])
    } finally {
      setCreateUsersLoading(false)
    }
  }

  const handleCreateSubscription = async () => {
    if (!selectedUserId) return

    // Frontend pre-check: see if user already has active subscription in loaded data
    const alreadyHasSub = subscriptions.some(
      (s) => s.user_id === selectedUserId && s.status === 'active'
    )
    if (alreadyHasSub) {
      toast.error(t('admin.subscriptions.duplicateSubscription'))
      return
    }

    setCreateLoading(true)
    try {
      await adminPanelApi('subscriptions.create', {
        user_id: selectedUserId,
        plan: createPlan,
        duration_days: parseInt(createDuration, 10) || 30,
      })
      toast.success(t('admin.subscriptions.createSuccess'))
      setCreateDialogOpen(false)
      setSelectedUserId('')
      setCreateUserSearch('')
      setCreateUsers([])
      await fetchData()
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : String(error)
      // Backend also returns duplicate error — show localized version
      const isDuplicate = message.toLowerCase().includes('already has an active subscription')
      toast.error(isDuplicate ? t('admin.subscriptions.duplicateSubscription') : (message || t('common.error')))
    } finally {
      setCreateLoading(false)
    }
  }

  const totalPages = Math.ceil(total / limit)

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-row flex-nowrap items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <MagnifyingGlass className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t('admin.subscriptions.searchPlaceholder')}
            className="pl-9"
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        {search && (
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0"
            onClick={() => {
              setSearch('')
              setPage(1)
            }}
            aria-label={t('common.clear')}
          >
            <XCircle className="h-4 w-4" />
          </Button>
        )}
      </div>

      {selectedSubs.size > 0 && (
        <div className="flex items-center gap-3 rounded-lg border bg-muted/30 px-4 py-2">
          <span className="text-sm font-medium">{t('common.selected', { count: selectedSubs.size })}</span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              toast.info(t('common.notImplemented'))
              setSelectedSubs(new Set())
            }}
          >
            {t('admin.subscriptions.cancelSelected')}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              toast.info(t('common.notImplemented'))
              setSelectedSubs(new Set())
            }}
          >
            {t('admin.subscriptions.expireSelected')}
          </Button>
        </div>
      )}

      <div className="rounded-lg border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10" />
              <TableHead>{t('admin.subscriptions.colUser')}</TableHead>
              <TableHead>{t('admin.subscriptions.colPlan')}</TableHead>
              <TableHead>{t('admin.subscriptions.colPeriod')}</TableHead>
              <TableHead>{t('admin.subscriptions.colStatus')}</TableHead>
              <TableHead>{t('admin.subscriptions.colExpires')}</TableHead>
              <TableHead className="text-right">{t('admin.subscriptions.colActions')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-4" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : subscriptions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                  {search ? t('admin.subscriptions.noResults') : t('admin.subscriptions.empty')}
                </TableCell>
              </TableRow>
            ) : (
              subscriptions.map((sub) => (
                <TableRow key={sub.id} className="hover:bg-accent/50">
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <Checkbox
                      checked={selectedSubs.has(sub.id)}
                      onCheckedChange={() => toggleSelect(sub.id)}
                      aria-label={t('common.selected', { count: 1 })}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={sub.profiles?.avatar_url ?? undefined} />
                        <AvatarFallback>
                          {(sub.profiles?.username || sub.user_id).slice(0, 1).toUpperCase() || '?'}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-sm">
                          {sub.profiles?.username || sub.user_id.slice(0, 8)}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-xs">
                      {(() => {
                        const key = `admin.subscriptions.plans.${sub.plan}`
                        const label = t(key)
                        return label !== key ? label : sub.plan
                      })()}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {t(`admin.subscriptions.period.${sub.billing_period}`)}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-nowrap items-center gap-1.5">
                      <span className="shrink-0">{statusBadge(sub.status, sub.cancel_at_period_end)}</span>
                      {sub.source === 'admin_grant' && (
                        <Badge variant="outline" className="shrink-0">
                          {t('admin.subscriptions.adminGrant')}
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {sub.billing_period === 'lifetime'
                      ? t('admin.subscriptions.period.lifetime')
                      : new Date(sub.current_period_end).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="flex flex-nowrap justify-end gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="shrink-0"
                        onClick={() => {
                          setExtendDays('30')
                          setModal({ type: 'extend', subscription: sub })
                        }}
                      >
                        <CalendarPlus className="h-3.5 w-3.5 mr-1" />
                        {t('admin.subscriptions.extend')}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="shrink-0"
                        onClick={() => setModal({ type: 'cancel', subscription: sub })}
                        disabled={sub.status !== 'active'}
                      >
                        <Prohibit className="h-3.5 w-3.5 mr-1" />
                        {t('admin.subscriptions.cancel')}
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        className="shrink-0"
                        onClick={() => setModal({ type: 'expire', subscription: sub })}
                        disabled={sub.status === 'expired'}
                      >
                        <Trash className="h-3.5 w-3.5 mr-1" />
                        {t('admin.subscriptions.expire')}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            {t('admin.common.prev')}
          </Button>
          <span className="text-sm text-muted-foreground">
            {page} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            {t('admin.common.next')}
          </Button>
        </div>
      )}

      {/* Action Confirmation Dialog */}
      <Dialog open={!!modal} onOpenChange={(open) => !open && setModal(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {modal?.type === 'extend' && t('admin.subscriptions.extendTitle')}
              {modal?.type === 'cancel' && t('admin.subscriptions.cancelTitle')}
              {modal?.type === 'expire' && t('admin.subscriptions.expireTitle')}
            </DialogTitle>
            <DialogDescription>
              {modal && (
                <>
                  {t('admin.subscriptions.targetUser')}: <strong>{modal.subscription.profiles?.username || modal.subscription.user_id.slice(0, 8)}</strong>
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          {modal?.type === 'extend' && (
            <div className="space-y-3 py-2">
              <label className="text-sm font-medium" htmlFor="extend-days">
                {t('admin.subscriptions.daysLabel')}
              </label>
              <div className="flex gap-2">
                <Input
                  id="extend-days"
                  type="number"
                  min={1}
                  max={365}
                  value={extendDays}
                  onChange={(e) => setExtendDays(e.target.value)}
                  className="w-24"
                />
                <div className="flex gap-1">
                  {[7, 30, 90, 365].map((d) => (
                    <Button
                      key={d}
                      variant="outline"
                      size="sm"
                      className="text-xs"
                      onClick={() => setExtendDays(String(d))}
                    >
                      {d}d
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {modal?.type === 'cancel' && (
            <p className="text-sm text-muted-foreground py-2">
              {t('admin.subscriptions.cancelDescription')}
            </p>
          )}

          {modal?.type === 'expire' && (
            <p className="text-sm text-destructive py-2">
              {t('admin.subscriptions.expireDescription')}
            </p>
          )}

          <DialogFooter>
            <Button variant="ghost" onClick={() => setModal(null)} disabled={actionLoading}>
              {t('common.cancel')}
            </Button>
            <Button
              variant={modal?.type === 'expire' ? 'destructive' : 'default'}
              onClick={handleAction}
              disabled={actionLoading}
            >
              {actionLoading ? (
                <>
                  <CircleNotch className="mr-2 h-4 w-4 animate-spin" />
                  {t('common.processing')}
                </>
              ) : (
                t('common.confirm')
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Subscription Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('admin.subscriptions.create')}</DialogTitle>
            <DialogDescription>{t('admin.subscriptions.createDescription')}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {/* User search */}
            <div>
              <Label>{t('admin.users.user')}</Label>
              <Input
                className="mt-1.5"
                placeholder={t('admin.subscriptions.searchUserPlaceholder')}
                value={createUserSearch}
                onChange={(e) => {
                  setCreateUserSearch(e.target.value)
                  searchUsersForCreate(e.target.value)
                }}
              />
              {createUsersLoading && (
                <p className="text-xs text-muted-foreground mt-1">{t('common.loading')}</p>
              )}
              {createUsers.length > 0 && (
                <div className="mt-1.5 border rounded-md max-h-32 overflow-auto">
                  {createUsers.map((u) => (
                    <button
                      key={u.id}
                      className={`w-full text-left px-3 py-1.5 text-sm hover:bg-accent cursor-pointer ${selectedUserId === u.id ? 'bg-primary/5 font-medium' : ''}`}
                      onClick={() => {
                        setSelectedUserId(u.id)
                        setCreateUserSearch(u.username || u.id)
                        setCreateUsers([])
                      }}
                    >
                      {u.username}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Plan */}
            <div>
              <Label>{t('admin.users.plan')}</Label>
              <Select value={createPlan} onValueChange={setCreatePlan}>
                <SelectTrigger className="mt-1.5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">{t('admin.subscriptions.period.month')}</SelectItem>
                  <SelectItem value="quarterly">{t('admin.subscriptions.period.quarter')}</SelectItem>
                  <SelectItem value="annual">{t('admin.subscriptions.period.year')}</SelectItem>
                  <SelectItem value="lifetime">{t('admin.subscriptions.period.lifetime')}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Duration (hidden for lifetime) */}
            {createPlan !== 'lifetime' && (
              <div>
                <Label>{t('admin.subscriptions.durationDays')}</Label>
                <Input
                  type="number"
                  min="1"
                  max="365"
                  className="mt-1.5 w-32"
                  value={createDuration}
                  onChange={(e) => setCreateDuration(e.target.value)}
                />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button onClick={handleCreateSubscription} disabled={createLoading || !selectedUserId}>
              {createLoading ? (
                <>
                  <CircleNotch className="mr-2 h-4 w-4 animate-spin" />
                  {t('common.processing')}
                </>
              ) : (
                t('admin.subscriptions.create')
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AdminCreateFAB
        items={[
          {
            labelKey: 'admin.subscriptions.create',
            icon: <Plus className="h-4 w-4" />,
            onClick: () => setCreateDialogOpen(true),
          },
        ]}
      />
    </div>
  )
}
