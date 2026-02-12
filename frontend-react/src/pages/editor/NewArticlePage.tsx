import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { motion } from 'motion/react'
import { Save, Loader2, ArrowLeft } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/components/ui/use-toast'

import { useEditorStore, ArticleDifficulty } from '@/stores/editorStore'
import { createArticle } from '@/api/v2_articles'
import { PlateEditor } from '@/components/editor/PlateEditor'
import { useMutation } from '@tanstack/react-query'

export default function NewArticlePage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { toast } = useToast()
  
  const {
    title,
    content,
    excerpt,
    tags,
    difficulty,
    setTitle,
    setExcerpt,
    setTags,
    setDifficulty,
    reset
  } = useEditorStore()

  // Reset store on mount if needed, or keep for draft persistence
  // Ideally, check if we are editing an existing draft or starting new.
  // For now, let's keep it persistent but provide a way to clear?
  // Actually, usually "New Article" should clear unless we explicitly restore.
  // But store has persistence. Let's assume we want to restore draft.
  
  const { mutate: publish, isPending } = useMutation({
    mutationFn: async (status: 'draft' | 'published') => {
      if (!title.trim()) throw new Error(t('editor.title_required') || 'Title is required')
      
      return createArticle({
        title,
        content,
        excerpt,
        tags,
        difficulty,
        status
      })
    },
    onSuccess: (data) => {
      toast({
        title: t('common.success'),
        description: t('editor.published_success') || 'Article saved successfully',
      })
      reset() // Clear draft
      navigate('/my-articles')
    },
    onError: (error) => {
      toast({
        title: t('common.error'),
        description: error.message,
        variant: 'destructive',
      })
    }
  })

  const handleTagsChange = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      const val = e.currentTarget.value.trim()
      if (val && !tags.includes(val)) {
        setTags([...tags, val])
        e.currentTarget.value = ''
      }
    }
  }

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove))
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="container max-w-4xl py-6 space-y-8"
    >
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => navigate(-1)} className="gap-2">
          <ArrowLeft className="h-4 w-4" />
          {t('common.back')}
        </Button>
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            onClick={() => publish('draft')} 
            disabled={isPending}
          >
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
            {t('editor.save_draft')}
          </Button>
          <Button 
            onClick={() => publish('published')} 
            disabled={isPending}
          >
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : t('editor.publish')}
          </Button>
        </div>
      </div>

      <div className="space-y-6">
        <div className="space-y-4">
          <Input
            placeholder={t('editor.title_placeholder')}
            className="text-3xl font-bold border-none px-0 shadow-none focus-visible:ring-0 h-auto placeholder:text-muted-foreground/50"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
               <Input
                placeholder={t('editor.tags_placeholder')}
                onKeyDown={handleTagsChange}
                className="bg-background"
              />
              <div className="flex flex-wrap gap-2 mt-2">
                {tags.map(tag => (
                  <Badge key={tag} variant="secondary" className="gap-1 cursor-pointer" onClick={() => removeTag(tag)}>
                    {tag}
                    <span className="sr-only">Remove</span>
                  </Badge>
                ))}
              </div>
            </div>

            <Select value={difficulty} onValueChange={(v) => setDifficulty(v as ArticleDifficulty)}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder={t('editor.difficulty')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="easy">{t('editor.levels.easy')}</SelectItem>
                <SelectItem value="medium">{t('editor.levels.medium')}</SelectItem>
                <SelectItem value="hard">{t('editor.levels.hard')}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Textarea
            placeholder={t('editor.excerpt_placeholder')}
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            className="resize-none h-20"
          />
        </div>

        <Separator />

        <div className="min-h-[500px] border rounded-lg overflow-hidden bg-background">
          <PlateEditor />
        </div>
      </div>
    </motion.div>
  )
}
