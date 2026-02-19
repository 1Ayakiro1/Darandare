import { useCallback, useEffect, useState } from 'react'
import { Search, XCircle, Loader2, CalendarPlus, Ban, Trash2, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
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

import { useToast } from '@/components/ui/use-toast'
import { useTranslation } from '@/hooks/useTranslation'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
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
  const { toast } = useToast()
  useDocumentTitle(t('admin.subscriptions.pageTitle'))

  const [subscriptions, setSubscriptions] = useState<AdminSubscription[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [searchInput, setSearchInput] = useState('')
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
      toast({
        title: t('admin.subscriptions.error'),
        description: error instanceof Error ? error.message : t('common.unknownError'),
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }, [page, search, limit, toast, t])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleSearch = () => {
    setPage(1)
    setSearch(searchInput)
  }

  const handleAction = async () => {
    if (!modal) return
    setActionLoading(true)

    try {
      switch (modal.type) {
        case 'extend': {
          const days = parseInt(extendDays, 10)
          if (!days || days < 1 || days > 365) {
            toast({
              title: t('admin.subscriptions.invalidDays'),
              variant: 'destructive',
            })
            setActionLoading(false)
            return
          }
          await adminExtendSubscription(modal.subscription.id, days)
          toast({ title: t('admin.subscriptions.extendSuccess', { days: String(days) }) })
          break
        }
        case 'cancel':
          await adminCancelSubscription(modal.subscription.id)
          toast({ title: t('admin.subscriptions.cancelSuccess') })
          break
        case 'expire':
          await adminExpireSubscription(modal.subscription.id)
          toast({ title: t('admin.subscriptions.expireSuccess') })
          break
      }

      setModal(null)
      setSelectedSubs(new Set())
      await fetchData()
    } catch (error) {
      toast({
        title: t('admin.subscriptions.actionError'),
        description: error instanceof Error ? error.message : t('common.unknownError'),
        variant: 'destructive',
      })
    } finally {
      setActionLoading(false)
    }
  }

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })

  const statusBadge = (status: string, cancelAtPeriodEnd: boolean) => {
    if (status === 'active' && cancelAtPeriodEnd) {
      return (
        <Badge variant="outline" className="text-[10px] uppercase tracking-wide">
          {t('admin.subscriptions.statusCancelling')}
        </Badge>
      )
    }

    switch (status) {
      case 'active':
        return (
          <Badge variant="secondary" className="text-[10px] uppercase tracking-wide">
            {t('admin.subscriptions.statusActive')}
          </Badge>
        )
      case 'expired':
        return (
          <Badge variant="outline" className="text-[10px] uppercase tracking-wide text-muted-foreground">
            {t('admin.subscriptions.statusExpired')}
          </Badge>
        )
      case 'cancelled':
        return (
          <Badge variant="outline" className="text-[10px] uppercase tracking-wide text-destructive">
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
      toast({
        title: t('admin.subscriptions.duplicateSubscription'),
        variant: 'destructive',
      })
      return
    }

    setCreateLoading(true)
    try {
      await adminPanelApi('subscriptions.create', {
        user_id: selectedUserId,
        plan: createPlan,
        duration_days: parseInt(createDuration, 10) || 30,
      })
      toast({ title: t('admin.subscriptions.createSuccess') })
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
      toast({
        title: isDuplicate
          ? t('admin.subscriptions.duplicateSubscription')
          : t('common.error'),
        description: isDuplicate ? undefined : message,
        variant: 'destructive',
      })
    } finally {
      setCreateLoading(false)
    }
  }

  const totalPages = Math.ceil(total / limit)

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="flex gap-2 flex-1 min-w-0 max-w-sm">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t('admin.subscriptions.searchPlaceholder')}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              className="pl-9"
            />
          </div>
          <Button variant="secondary" onClick={handleSearch}>
            {t('admin.subscriptions.searchButton')}
          </Button>
          {search && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                setSearchInput('')
                setSearch('')
                setPage(1)
              }}
            >
              <XCircle className="h-4 w-4" />
            </Button>
          )}
        </div>
        <Badge variant="outline" className="text-xs shrink-0 w-fit">
          {t('admin.subscriptions.totalLabel', { count: String(total) })}
        </Badge>
      </div>

      <div className="mt-4 sm:mt-6">

        {selectedSubs.size > 0 && (
          <div className="flex items-center gap-3 rounded-lg border bg-muted/50 px-4 py-2 mb-4">
            <span className="text-sm font-medium">{t('common.selected', { count: selectedSubs.size })}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                toast({ title: t('common.notImplemented') })
                setSelectedSubs(new Set())
              }}
            >
              {t('admin.subscriptions.cancelSelected')}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                toast({ title: t('common.notImplemented') })
                setSelectedSubs(new Set())
              }}
            >
              {t('admin.subscriptions.expireSelected')}
            </Button>
          </div>
        )}

        {/* Table */}
        <div className="rounded-lg border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10"></TableHead>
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
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
                  </TableCell>
                </TableRow>
              ) : subscriptions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                    {search
                      ? t('admin.subscriptions.noResults')
                      : t('admin.subscriptions.empty')}
                  </TableCell>
                </TableRow>
              ) : (
                subscriptions.map((sub) => (
                  <TableRow key={sub.id}>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        checked={selectedSubs.has(sub.id)}
                        onCheckedChange={() => toggleSelect(sub.id)}
                        aria-label={t('common.selected', { count: 1 })}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {sub.profiles?.avatar_url ? (
                          <img
                            src={sub.profiles.avatar_url}
                            alt=""
                            className="h-7 w-7 rounded-full object-cover"
                          />
                        ) : (
                          <div className="h-7 w-7 rounded-full bg-muted" />
                        )}
                        <span className="text-sm font-medium truncate max-w-[140px]">
                          {sub.profiles?.username || sub.user_id.slice(0, 8)}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm">
                      {(() => {
                        const key = `admin.subscriptions.plans.${sub.plan}`
                        const label = t(key)
                        return label !== key ? label : sub.plan
                      })()}
                    </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm">{t(`admin.subscriptions.period.${sub.billing_period}`)}</span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        {statusBadge(sub.status, sub.cancel_at_period_end)}
                        {sub.source === 'admin_grant' && (
                          <Badge variant="outline" className="text-[10px] uppercase tracking-wide">
                            {t('admin.subscriptions.adminGrant')}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-muted-foreground">
                        {formatDate(sub.current_period_end)}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          title={t('admin.subscriptions.extend')}
                          onClick={() => {
                            setExtendDays('30')
                            setModal({ type: 'extend', subscription: sub })
                          }}
                        >
                          <CalendarPlus className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          title={t('admin.subscriptions.cancel')}
                          onClick={() => setModal({ type: 'cancel', subscription: sub })}
                          disabled={sub.status !== 'active'}
                        >
                          <Ban className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          title={t('admin.subscriptions.expire')}
                          onClick={() => setModal({ type: 'expire', subscription: sub })}
                          disabled={sub.status === 'expired'}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4">
            <p className="text-sm text-muted-foreground">
              {t('admin.subscriptions.pageInfo', {
                page: String(page),
                total: String(totalPages),
              })}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                {t('common.previous')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                {t('common.next')}
              </Button>
            </div>
          </div>
        )}
      </div>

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
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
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
                      className={`w-full text-left px-3 py-1.5 text-sm hover:bg-accent cursor-pointer ${selectedUserId === u.id ? 'bg-primary/10 font-medium' : ''}`}
                      onClick={() => {
                        setSelectedUserId(u.id)
                        setCreateUserSearch(u.username || u.nickname || u.id)
                        setCreateUsers([])
                      }}
                    >
                      {u.username} {u.nickname ? `(${u.nickname})` : ''}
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
                </SelectContent>
              </Select>
            </div>

            {/* Duration */}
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
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button onClick={handleCreateSubscription} disabled={createLoading || !selectedUserId}>
              {createLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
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
