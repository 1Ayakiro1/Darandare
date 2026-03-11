import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { FolderPlus, DotsThreeVertical, PencilSimple, Trash, X } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { useTranslation } from '@/hooks/useTranslation'
import { useCommunityBasePath } from '@/hooks/useRealm'
import { useAuthStore } from '@/stores/authStore'
import { useAppShell } from '@/components/app-shell'
import { ResponsiveModal } from '@/components/ui/responsive-modal'
import {
  getMyCollections,
  getCollectionArticleCounts,
  createCollection,
  updateCollection,
  deleteCollection,
} from '@/api/collections'
import { toast } from 'sonner'
import { useRateLimitHandler } from '@/hooks/useRateLimitHandler'
import { getErrorMessage } from '@/lib/getErrorMessage'
import { logger } from '@/lib/logger'
import { cn } from '@/lib/utils'
import type { Collection } from '@/types/collection'

const cardStyle = 'border-0 shadow-none bg-surface-subtle'

export default function CollectionsListPage() {
  const navigate = useNavigate()
  const communityBase = useCommunityBasePath()
  const { t } = useTranslation()
  const user = useAuthStore((s) => s.user)
  const { setRightActions } = useAppShell()
  const queryClient = useQueryClient()
  const handleRateLimitError = useRateLimitHandler()
  const [createOpen, setCreateOpen] = useState(false)
  const [editCollection, setEditCollection] = useState<Collection | null>(null)
  const [formTitle, setFormTitle] = useState('')
  const [formDescription, setFormDescription] = useState('')

  const { data: collections = [], isLoading } = useQuery({
    queryKey: ['collections'],
    queryFn: getMyCollections,
    enabled: !!user,
    staleTime: 2 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  })

  const { data: counts = {} } = useQuery({
    queryKey: ['collections', 'counts', collections.map((c) => c.id).join(',')],
    queryFn: () => getCollectionArticleCounts(collections.map((c) => c.id)),
    enabled: !!user && collections.length > 0,
    staleTime: 2 * 60 * 1000,
  })

  const createMutation = useMutation({
    mutationFn: (payload: { title: string; description?: string }) =>
      createCollection(payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['collections'] })
      setCreateOpen(false)
      setFormTitle('')
      setFormDescription('')
      toast.success(t('collections.created'))
      navigate(`${communityBase}/collections/${data.id}`)
    },
    onError: (error) => {
      if (handleRateLimitError(error)) return
      logger.error('Create collection failed', error)
      toast.error(getErrorMessage(error, t) || t('common.error'))
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string
      payload: { title: string; description?: string }
    }) => updateCollection(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['collections'] })
      setEditCollection(null)
      setFormTitle('')
      setFormDescription('')
      toast.success(t('collections.updated'))
    },
    onError: (error) => {
      if (handleRateLimitError(error)) return
      logger.error('Update collection failed', error)
      toast.error(getErrorMessage(error, t) || t('common.error'))
    },
  })

  const deleteMutation = useMutation({
    mutationFn: deleteCollection,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['collections'] })
      toast.success(t('collections.deleted'))
    },
    onError: (error) => {
      if (handleRateLimitError(error)) return
      logger.error('Delete collection failed', error)
      toast.error(getErrorMessage(error, t) || t('common.error'))
    },
  })

  const handleOpenCreate = () => {
    setFormTitle('')
    setFormDescription('')
    setCreateOpen(true)
  }

  const handleOpenEdit = (c: Collection) => {
    setEditCollection(c)
    setFormTitle(c.title)
    setFormDescription(c.description ?? '')
  }

  const handleSubmitCreate = () => {
    const title = formTitle.trim()
    if (!title) return
    createMutation.mutate({ title, description: formDescription.trim() || undefined })
  }

  const handleSubmitEdit = () => {
    if (!editCollection) return
    const title = formTitle.trim()
    if (!title) return
    updateMutation.mutate({
      id: editCollection.id,
      payload: { title, description: formDescription.trim() || undefined },
    })
  }

  const handleDelete = (c: Collection) => {
    if (window.confirm(t('collections.deleteConfirm', { title: c.title }))) {
      deleteMutation.mutate(c.id)
    }
  }

  useEffect(() => {
    setRightActions(
      <div className="flex items-center gap-0.5">
        <button
          type="button"
          onClick={() => {
            setFormTitle('')
            setFormDescription('')
            setCreateOpen(true)
          }}
          className="flex items-center justify-center h-10 w-10 min-w-[44px] min-h-[44px] rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          aria-label={t('collections.create')}
          title={t('collections.create')}
        >
          <FolderPlus className="h-5 w-5 shrink-0" aria-hidden />
        </button>
      </div>
    )

    return () => {
      setRightActions(null)
    }
  }, [setRightActions, t, setFormTitle, setFormDescription, setCreateOpen])

  if (!user) {
    return (
      <div className="min-h-screen app-surface">
        <main className="container flex flex-col items-center justify-center py-12 sm:py-16 text-center px-4 sm:px-6">
          <Card className={cn(cardStyle, 'max-w-md w-full')}>
            <CardContent className="flex flex-col items-center gap-3 sm:gap-4 py-8 sm:py-10 px-4 sm:px-6">
              <FolderPlus className="h-10 w-10 sm:h-12 sm:w-12 text-muted-foreground" />
              <CardTitle className="text-base sm:text-xl">
                {t('collections.signInRequired')}
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                {t('collections.signInDescription')}
              </CardDescription>
              <Button onClick={() => navigate('/auth')} className="h-9 sm:h-10 text-xs sm:text-sm">
                {t('auth.signIn')}
              </Button>
            </CardContent>
          </Card>
        </main>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="min-h-screen app-surface">
        <main className="container py-4 sm:py-6 md:py-8 px-4 sm:px-6">
          <div className="mx-auto max-w-4xl space-y-3 sm:space-y-4">
            {[1, 2, 3].map((i) => (
              <Card key={i} className={cardStyle}>
                <CardHeader className="p-4 sm:p-6">
                  <Skeleton className="h-5 w-2/3 mb-2" />
                  <Skeleton className="h-4 w-full max-w-md" />
                  <Skeleton className="h-3 w-20 mt-2" />
                </CardHeader>
              </Card>
            ))}
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen app-surface">
      <main className="container py-4 sm:py-6 md:py-8 px-4 sm:px-6">
        {collections.length === 0 ? (
          <Card className={cn(cardStyle, 'mx-auto max-w-2xl w-full')}>
            <CardContent className="flex flex-col items-center justify-center gap-3 sm:gap-4 py-10 sm:py-12 text-center px-4 sm:px-6">
              <FolderPlus className="h-8 w-8 sm:h-10 sm:w-10 text-muted-foreground" />
              <CardTitle className="text-base sm:text-xl">{t('collections.emptyTitle')}</CardTitle>
              <CardDescription className="max-w-md text-xs sm:text-sm">
                {t('collections.emptyDescription')}
              </CardDescription>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4 sm:space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            </div>
            <div className="space-y-3 sm:space-y-4">
              {collections.map((c) => (
                <Card key={c.id} className={cardStyle}>
                  <CardHeader className="flex flex-row items-start justify-between gap-2 p-4 sm:p-6">
                    <div
                      className="flex-1 min-w-0 cursor-pointer"
                      onClick={() => navigate(`${communityBase}/collections/${c.id}`)}
                    >
                      <CardTitle className="text-base sm:text-lg truncate">{c.title}</CardTitle>
                      {c.description ? (
                        <CardDescription className="text-xs sm:text-sm mt-1 line-clamp-2">
                          {c.description}
                        </CardDescription>
                      ) : null}
                      <p className="text-xs text-muted-foreground mt-2">
                        {t('collections.articlesCount', {
                          count: counts[c.id] ?? 0,
                        })}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 sm:h-9 sm:w-9 min-w-[44px] min-h-[44px]"
                            aria-label={t('collections.actions')}
                          >
                            <DotsThreeVertical size={16} />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleOpenEdit(c)}>
                            <PencilSimple size={16} className="mr-2" />
                            {t('collections.edit')}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            onClick={() => handleDelete(c)}
                          >
                            <Trash size={16} className="mr-2" />
                            {t('collections.delete')}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </CardHeader>
                </Card>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Create collection dialog — responsive modal with drawer on mobile */}
      <ResponsiveModal open={createOpen} onOpenChange={setCreateOpen}>
        <ResponsiveModal.Content
          className="h-auto min-h-0 max-h-[92dvh] flex flex-col p-0 gap-0 overflow-hidden md:max-h-[90vh] md:w-[min(100%,calc(100vw-2rem))] md:max-w-[min(480px,calc(100vw-2rem))] md:rounded-[var(--radius-lg)]"
          aria-labelledby="collections-create-title"
          hideCloseButton
        >
          <ResponsiveModal.Title id="collections-create-title" className="sr-only">
            {t('collections.create')}
          </ResponsiveModal.Title>
          <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
            <div className="flex items-center justify-between gap-3 p-4 border-b shrink-0">
              <h2 className="text-lg font-semibold truncate min-w-0 pr-2">
                {t('collections.create')}
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="inline-flex items-center justify-center h-8 w-8 rounded-md hover:bg-surface-hover transition-colors shrink-0"
                aria-label={t('common.close')}
              >
                <X size={16} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto overflow-x-hidden px-6 py-4 min-h-0 min-w-0">
              <div className="grid gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="create-title">{t('collections.titleLabel')}</Label>
                  <Input
                    id="create-title"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder={t('collections.titlePlaceholder')}
                    className="min-h-[44px]"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="create-desc">{t('collections.descriptionLabel')}</Label>
                  <Input
                    id="create-desc"
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder={t('collections.descriptionPlaceholder')}
                    className="min-h-[44px]"
                  />
                </div>
              </div>
            </div>
            <div className="flex flex-row gap-2 px-6 py-4 border-t shrink-0">
              <Button
                variant="outline"
                onClick={() => setCreateOpen(false)}
                className="flex-1 sm:flex-1 sm:min-w-[120px]"
              >
                {t('common.cancel')}
              </Button>
              <Button
                onClick={handleSubmitCreate}
                disabled={!formTitle.trim() || createMutation.isPending}
                className="flex-1 sm:flex-1 sm:min-w-[140px]"
              >
                {createMutation.isPending ? t('common.loading') : t('collections.create')}
              </Button>
            </div>
          </div>
        </ResponsiveModal.Content>
      </ResponsiveModal>

      {/* Edit collection dialog — same responsive style */}
      <ResponsiveModal
        open={!!editCollection}
        onOpenChange={(open) => {
          if (!open) {
            setEditCollection(null)
          }
        }}
      >
        <ResponsiveModal.Content
          className="h-auto min-h-0 max-h-[92dvh] flex flex-col p-0 gap-0 overflow-hidden md:max-h-[90vh] md:w-[min(100%,calc(100vw-2rem))] md:max-w-[min(480px,calc(100vw-2rem))] md:rounded-[var(--radius-lg)]"
          aria-labelledby="collections-edit-title"
          hideCloseButton
        >
          <ResponsiveModal.Title id="collections-edit-title" className="sr-only">
            {t('collections.edit')}
          </ResponsiveModal.Title>
          <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
            <div className="flex items-center justify-between gap-3 p-4 border-b shrink-0">
              <h2 className="text-lg font-semibold truncate min-w-0 pr-2">
                {t('collections.edit')}
              </h2>
              <button
                type="button"
                onClick={() => setEditCollection(null)}
                className="inline-flex items-center justify-center h-8 w-8 rounded-md hover:bg-surface-hover transition-colors shrink-0"
                aria-label={t('common.close')}
              >
                <X size={16} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto overflow-x-hidden px-6 py-4 min-h-0 min-w-0">
              <div className="grid gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="edit-title">{t('collections.titleLabel')}</Label>
                  <Input
                    id="edit-title"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder={t('collections.titlePlaceholder')}
                    className="min-h-[44px]"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-desc">{t('collections.descriptionLabel')}</Label>
                  <Input
                    id="edit-desc"
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder={t('collections.descriptionPlaceholder')}
                    className="min-h-[44px]"
                  />
                </div>
              </div>
            </div>
            <div className="flex flex-row gap-2 px-6 py-4 border-t shrink-0">
              <Button
                variant="outline"
                onClick={() => setEditCollection(null)}
                className="flex-1 sm:flex-1 sm:min-w-[120px]"
              >
                {t('common.cancel')}
              </Button>
              <Button
                onClick={handleSubmitEdit}
                disabled={!formTitle.trim() || updateMutation.isPending}
                className="flex-1 sm:flex-1 sm:min-w-[140px]"
              >
                {updateMutation.isPending ? t('common.loading') : t('common.save')}
              </Button>
            </div>
          </div>
        </ResponsiveModal.Content>
      </ResponsiveModal>
    </div>
  )
}
