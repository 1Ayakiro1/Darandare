import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { SiteHeader } from '@/components/SiteHeader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { useTranslation } from '@/hooks/useTranslation'
import { useAuthStore } from '@/stores/authStore'
import { getCollection, updateCollection } from '@/api/collections'
import { useToast } from '@/components/ui/use-toast'
import { Skeleton } from '@/components/ui/skeleton'

export default function EditCollectionPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { t } = useTranslation()
  const user = useAuthStore((s) => s.user)
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [isPublic, setIsPublic] = useState(true)

  const { data: c, isLoading, error } = useQuery({
    queryKey: ['collection', id],
    queryFn: () => getCollection(id!, { withMembers: false, withArticles: false }),
    enabled: !!id && !!user,
  })

  useEffect(() => {
    if (c) {
      setTitle(c.title)
      setDescription(c.description ?? '')
      setIsPublic(c.isPublic !== false)
    }
  }, [c])

  const update = useMutation({
    mutationFn: () =>
      updateCollection(id!, {
        title: title.trim(),
        description: description.trim() || null,
        isPublic,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['collection', id] })
      queryClient.invalidateQueries({ queryKey: ['collections'] })
      toast({ title: t('collections.updated') })
      navigate(`/collections/${id}`)
    },
    onError: (e: unknown) => {
      toast({
        title: t('common.error'),
        description: e instanceof Error ? e.message : undefined,
        variant: 'destructive',
      })
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    if (title.trim().length < 2) {
      toast({
        title: t('common.error'),
        description: t('collections.titleMin'),
        variant: 'destructive',
      })
      return
    }
    update.mutate()
  }

  if (!user) {
    navigate('/auth', { replace: true })
    return null
  }

  if (error || (!isLoading && !c)) {
    return (
      <div className="min-h-screen bg-background">
        <SiteHeader />
        <main id="main" className="container max-w-xl mx-auto px-4 py-8">
          <p className="text-muted-foreground">{t('collections.notFound')}</p>
          <Button variant="link" onClick={() => navigate('/collections')}>
            {t('common.back')}
          </Button>
        </main>
      </div>
    )
  }

  if (isLoading || !c) {
    return (
      <div className="min-h-screen bg-background">
        <SiteHeader />
        <main id="main" className="container max-w-xl mx-auto px-4 py-8">
          <Skeleton className="h-10 w-48 mb-6" />
          <Skeleton className="h-32 w-full" />
        </main>
      </div>
    )
  }

  const canEdit = c.canEdit ?? c.ownerId === user?.id
  if (!canEdit) {
    toast({ title: t('common.error'), description: t('collections.cannotEdit'), variant: 'destructive' })
    navigate(`/collections/${id}`, { replace: true })
    return null
  }

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main id="main" className="container max-w-xl mx-auto px-4 py-8">
        <Button variant="ghost" className="mb-6 gap-2" onClick={() => navigate(`/collections/${id}`)}>
          <ArrowLeft className="h-4 w-4" />
          {t('common.back')}
        </Button>
        <h1 className="text-2xl font-bold mb-2">{t('collections.edit')}</h1>
        <p className="text-muted-foreground mb-8">{t('collections.editDescription')}</p>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <Label htmlFor="title">{t('collections.titleLabel')} *</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('collections.titlePlaceholder')}
              minLength={2}
              maxLength={200}
              className="mt-2"
            />
          </div>
          <div>
            <Label htmlFor="description">{t('collections.descriptionLabel')}</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('collections.descriptionPlaceholder')}
              rows={4}
              className="mt-2"
            />
          </div>
          <div className="flex items-center justify-between rounded-lg border p-4">
            <div>
              <Label htmlFor="isPublic">{t('collections.isPublic')}</Label>
              <p className="text-sm text-muted-foreground">{t('collections.isPublicHint')}</p>
            </div>
            <Switch id="isPublic" checked={isPublic} onCheckedChange={setIsPublic} />
          </div>
          <div className="flex gap-3">
            <Button type="submit" disabled={update.isPending || title.trim().length < 2}>
              {update.isPending ? t('common.loading') : t('common.save')}
            </Button>
            <Button type="button" variant="outline" onClick={() => navigate(`/collections/${id}`)}>
              {t('common.cancel')}
            </Button>
          </div>
        </form>
      </main>
    </div>
  )
}
