import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, FolderPlus, MoreVertical, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { AccountSheet } from '@/components/AccountSheet'
import { useTranslation } from '@/hooks/useTranslation'
import { useAuthStore } from '@/stores/authStore'
import {
  getMyCollections,
  getCollectionArticleCounts,
  createCollection,
  updateCollection,
  deleteCollection,
} from '@/api/collections'
import { useToast } from '@/components/ui/use-toast'
import { useRateLimitHandler } from '@/hooks/useRateLimitHandler'
import { getErrorMessage } from '@/lib/getErrorMessage'
import { logger } from '@/lib/logger'
import type { Collection } from '@/types/collection'

export default function CollectionsListPage() {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const user = useAuthStore((s) => s.user)
  const queryClient = useQueryClient()
  const { toast } = useToast()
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
      toast({ title: t('collections.created') })
      navigate(`/collections/${data.id}`)
    },
    onError: (error) => {
      if (handleRateLimitError(error)) return
      logger.error('Create collection failed', error)
      toast({
        title: t('common.error'),
        description: getErrorMessage(error, t),
        variant: 'destructive',
      })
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
      toast({ title: t('collections.updated') })
    },
    onError: (error) => {
      if (handleRateLimitError(error)) return
      logger.error('Update collection failed', error)
      toast({
        title: t('common.error'),
        description: getErrorMessage(error, t),
        variant: 'destructive',
      })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: deleteCollection,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['collections'] })
      toast({ title: t('collections.deleted') })
    },
    onError: (error) => {
      if (handleRateLimitError(error)) return
      logger.error('Delete collection failed', error)
      toast({
        title: t('common.error'),
        description: getErrorMessage(error, t),
        variant: 'destructive',
      })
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

  const header = (
    <header className="fixed top-0 left-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 sm:h-16 items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-2 sm:gap-4 min-w-0 flex-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(-1)}
            className="gap-1 sm:gap-2 h-8 sm:h-9 px-2 sm:px-3 shrink-0 min-w-[44px]"
          >
            <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">{t('common.back')}</span>
          </Button>
          <Separator orientation="vertical" className="h-4 sm:h-6 hidden sm:block" />
          <h1 className="text-sm sm:text-lg font-semibold truncate">
            {t('collections.myCollections')}
          </h1>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <AccountSheet />
        </div>
      </div>
    </header>
  )

  if (!user) {
    return (
      <div className="min-h-screen app-surface">
        {header}
        <div className="h-14 sm:h-16" />
        <main className="container flex flex-col items-center justify-center py-12 sm:py-16 text-center px-4 sm:px-6">
          <Card className="max-w-md w-full border-dashed bg-muted/20">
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
        {header}
        <div className="h-14 sm:h-16" />
        <main className="container py-4 sm:py-6 md:py-8 px-4 sm:px-6">
          <div className="mx-auto max-w-4xl space-y-3 sm:space-y-4">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="border-border/60">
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
      {header}
      <div className="h-14 sm:h-16" />
      <main className="container py-4 sm:py-6 md:py-8 px-4 sm:px-6">
        {collections.length === 0 ? (
          <Card className="mx-auto max-w-2xl w-full border-dashed bg-muted/30">
            <CardContent className="flex flex-col items-center justify-center gap-3 sm:gap-4 py-10 sm:py-12 text-center px-4 sm:px-6">
              <FolderPlus className="h-8 w-8 sm:h-10 sm:w-10 text-muted-foreground" />
              <CardTitle className="text-base sm:text-xl">{t('collections.emptyTitle')}</CardTitle>
              <CardDescription className="max-w-md text-xs sm:text-sm">
                {t('collections.emptyDescription')}
              </CardDescription>
              <Button
                onClick={handleOpenCreate}
                className="h-9 sm:h-10 text-xs sm:text-sm min-w-[44px]"
              >
                {t('collections.create')}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="mx-auto max-w-4xl space-y-4 sm:space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                {t('collections.count', { count: collections.length })}
              </p>
              <Button
                onClick={handleOpenCreate}
                size="sm"
                className="gap-2 h-9 sm:h-10 min-w-[44px]"
              >
                <FolderPlus className="h-4 w-4" />
                {t('collections.create')}
              </Button>
            </div>
            <div className="space-y-3 sm:space-y-4">
              {collections.map((c) => (
                <Card key={c.id} className="border-border/60">
                  <CardHeader className="flex flex-row items-start justify-between gap-2 p-4 sm:p-6">
                    <div
                      className="flex-1 min-w-0 cursor-pointer"
                      onClick={() => navigate(`/collections/${c.id}`)}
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
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 sm:h-9 min-w-[44px]"
                        onClick={() => navigate(`/collections/${c.id}`)}
                      >
                        {t('collections.open')}
                      </Button>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 sm:h-9 sm:w-9 min-w-[44px] min-h-[44px]"
                            aria-label={t('collections.actions')}
                          >
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleOpenEdit(c)}>
                            <Pencil className="h-4 w-4 mr-2" />
                            {t('collections.edit')}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            onClick={() => handleDelete(c)}
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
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

      {/* Create collection dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('collections.create')}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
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
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              onClick={handleSubmitCreate}
              disabled={!formTitle.trim() || createMutation.isPending}
            >
              {createMutation.isPending ? t('common.loading') : t('collections.create')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit collection dialog */}
      <Dialog open={!!editCollection} onOpenChange={(open) => !open && setEditCollection(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('collections.edit')}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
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
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditCollection(null)}>
              {t('common.cancel')}
            </Button>
            <Button
              onClick={handleSubmitEdit}
              disabled={!formTitle.trim() || updateMutation.isPending}
            >
              {updateMutation.isPending ? t('common.loading') : t('common.save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
