import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { FolderPlus } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { getCollections, addArticleToCollection } from '@/api/collections'
import { CreateCollectionModal } from '@/components/collections/CreateCollectionModal'
import { useTranslation } from '@/hooks/useTranslation'
import { useAuthStore } from '@/stores/authStore'
import { useToast } from '@/components/ui/use-toast'
import { Skeleton } from '@/components/ui/skeleton'
import { AuthRequiredDialog } from '@/components/AuthRequiredDialog'

export interface AddToCollectionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  articleId: string
}

export function AddToCollectionDialog({
  open,
  onOpenChange,
  articleId,
}: AddToCollectionDialogProps) {
  const { t } = useTranslation()
  const user = useAuthStore((s) => s.user)
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const [showAuth, setShowAuth] = useState(false)
  const [createModalOpen, setCreateModalOpen] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['collections', 'my', user?.id],
    queryFn: () =>
      getCollections({
        page: 1,
        pageSize: 50,
        ownerId: user?.id != null ? String(user.id) : undefined,
        sort: 'newest',
      }),
    enabled: open && !!user && !!articleId,
  })

  const addMu = useMutation({
    mutationFn: ({ collectionId }: { collectionId: string }) =>
      addArticleToCollection(collectionId, articleId),
    onSuccess: (_, { collectionId }) => {
      queryClient.invalidateQueries({ queryKey: ['collection', collectionId] })
      queryClient.invalidateQueries({ queryKey: ['collections'] })
      toast({ title: t('collections.addedToCollection') })
      onOpenChange(false)
    },
    onError: (e: unknown) => {
      const msg = e instanceof Error ? e.message : String(e)
      const isAlready = /already in the collection/i.test(msg)
      toast({
        title: isAlready ? t('collections.addedToCollection') : t('common.error'),
        description: isAlready ? undefined : msg,
        variant: isAlready ? 'default' : 'destructive',
      })
      if (isAlready) onOpenChange(false)
    },
  })

  const collections = data?.data ?? []

  const handleCreateNew = () => {
    onOpenChange(false)
    setCreateModalOpen(true)
  }

  if (!user && open) {
    return (
      <>
        <Dialog open={open} onOpenChange={onOpenChange}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t('collections.addToCollection')}</DialogTitle>
              <DialogDescription>{t('collections.noCollectionsToAdd')}</DialogDescription>
            </DialogHeader>
            <Button className="w-full" onClick={() => setShowAuth(true)}>
              {t('authRequired.signIn')}
            </Button>
          </DialogContent>
        </Dialog>
        <AuthRequiredDialog open={showAuth} onOpenChange={setShowAuth} />
      </>
    )
  }

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('collections.addToCollection')}</DialogTitle>
          <DialogDescription>{t('collections.addToCollectionDescription')}</DialogDescription>
        </DialogHeader>
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {isLoading ? (
            <>
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </>
          ) : collections.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4">{t('collections.noCollectionsToAdd')}</p>
          ) : (
            collections.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-2 rounded-lg border p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-medium truncate">{c.title}</p>
                  {c.description && (
                    <p className="text-xs text-muted-foreground truncate">{c.description}</p>
                  )}
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => addMu.mutate({ collectionId: c.id })}
                  disabled={addMu.isPending}
                >
                  {addMu.isPending && addMu.variables?.collectionId === c.id
                    ? t('common.loading')
                    : t('collections.add')}
                </Button>
              </div>
            ))
          )}
        </div>
        <Button variant="outline" className="w-full gap-2" onClick={handleCreateNew}>
          <FolderPlus className="h-4 w-4" />
          {t('collections.createAndAdd')}
        </Button>
      </DialogContent>
    </Dialog>
    <CreateCollectionModal
      open={createModalOpen}
      onOpenChange={setCreateModalOpen}
      addArticleId={createModalOpen ? articleId : null}
    />
  </>
  )
}
