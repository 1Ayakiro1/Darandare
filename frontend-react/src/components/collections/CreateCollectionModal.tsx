import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ResponsiveModal } from '@/components/ui/responsive-modal'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useTranslation } from '@/hooks/useTranslation'
import { useAuthStore } from '@/stores/authStore'
import { createCollection, addArticleToCollection } from '@/api/collections'
import { useToast } from '@/components/ui/use-toast'
import { AuthRequiredDialog } from '@/components/AuthRequiredDialog'
import type { Collection } from '@/api/collections'

export interface CreateCollectionModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** If set, after creating the collection the article will be added to it. */
  addArticleId?: string | null
  /** Called after collection is created (and optionally article added). */
  onCreated?: (collection: Collection) => void
}

export function CreateCollectionModal({
  open,
  onOpenChange,
  addArticleId,
  onCreated,
}: CreateCollectionModalProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const user = useAuthStore((s) => s.user)
  const { toast } = useToast()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [showAuth, setShowAuth] = useState(false)

  const create = useMutation({
    mutationFn: () =>
      createCollection({
        title: title.trim(),
        description: description.trim() || null,
        isPublic: true,
      }),
    onSuccess: async (c) => {
      if (addArticleId) {
        try {
          await addArticleToCollection(c.id, addArticleId)
          queryClient.invalidateQueries({ queryKey: ['collection', c.id] })
          queryClient.invalidateQueries({ queryKey: ['collections'] })
          toast({
            title: t('collections.created'),
            description: t('collections.addedToCollection'),
          })
        } catch {
          toast({ title: t('collections.created') })
        }
      } else {
        toast({ title: t('collections.created') })
      }
      onCreated?.(c)
      onOpenChange(false)
      setTitle('')
      setDescription('')
      if (!addArticleId) navigate(`/collections/${c.id}`)
    },
    onError: (e: unknown) => {
      const msg = e instanceof Error ? e.message : String(e)
      toast({
        title: t('common.error'),
        description: msg,
        variant: 'destructive',
      })
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) {
      setShowAuth(true)
      return
    }
    if (title.trim().length < 2) {
      toast({
        title: t('common.error'),
        description: t('collections.titleMin'),
        variant: 'destructive',
      })
      return
    }
    create.mutate()
  }

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setTitle('')
      setDescription('')
    }
    onOpenChange(next)
  }

  return (
    <>
      <ResponsiveModal open={open} onOpenChange={handleOpenChange}>
        <ResponsiveModal.Content className="flex flex-col gap-0 p-0">
          <div className="flex flex-col gap-4 p-4 sm:p-6">
            <ResponsiveModal.Header>
              <ResponsiveModal.Title>{t('collections.create')}</ResponsiveModal.Title>
              <ResponsiveModal.Description>
                {t('collections.createDescription')}
              </ResponsiveModal.Description>
            </ResponsiveModal.Header>

            <form
              id="create-collection-form"
              onSubmit={handleSubmit}
              className="flex flex-col gap-4"
            >
              <div>
                <Label htmlFor="create-collection-title">
                  {t('collections.titleLabel')} *
                </Label>
                <Input
                  id="create-collection-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t('collections.titlePlaceholder')}
                  minLength={2}
                  maxLength={200}
                  className="mt-2"
                />
              </div>
              <div>
                <Label htmlFor="create-collection-description">
                  {t('collections.descriptionLabel')}
                </Label>
                <Textarea
                  id="create-collection-description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t('collections.descriptionPlaceholder')}
                  rows={4}
                  className="mt-2"
                />
              </div>
            </form>
          </div>

          <ResponsiveModal.Footer className="border-t p-4 sm:p-6 flex flex-row justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              form="create-collection-form"
              disabled={create.isPending || title.trim().length < 2}
            >
              {create.isPending ? t('common.loading') : t('common.create')}
            </Button>
          </ResponsiveModal.Footer>
        </ResponsiveModal.Content>
      </ResponsiveModal>
      <AuthRequiredDialog open={showAuth} onOpenChange={setShowAuth} />
    </>
  )
}
