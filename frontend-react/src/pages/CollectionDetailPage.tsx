import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  Bookmark,
  Calendar,
  Clock,
  MoreVertical,
  Pencil,
  Trash2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { AccountSheet } from '@/components/AccountSheet'
import { useTranslation } from '@/hooks/useTranslation'
import { useAuthStore } from '@/stores/authStore'
import {
  getCollectionWithArticles,
  updateCollection,
  deleteCollection,
  removeArticleFromCollection,
} from '@/api/collections'
import { useToast } from '@/components/ui/use-toast'
import { useRateLimitHandler } from '@/hooks/useRateLimitHandler'
import { getErrorMessage } from '@/lib/getErrorMessage'
import { logger } from '@/lib/logger'

export default function CollectionDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { t } = useTranslation()
  const user = useAuthStore((s) => s.user)
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const handleRateLimitError = useRateLimitHandler()
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [formTitle, setFormTitle] = useState('')
  const [formDescription, setFormDescription] = useState('')

  const { data: collection, isLoading } = useQuery({
    queryKey: ['collections', id],
    queryFn: () => getCollectionWithArticles(id!),
    enabled: !!user && !!id,
    staleTime: 2 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  })

  const updateMutation = useMutation({
    mutationFn: ({
      id: cid,
      payload,
    }: {
      id: string
      payload: { title: string; description?: string }
    }) => updateCollection(cid, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['collections'] })
      queryClient.invalidateQueries({ queryKey: ['collections', id] })
      setEditOpen(false)
      if (collection) {
        setFormTitle(collection.title)
        setFormDescription(collection.description ?? '')
      }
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
    mutationFn: () => deleteCollection(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['collections'] })
      setDeleteOpen(false)
      toast({ title: t('collections.deleted') })
      navigate('/collections')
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

  const removeMutation = useMutation({
    mutationFn: ({ articleId }: { articleId: string }) =>
      removeArticleFromCollection(id!, articleId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['collections'] })
      queryClient.invalidateQueries({ queryKey: ['collections', id] })
      toast({ title: t('collections.removedFromCollection') })
    },
    onError: (error) => {
      if (handleRateLimitError(error)) return
      logger.error('Remove from collection failed', error)
      toast({
        title: t('common.error'),
        description: getErrorMessage(error, t),
        variant: 'destructive',
      })
    },
  })

  const handleOpenEdit = () => {
    if (collection) {
      setFormTitle(collection.title)
      setFormDescription(collection.description ?? '')
    }
    setEditOpen(true)
  }

  const handleSubmitEdit = () => {
    if (!id || !collection) return
    const title = formTitle.trim()
    if (!title) return
    updateMutation.mutate({
      id,
      payload: { title, description: formDescription.trim() || undefined },
    })
  }

  const handleOpenArticle = (articleId: string) => {
    navigate(`/community/articles/${articleId}`)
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
            {collection?.title ?? t('collections.title')}
          </h1>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {collection ? (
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
                <DropdownMenuItem onClick={handleOpenEdit}>
                  <Pencil className="h-4 w-4 mr-2" />
                  {t('collections.edit')}
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="text-destructive focus:text-destructive"
                  onClick={() => setDeleteOpen(true)}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  {t('collections.delete')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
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
              <CardTitle className="text-base sm:text-xl">{t('collections.signInRequired')}</CardTitle>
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

  if (isLoading || !id) {
    return (
      <div className="min-h-screen app-surface">
        {header}
        <div className="h-14 sm:h-16" />
        <main className="container py-4 sm:py-6 md:py-8 px-4 sm:px-6">
          <div className="mx-auto max-w-4xl space-y-3 sm:space-y-4">
            <Skeleton className="h-4 w-48 mb-4" />
            {[1, 2, 3].map((i) => (
              <Card key={i} className="border-border/60">
                <CardContent className="p-4 sm:p-5 space-y-3">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-full max-w-md" />
                </CardContent>
              </Card>
            ))}
          </div>
        </main>
      </div>
    )
  }

  if (!collection) {
    return (
      <div className="min-h-screen app-surface">
        {header}
        <div className="h-14 sm:h-16" />
        <main className="container py-6 sm:py-8 px-4 sm:px-6">
          <Card>
            <CardContent className="flex flex-col items-center justify-center gap-4 py-12 sm:py-16 px-4 sm:px-6">
              <p className="text-sm sm:text-base text-muted-foreground">
                {t('collections.notFound')}
              </p>
              <Button variant="outline" onClick={() => navigate('/collections')}>
                {t('collections.backToList')}
              </Button>
            </CardContent>
          </Card>
        </main>
      </div>
    )
  }

  const articles = collection.articles

  return (
    <div className="min-h-screen app-surface">
      {header}
      <div className="h-14 sm:h-16" />
      <main className="container py-4 sm:py-6 md:py-8 px-4 sm:px-6">
        {collection.description ? (
          <p className="text-sm text-muted-foreground mb-4 max-w-2xl">
            {collection.description}
          </p>
        ) : null}
        {articles.length === 0 ? (
          <Card className="mx-auto max-w-2xl w-full border-dashed bg-muted/30">
            <CardContent className="flex flex-col items-center justify-center gap-3 sm:gap-4 py-10 sm:py-12 text-center px-4 sm:px-6">
              <Bookmark className="h-8 w-8 sm:h-10 sm:w-10 text-muted-foreground" />
              <CardTitle className="text-base sm:text-xl">
                {t('collections.emptyArticlesTitle')}
              </CardTitle>
              <CardDescription className="max-w-md text-xs sm:text-sm">
                {t('collections.emptyArticlesDescription')}
              </CardDescription>
              <Button
                variant="outline"
                onClick={() => navigate('/community')}
                className="h-9 sm:h-10 text-xs sm:text-sm min-w-[44px]"
              >
                {t('collections.browseArticles')}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="mx-auto max-w-4xl space-y-3 sm:space-y-4">
            {articles.map(({ article, added_at }) => {
              let plainText = ''
              if (typeof article.content === 'string') {
                plainText = article.content.replace(/<[^>]*>/g, '')
              } else if (article.content && typeof article.content === 'object') {
                try {
                  const extractText = (node: any): string => {
                    if (typeof node === 'string') return node
                    if (node?.text) return node.text
                    if (node?.content && Array.isArray(node.content)) {
                      return node.content.map(extractText).join(' ')
                    }
                    return ''
                  }
                  plainText = extractText(article.content)
                } catch {
                  plainText = ''
                }
              }
              const readTime = Math.ceil(plainText.length / 1000) || 1

              return (
                <Card key={article.id} className="border-border/60">
                  <CardContent className="flex flex-col gap-3 sm:gap-4 p-4 sm:p-5 sm:flex-row sm:items-start sm:justify-between">
                    <div
                      className="flex-1 cursor-pointer space-y-2 sm:space-y-3 min-w-0"
                      onClick={() => handleOpenArticle(article.id)}
                    >
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs text-muted-foreground">
                        <Badge variant="outline" className="gap-0.5 sm:gap-1 text-[9px] sm:text-[10px] px-1.5 sm:px-2 py-0 h-4 sm:h-5">
                          <Calendar className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                          {new Date(article.createdAt).toLocaleDateString()}
                        </Badge>
                        <span className="flex items-center gap-0.5 sm:gap-1">
                          <Clock className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                          {t('readingList.minRead', { minutes: readTime })}
                        </span>
                      </div>
                      <h2 className="text-base sm:text-lg md:text-xl font-semibold tracking-tight text-foreground hover:text-primary break-words">
                        {article.title}
                      </h2>
                      {article.excerpt ? (
                        <p className="text-xs sm:text-sm text-muted-foreground line-clamp-3">
                          {article.excerpt}
                        </p>
                      ) : (
                        <p className="text-xs sm:text-sm text-muted-foreground line-clamp-3">
                          {plainText.slice(0, 160)}…
                        </p>
                      )}
                      {article.tags?.length ? (
                        <div className="flex flex-wrap gap-1.5 sm:gap-2">
                          {article.tags.slice(0, 4).map((tag) => (
                            <Badge
                              key={tag}
                              variant="secondary"
                              className="rounded-md text-[9px] sm:text-[10px] px-1.5 sm:px-2 py-0 h-4 sm:h-5"
                            >
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      ) : null}
                    </div>
                    <div className="flex w-full flex-row gap-2 sm:flex-col sm:w-auto sm:items-end">
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1.5 sm:gap-2 h-8 sm:h-9 text-xs sm:text-sm flex-1 sm:flex-none min-w-[44px]"
                        onClick={() => handleOpenArticle(article.id)}
                      >
                        {t('readingList.continueReading')}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="gap-1.5 sm:gap-2 h-8 sm:h-9 text-xs sm:text-sm text-destructive hover:text-destructive flex-1 sm:flex-none min-w-[44px]"
                        onClick={() => removeMutation.mutate({ articleId: article.id })}
                        disabled={removeMutation.isPending}
                      >
                        <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        {t('collections.removeFromCollection')}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </main>

      {/* Edit dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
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
            <Button variant="outline" onClick={() => setEditOpen(false)}>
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

      {/* Delete confirmation */}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('collections.deleteConfirmTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('collections.deleteConfirm', { title: collection.title })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteMutation.mutate()}
              disabled={deleteMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMutation.isPending ? t('common.loading') : t('collections.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
