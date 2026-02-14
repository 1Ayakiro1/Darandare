import { useCallback, useEffect, useRef, useState } from 'react'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useNavigate, useSearchParams, useLocation, Link } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { logger } from '@/lib/logger'
import { removeFromPersistentCache } from '@/lib/queryCache'
// sanitizeHtml no longer needed with BlockNote
import { ArrowLeft, Save, Eye, ImagePlus, RefreshCw, X, XCircle, Crop, ChevronRight, ChevronLeft, FileText, Image as ImageIcon, AlertCircle, CheckCircle2, Link2 } from 'lucide-react'
import type { Area } from 'react-easy-crop'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Checkbox } from '@/components/ui/checkbox'
import { useToast } from '@/components/ui/use-toast'

import { AccountSheet } from '@/components/AccountSheet'
import { BlockNoteArticleEditor } from '@/components/BlockNoteArticleEditor'
import { BlockNoteArticleViewer } from '@/components/BlockNoteArticleViewer'
import { getWelcomeBlocks } from '@/lib/blocknoteWelcomeContent'
import { slateToBlockNote } from '@/lib/slate-to-blocknote'
import type { Block } from '@blocknote/core'
import { useAuthStore } from '@/stores/authStore'
import { useGamificationStore } from '@/stores/gamificationStore'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Drawer } from '@/components/ui/drawer'
import { createDraft, updateDraft, getDraft } from '@/api/drafts'
import { createArticle, updateArticle, getArticle } from '@/api/articles'
import type { Article } from '@/types/article'
import { uploadImage } from '@/lib/upload'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/hooks/useTranslation'
import {
  CONTENT_MAX_LENGTH,
  EXCERPT_MAX_LENGTH,
  TITLE_MAX_LENGTH,
  TAG_MAX_LENGTH,
  MAX_TAGS,
  DRAFT_SAVE_COOLDOWN,
  UPLOAD_PREVIEW_ENABLED,
  MAX_IMAGE_SIZE,
} from '@/pages/create-edit/constants'
import { createCroppedImageBlob, getPlainTextFromBlocks } from '@/pages/create-edit/utils'
import { CropPreviewDialog } from '@/components/article-editor/CropPreviewDialog'
import { ArticleEditorMetaFields } from '@/components/article-editor/ArticleEditorMetaFields'

export default function CreateArticlePage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { toast } = useToast()
  const user = useAuthStore((s) => s.user)
  const registerActivity = useGamificationStore((s) => s.registerActivity)
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  
  const prevLocationRef = useRef(location.pathname)

  const [title, setTitle] = useState('')
  const [blocks, setBlocks] = useState<Block[]>([])
  const [excerpt, setExcerpt] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState('')
  const [difficulty, setDifficulty] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate')
  const [isPublishing, setIsPublishing] = useState(false)
  const [isCropDialogOpen, setIsCropDialogOpen] = useState(false)
  const [originalImageUrl, setOriginalImageUrl] = useState<string | null>(null)
  const [selectedImageUrl, setSelectedImageUrl] = useState<string | null>(null)
  const [croppedImageUrl, setCroppedImageUrl] = useState<string | null>(null)
  const [croppedImageBlob, setCroppedImageBlob] = useState<Blob | null>(null)
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null)
  const [isProcessingImage, setIsProcessingImage] = useState(false)
  const [isSavingDraft, setIsSavingDraft] = useState(false)
  const [isLoadingDraft, setIsLoadingDraft] = useState(false)
  const [draftId, setDraftId] = useState<string | null>(null)
  const [autoSaveTimeout, setAutoSaveTimeout] = useState<ReturnType<typeof setTimeout> | null>(null)
  const [existingPreviewImageId, setExistingPreviewImageId] = useState<string | null>(null)
  const [lastDraftSaveTime, setLastDraftSaveTime] = useState<number>(0)
  const isUnmountingRef = useRef(false) // Флаг для предотвращения создания новых черновиков при размонтировании
  const publishedSuccessfullyRef = useRef(false) // При успешной публикации — не писать в localStorage при unmount, а очистить
  const skipSaveDraftOnUnmountRef = useRef(false) // При удалении черновика через exit-диалог — не писать в localStorage при unmount
  const [currentStep, setCurrentStep] = useState(0)

  const [isTitleFocused, setIsTitleFocused] = useState(false)
  const [isExcerptFocused, setIsExcerptFocused] = useState(false)
  const [agreedToTerms, setAgreedToTerms] = useState(false)
  const [isExternalImageDialogOpen, setIsExternalImageDialogOpen] = useState(false)
  const [externalImageUrl, setExternalImageUrl] = useState('')
  const excerptTextareaRef = useRef<HTMLTextAreaElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  // editorRef removed — BlockNote manages its own state via blocks
  const originalImageUrlRef = useRef<string | null>(null)
  const selectedImageUrlRef = useRef<string | null>(null)
  const croppedImageUrlRef = useRef<string | null>(null)
  const loadedDraftIdRef = useRef<string | null>(null)
  const pendingCropOpenRef = useRef(false)

  const effectiveImageUrl = selectedImageUrl ?? originalImageUrl

  // Открыть окно обрезки после того как originalImageUrl обновится в state (после выбора файла)
  useEffect(() => {
    if (originalImageUrl && pendingCropOpenRef.current) {
      pendingCropOpenRef.current = false
      setIsCropDialogOpen(true)
    }
  }, [originalImageUrl])
  const resolvePreviewUrl = useCallback(
    () => existingPreviewImageId || selectedImageUrl || originalImageUrl || null,
    [existingPreviewImageId, selectedImageUrl, originalImageUrl]
  )

  // 639px: nav fixed + Save draft in header below this; above 640px: nav in flow + Save draft in nav
  const isMobile = useMediaQuery('(max-width: 639px)')
  const [searchParams, setSearchParams] = useSearchParams()
  const draftParam = searchParams.get('draft')
  // Теперь draft ID - это UUID (строка), а не число
  const draftIdFromQuery = draftParam && draftParam.trim() ? draftParam.trim() : null
  // Получаем category из URL параметра (news или changes)
  const categoryFromUrl = searchParams.get('category') || null
  const [category, setCategory] = useState<string | null>(categoryFromUrl)
  
  // Логирование категории при инициализации
  useEffect(() => {
    console.log('[CreateArticlePage] Initial category:', {
      categoryFromUrl,
      categoryState: category,
      searchParamsCategory: searchParams.get('category'),
      fullSearchParams: Object.fromEntries(searchParams.entries())
    })
  }, []) // Только при монтировании
  
  // Обновляем category при изменении URL параметра
  useEffect(() => {
    const newCategory = searchParams.get('category') || null
    if (newCategory !== category) {
      console.log('[CreateArticlePage] Category updated from URL:', { 
        newCategory, 
        oldCategory: category,
        searchParamsCategory: searchParams.get('category')
      })
      setCategory(newCategory)
      logger.debug('[CreateArticlePage] Category updated from URL:', { newCategory, oldCategory: category })
    }
  }, [searchParams, category])
  // Фиксируем edit-id и не даём ему сбрасываться, если параметр пропал
  const initialEditId =
    (searchParams.get('edit') || searchParams.get('articleId') || searchParams.get('id') || '').trim() ||
    null
  const [editArticleId, setEditArticleId] = useState<string | null>(initialEditId)
  const editArticleIdRef = useRef<string | null>(initialEditId)
  useEffect(() => {
    const raw =
      searchParams.get('edit') ||
      searchParams.get('articleId') ||
      searchParams.get('id') ||
      null
    const normalized = raw && raw.trim() ? raw.trim() : null
    if (normalized && normalized !== editArticleIdRef.current) {
      editArticleIdRef.current = normalized
      setEditArticleId(normalized)
    }
  }, [searchParams])
  const [isLoadingArticle, setIsLoadingArticle] = useState(false)
  const [articleToEdit, setArticleToEdit] = useState<any>(null)
  const isEditing = Boolean(editArticleIdRef.current || articleToEdit?.id)

  // Функция для загрузки медиа в редактор через R2
  const handleUploadMedia = useCallback(async (file: File, _type: 'image' | 'video' | 'audio'): Promise<string> => {
    if (!user) {
      throw new Error('Пользователь не авторизован')
    }

    // Для медиа используем папку 'articles', но не удаляем старые файлы при добавлении в контент
    // Старые файлы удаляются только при замене превью статьи
    const currentArticleId = editArticleIdRef.current || articleToEdit?.id || (draftId ? Number(draftId) : undefined)
    const result = await uploadImage(file, 'articles', undefined, currentArticleId)
    return result.url
  }, [user, draftId, articleToEdit])
  
  // ============================================================================
  // МОДАЛЬНОЕ ОКНО ПРИ ВЫХОДЕ С НЕСОХРАНЁННЫМИ ИЗМЕНЕНИЯМИ
  // ============================================================================
  
  const [showExitDialog, setShowExitDialog] = useState(false)
  const [showExitDeleteConfirm, setShowExitDeleteConfirm] = useState(false)
  const [pendingNavigationUrl, setPendingNavigationUrl] = useState<string | number | null>(null)
  const userHasEditedRef = useRef(false)
  const allowNavigationRef = useRef(false) // Флаг для разрешения навигации после подтверждения
  
  // Проверяем, есть ли несохранённые изменения
  const hasUnsavedChanges = useCallback(() => {
    const hasBlockContent = blocks.length > 0 && (blocks.length > 1 || (blocks[0]?.content && Array.isArray(blocks[0].content) && blocks[0].content.length > 0))
    return userHasEditedRef.current && Boolean(
      title.trim() || hasBlockContent || excerpt.trim() || tags.length > 0 || 
      croppedImageUrl || selectedImageUrl || originalImageUrl
    )
  }, [title, blocks, excerpt, tags, croppedImageUrl, selectedImageUrl, originalImageUrl])
  
  // Безопасная навигация — проверяет наличие несохранённых изменений
  const safeNavigate = useCallback((to: string | number) => {
    if (hasUnsavedChanges()) {
      setPendingNavigationUrl(to)
      setShowExitDialog(true)
    } else {
      allowNavigationRef.current = true
      if (typeof to === 'number') {
        // Для кнопки Back всегда переходим на /community/articles (страницу статей)
        navigate('/community/articles')
      } else {
        navigate(to)
      }
    }
  }, [hasUnsavedChanges, navigate])
  
  // Перехватываем навигацию через pushState/replaceState
  useEffect(() => {
    const originalPushState = window.history.pushState.bind(window.history)
    const originalReplaceState = window.history.replaceState.bind(window.history)
    
    const interceptNavigation = (url: string | URL | null | undefined) => {
      // Если навигация разрешена — пропускаем
      if (allowNavigationRef.current) {
        allowNavigationRef.current = false
        return false
      }
      if (!url) return false
      const urlStr = url.toString()
      // Игнорируем переходы на ту же страницу
      if (urlStr === window.location.pathname || urlStr === window.location.href) return false
      // Игнорируем внешние ссылки
      if (urlStr.startsWith('http') && !urlStr.includes(window.location.host)) return false
      return true
    }
    
    window.history.pushState = function(state, unused, url) {
      if (interceptNavigation(url) && hasUnsavedChanges()) {
        const targetUrl = url?.toString() || '/'
        setPendingNavigationUrl(targetUrl)
        setShowExitDialog(true)
        return // Не выполняем навигацию
      }
      return originalPushState(state, unused, url)
    }
    
    window.history.replaceState = function(state, unused, url) {
      if (interceptNavigation(url) && hasUnsavedChanges()) {
        const targetUrl = url?.toString() || '/'
        setPendingNavigationUrl(targetUrl)
        setShowExitDialog(true)
        return
      }
      return originalReplaceState(state, unused, url)
    }
    
    return () => {
      window.history.pushState = originalPushState
      window.history.replaceState = originalReplaceState
    }
  }, [hasUnsavedChanges])
  
  // Перехватываем клики на ссылки (для <a href>)
  useEffect(() => {
    const handleLinkClick = (e: MouseEvent) => {
      const link = (e.target as HTMLElement).closest('a[href]') as HTMLAnchorElement | null
      if (!link) return
      
      const href = link.getAttribute('href')
      if (!href) return
      
      // Игнорируем внешние ссылки и якоря
      if (href.startsWith('http') || href.startsWith('#') || href.startsWith('mailto:')) return
      
      // Игнорируем если нет несохранённых изменений
      if (!hasUnsavedChanges()) return
      
      // Предотвращаем переход и показываем модалку
      e.preventDefault()
      e.stopPropagation()
      setPendingNavigationUrl(href)
      setShowExitDialog(true)
    }
    
    document.addEventListener('click', handleLinkClick, { capture: true })
    return () => document.removeEventListener('click', handleLinkClick, { capture: true })
  }, [hasUnsavedChanges])
  
  // Предупреждение при закрытии вкладки
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges()) {
        e.preventDefault()
        e.returnValue = ''
        return ''
      }
    }
    
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [hasUnsavedChanges])
  
  
  // Ctrl+S для сохранения в черновики
  useEffect(() => {
    const handleKeyDown = async (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault()
        
        const contentPayload = {
          format: 'blocknote',
          blocks: blocks
        }
        
        const draftTitle = (title || t('createArticle.untitledDraft')).trim()
        const finalDraftTitle = draftTitle.length < 10 ? draftTitle.padEnd(10, ' ') : draftTitle
        
        const difficultyMap: Record<string, 'easy' | 'medium' | 'hard'> = {
          beginner: 'easy',
          intermediate: 'medium',
          advanced: 'hard',
        }
        
        const draftPayload: any = {
          title: finalDraftTitle,
          content: contentPayload,
          excerpt: (excerpt || ' ').trim(),
          tags: tags,
          difficulty: difficultyMap[difficulty] || 'medium',
        }
        
        const previewImage = resolvePreviewUrl()
        if (previewImage) {
          draftPayload.previewImage = previewImage
          draftPayload.preview_image = previewImage
          draftPayload.cover_url = previewImage
        }
        
        try {
          if (draftId) {
            await updateDraft(draftId, draftPayload)
            logger.debug('[CreateArticlePage] Updated draft via Ctrl+S:', { draftId })
          } else {
            const newDraft = await createDraft(draftPayload)
            setDraftId(newDraft.id)
            logger.debug('[CreateArticlePage] Created draft via Ctrl+S:', { draftId: newDraft.id })
          }
          
          queryClient.invalidateQueries({ queryKey: ['drafts'] })
          
          // Сбрасываем флаг — изменения сохранены
          userHasEditedRef.current = false
          
          // Помечаем черновик как намеренно сохраненный, чтобы DraftRecoveryProvider не показывал панель
          try {
            const draftKeys = Object.keys(localStorage).filter(k => k.startsWith('draft_'))
            draftKeys.forEach(k => {
              // Устанавливаем флаг в sessionStorage перед очисткой localStorage
              sessionStorage.setItem(`draft_intentionally_saved_${k}`, 'true')
              localStorage.removeItem(k)
            })
          } catch (err) {
            logger.warn('[CreateArticlePage] Failed to clear localStorage:', err)
          }
          
          toast({
            title: t('draftRecovery.saved'),
            description: t('draftRecovery.savedDescription'),
          })
        } catch (error: any) {
          logger.error('[CreateArticlePage] Failed to save draft via Ctrl+S:', error)
          toast({
            title: t('draftRecovery.saveError'),
            description: error?.message || t('draftRecovery.saveErrorDescription'),
            variant: 'destructive',
          })
        }
      }
    }
    
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [blocks, difficulty, draftId, excerpt, queryClient, resolvePreviewUrl, t, tags, title, toast])
  
  // Обработчик: Удалить и выйти
  const handleExitDelete = useCallback(() => {
    skipSaveDraftOnUnmountRef.current = true // Не сохранять в localStorage при unmount
    // Очищаем localStorage - удаляем все ключи, начинающиеся с 'draft_'
    try {
      const draftKeys = Object.keys(localStorage).filter(k => k.startsWith('draft_'))
      draftKeys.forEach(k => {
        localStorage.removeItem(k)
      })
      logger.debug('[CreateArticlePage] Cleared localStorage drafts:', { count: draftKeys.length })
      
      // Устанавливаем флаг в sessionStorage, чтобы предотвратить восстановление данных при следующем заходе
      sessionStorage.setItem('draft_deleted', 'true')
    } catch (e) {
      logger.warn('[CreateArticlePage] Failed to clear localStorage:', e)
    }
    
    // Очищаем состояние формы
    setTitle('')
    setBlocks([])
    setExcerpt('')
    setTags([])
    setTagInput('')
    setDifficulty('intermediate')
    setOriginalImageUrl(null)
    setSelectedImageUrl(null)
    setCroppedImageUrl(null)
    setCroppedImageBlob(null)
    setExistingPreviewImageId(null)
    setDraftId(null)
    
    // Очищаем refs для изображений
    originalImageUrlRef.current = null
    selectedImageUrlRef.current = null
    croppedImageUrlRef.current = null
    
    setShowExitDialog(false)
    userHasEditedRef.current = false
    
    if (pendingNavigationUrl !== null) {
      allowNavigationRef.current = true
      if (typeof pendingNavigationUrl === 'number') {
        // Для кнопки Back всегда переходим на /community/articles (страницу статей)
        navigate('/community/articles')
      } else {
        navigate(pendingNavigationUrl)
      }
    }
  }, [navigate, pendingNavigationUrl])
  
  // Обработчик: Продолжить редактирование
  const handleExitContinue = useCallback(() => {
    setShowExitDialog(false)
    setPendingNavigationUrl(null)
  }, [])
  
  // Обработчик: Сохранить в черновик и выйти
  const handleExitSaveDraft = useCallback(async () => {
    // Закрываем диалог сразу, чтобы не мешать сохранению
    setShowExitDialog(false)
    try {
      const contentPayload = {
        format: 'blocknote',
        blocks: blocks
      }
      
      const difficultyMap: Record<string, 'easy' | 'medium' | 'hard'> = {
        beginner: 'easy',
        intermediate: 'medium',
        advanced: 'hard',
      }
      
      const draftTitle = (title || t('createArticle.untitledDraft')).trim()
      const finalDraftTitle = draftTitle.length < 10 ? draftTitle.padEnd(10, ' ') : draftTitle
      
      const draftPayload: any = {
        title: finalDraftTitle,
        content: contentPayload,
        excerpt: (excerpt || ' ').trim(),
        tags: tags,
        difficulty: difficultyMap[difficulty] || 'medium',
      }
      
      const previewImage = resolvePreviewUrl()
      if (previewImage) {
        draftPayload.previewImage = previewImage
        draftPayload.preview_image = previewImage
        draftPayload.cover_url = previewImage
      }
      
      // Сохраняем черновик
      if (draftId) {
        await updateDraft(draftId, draftPayload)
      } else {
        await createDraft(draftPayload)
      }
      
      queryClient.invalidateQueries({ queryKey: ['drafts'] })
      
      // Помечаем черновик как намеренно сохраненный, чтобы DraftRecoveryProvider не показывал панель
      try {
        const draftKeys = Object.keys(localStorage).filter(k => k.startsWith('draft_'))
        draftKeys.forEach(k => {
          // Устанавливаем флаг в sessionStorage перед очисткой localStorage
          sessionStorage.setItem(`draft_intentionally_saved_${k}`, 'true')
          localStorage.removeItem(k)
        })
      } catch (e) {
        logger.warn('[CreateArticlePage] Failed to clear localStorage:', e)
      }
      
      // Очищаем localStorage после сохранения
      try {
        const draftKeys = Object.keys(localStorage).filter(k => k.startsWith('draft_'))
        draftKeys.forEach(k => {
          sessionStorage.setItem(`draft_intentionally_saved_${k}`, 'true')
          localStorage.removeItem(k)
        })
      } catch (e) {
        logger.warn('[CreateArticlePage] Failed to clear localStorage:', e)
      }

      toast({
        title: t('draftRecovery.saved'),
        description: t('draftRecovery.savedDescription'),
      })
      
      setShowExitDialog(false)
      userHasEditedRef.current = false
      
      if (pendingNavigationUrl !== null) {
        allowNavigationRef.current = true
        if (typeof pendingNavigationUrl === 'number') {
          // Для кнопки Back всегда переходим на /community/articles (страницу статей)
          navigate('/community/articles')
        } else {
          navigate(pendingNavigationUrl)
        }
      }
    } catch (error: any) {
      logger.error('[CreateArticlePage] Failed to save draft:', error)
      toast({
        title: t('draftRecovery.saveError'),
        description: error?.message || t('draftRecovery.saveErrorDescription'),
        variant: 'destructive',
      })
    }
  }, [blocks, difficulty, draftId, excerpt, navigate, pendingNavigationUrl, queryClient, resolvePreviewUrl, t, tags, title, toast])
  
  // ============================================================================

  const uploadPreviewImageAsset = useCallback(async (): Promise<string | null> => {
    // Временно отключаем загрузку в наше хранилище
    if (!UPLOAD_PREVIEW_ENABLED) {
      // Возвращаем уже выбранный/установленный URL (включая внешний)
      return resolvePreviewUrl()
    }

    if (!croppedImageBlob) {
      return existingPreviewImageId ? String(existingPreviewImageId) : null
    }

    // Загружаем изображение в выбранное хранилище (Supabase Storage или Cloudflare R2)
    // Retry логика для отказоустойчивости
    let lastError: any = null
    const maxRetries = 3
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        logger.debug('[CreateArticlePage] Uploading preview image, attempt:', attempt)
        
        // Создаем File из Blob
        const file = new File([croppedImageBlob], `article-preview-${Date.now()}.jpg`, {
          type: croppedImageBlob.type || 'image/jpeg',
        })

        // Получаем ID статьи для удаления только превью этой статьи
        // Если редактируем существующую статью, используем её ID
        // Если создаём новую, используем draftId (если есть)
        const currentArticleId = editArticleIdRef.current || articleToEdit?.id || (draftId ? Number(draftId) : undefined);
        const result = await uploadImage(file, 'articles', undefined, currentArticleId)
        
        logger.debug('[CreateArticlePage] Preview image uploaded successfully:', { url: result.url })
        setExistingPreviewImageId(result.url)
        setCroppedImageBlob(null)
        return result.url
      } catch (error: any) {
        lastError = error
        logger.error(`[CreateArticlePage] Upload attempt ${attempt} failed:`, {
          error: error.message,
          code: error.code,
          status: error.response?.status,
          statusText: error.response?.statusText,
          response: error.response?.data,
          responseHeaders: error.response?.headers,
          requestUrl: error.config?.url,
          requestMethod: error.config?.method,
        })
        
        // Если это не сетевая ошибка или таймаут, не повторяем
        if (error.code !== 'ECONNABORTED' && error.code !== 'ERR_NETWORK' && error.response?.status !== 408) {
          logger.error('[CreateArticlePage] Non-retryable error, stopping retries')
          break
        }
        
        // Экспоненциальная задержка перед повтором
        if (attempt < maxRetries) {
          const delay = 1000 * attempt
          logger.debug(`[CreateArticlePage] Retrying after ${delay}ms...`)
          await new Promise(resolve => setTimeout(resolve, delay))
        }
      }
    }

    // Если все попытки не удались, выбрасываем последнюю ошибку
    throw lastError || new Error('Failed to upload image after multiple attempts')
  }, [croppedImageBlob, existingPreviewImageId, resolvePreviewUrl, editArticleIdRef, articleToEdit, draftId])

  const applyExternalImageUrl = useCallback(() => {
    const url = externalImageUrl.trim()
    if (!url.startsWith('http')) {
      toast({
        title: t('common.error') || 'Ошибка',
        description: t('createArticle.invalidImageUrl') || 'Укажите корректную ссылку (http/https)',
        variant: 'destructive',
      })
      return
    }
    setOriginalImageUrl(url)
    setSelectedImageUrl(url)
    setCroppedImageUrl(url)
    setCroppedImageBlob(null)
    setExistingPreviewImageId(url)
    setIsExternalImageDialogOpen(false)
  }, [externalImageUrl, toast, t])

  const handleAddTag = () => {
    const trimmedTag = tagInput.trim()
    if (!trimmedTag) return
    
    // Проверяем лимит количества тегов
    if (tags.length >= MAX_TAGS) {
      toast({
        title: t('createArticle.maxTagsReached') || 'Maximum tags reached',
        description: t('createArticle.maxTagsReachedDescription', { max: MAX_TAGS }) || `You can add up to ${MAX_TAGS} tags`,
        variant: 'destructive',
      })
      return
    }
    
    if (!tags.includes(trimmedTag)) {
      // Ограничиваем длину тега
      const limitedTag = trimmedTag.slice(0, TAG_MAX_LENGTH)
      if (limitedTag.length < trimmedTag.length) {
        toast({
          title: t('createArticle.tagTooLong') || 'Tag too long',
          description: t('createArticle.tagTooLongDescription', { max: TAG_MAX_LENGTH }) || `Tag must be no more than ${TAG_MAX_LENGTH} characters`,
          variant: 'destructive',
        })
      }
      setTags([...tags, limitedTag])
      setTagInput('')
      userHasEditedRef.current = true
    }
  }

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove))
    userHasEditedRef.current = true
  }

  // Auto-resize textarea for excerpt
  const adjustTextareaHeight = useCallback(() => {
    const textarea = excerptTextareaRef.current
    if (textarea) {
      textarea.style.height = 'auto'
      textarea.style.height = `${textarea.scrollHeight}px`
    }
  }, [])

  useEffect(() => {
    adjustTextareaHeight()
  }, [excerpt, adjustTextareaHeight])

  // Загрузка статьи для редактирования
  useEffect(() => {
    const targetEditId = editArticleIdRef.current
    if (targetEditId && user && !isLoadingArticle && !articleToEdit) {
      setIsLoadingArticle(true)
      getArticle(targetEditId)
        .then(async (article) => {
          if (article) {
            // Проверяем, что пользователь является автором статьи (сравниваем по id/uuid/username)
            const userIdStr = user?.id ? String(user.id) : null
            const authorIdStr = article.author?.id ? String(article.author.id) : null
            const isAuthor =
              (userIdStr && authorIdStr && userIdStr === authorIdStr) ||
              (article.author?.uuid && userIdStr && String(article.author.uuid) === userIdStr) ||
              (article.author?.username && user.nickname && article.author.username === user.nickname)

            if (!isAuthor) {
              toast({
                title: t('createArticle.editNotAuthorized') || 'Not authorized',
                description: t('createArticle.editNotAuthorizedDescription') || 'You can only edit your own articles',
                variant: 'destructive',
              })
              navigate('/community/articles')
              return
            }
            
            setArticleToEdit(article)
            setTitle(article.title)
            setExcerpt(article.excerpt || '')
            
            // Преобразуем теги из JSON или массива
            if (article.tags) {
              if (Array.isArray(article.tags)) {
                setTags(article.tags)
              } else if (typeof article.tags === 'string') {
                try {
                  const parsed = JSON.parse(article.tags)
                  setTags(Array.isArray(parsed) ? parsed : [])
                } catch {
                  setTags([])
                }
              } else {
                setTags([])
              }
            }
            
            // Преобразуем difficulty из backend формата в frontend
            const difficultyMap: Record<string, 'beginner' | 'intermediate' | 'advanced'> = {
              easy: 'beginner',
              medium: 'intermediate',
              hard: 'advanced',
            }
            if (article.difficulty && difficultyMap[article.difficulty]) {
              setDifficulty(difficultyMap[article.difficulty])
            }
            
            // Устанавливаем превью изображение
            if (article.previewImage) {
              setExistingPreviewImageId(article.previewImage)
              setOriginalImageUrl(article.previewImage)
              setSelectedImageUrl(article.previewImage)
              originalImageUrlRef.current = article.previewImage
              selectedImageUrlRef.current = article.previewImage
            }
            
            // Преобразуем контент в формат BlockNote
            if (article.blockNoteBlocks) {
              setBlocks(article.blockNoteBlocks)
            } else if (article.content) {
              try {
                let raw = article.content
                if (typeof raw === 'string') {
                    try {
                      const parsed = JSON.parse(raw)
                    raw = parsed
                    } catch {
                    // Если не парсится, возможно это HTML. Пока игнорируем или создаем блок с текстом.
                  }
                }
                
                // Проверяем формат Slate
                if (Array.isArray(raw)) {
                   setBlocks(slateToBlockNote(raw))
                }
              } catch (error) {
                logger.error('[CreateArticlePage] Failed to parse article content:', error)
                setBlocks([])
              }
            }
            
            logger.debug('[CreateArticlePage] Article loaded for editing:', { articleId: article.id })
          } else {
            toast({
              title: t('createArticle.articleNotFound') || 'Article not found',
              description: t('createArticle.articleNotFoundDescription') || 'The article you are trying to edit does not exist',
              variant: 'destructive',
            })
            navigate('/community/articles')
          }
        })
        .catch((error) => {
          logger.error('[CreateArticlePage] Failed to load article for editing:', error)
          toast({
            title: t('createArticle.loadError') || 'Error loading article',
            description: t('createArticle.loadErrorDescription') || 'Failed to load article for editing',
            variant: 'destructive',
          })
          navigate('/community/articles')
        })
        .finally(() => {
          setIsLoadingArticle(false)
        })
    }
  }, [editArticleIdRef, user, isLoadingArticle, articleToEdit, navigate, toast, t])

  // Reset agreement when leaving details step (step 1)
  useEffect(() => {
    if (currentStep !== 1) {
      setAgreedToTerms(false)
    }
  }, [currentStep])

  // Автоматическое сохранение черновика при изменении контента (debounced)
  useEffect(() => {
    // Очищаем предыдущий таймаут
    if (autoSaveTimeout) {
      clearTimeout(autoSaveTimeout)
    }

    // Не сохраняем если:
    // - Пользователь не авторизован
    // - Нет контента (ни заголовка, ни текста)
    // - Идет загрузка черновика
    // - Идет сохранение черновика
    // Не сохраняем, если:
    // 1. Пользователь не авторизован
    // 2. Нет контента
    // 3. Идет загрузка черновика
    // 4. Уже идет сохранение (чтобы избежать дубликатов)
    // 5. Идет размонтирование компонента
    if (!user || (title.trim().length === 0 && blocks.length === 0) || isLoadingDraft || isSavingDraft || isUnmountingRef.current) {
      return
    }

    // Сначала сохраняем в localStorage сразу (для быстрого восстановления)
    // Это делается независимо от сохранения на бэкенд
    try {
      const currentTitle = title
      const currentBlocks = blocks
      const currentExcerpt = excerpt
      const currentTags = tags
      const currentDifficulty = difficulty
      const currentDraftId = draftId
      
      const hasContent = currentTitle.trim() || currentBlocks.length > 0 || currentExcerpt.trim()
      if (hasContent) {
        const previewImage = resolvePreviewUrl()
        const localStorageKey = `draft_${currentDraftId || 'new'}`
        const localStorageData = {
          title: currentTitle,
          excerpt: currentExcerpt,
          tags: currentTags,
          difficulty: currentDifficulty,
          previewImage: previewImage || undefined,
          contentBlocks: currentBlocks,
          format: 'blocknote',
          draftId: currentDraftId,
          savedAt: new Date().toISOString(),
        }
        localStorage.setItem(localStorageKey, JSON.stringify(localStorageData))
        logger.debug('[CreateArticlePage] Auto-saved to localStorage:', { key: localStorageKey })
      }
    } catch (localStorageError) {
      logger.warn('[CreateArticlePage] Failed to auto-save to localStorage:', localStorageError)
    }

    // Устанавливаем новый таймаут для автоматического сохранения на бэкенд (через 3 секунды после последнего изменения)
    const timeout = setTimeout(async () => {
      // Проверяем cooldown для предотвращения спама
      const now = Date.now()
      const timeSinceLastSave = now - lastDraftSaveTime
      if (timeSinceLastSave < DRAFT_SAVE_COOLDOWN) {
        logger.debug('[CreateArticlePage] Auto-save skipped due to cooldown:', {
          timeSinceLastSave,
          cooldown: DRAFT_SAVE_COOLDOWN,
        })
        return
      }
      
      try {
        // Получаем актуальные значения из refs и state
        const currentTitle = title
        const currentBlocks = blocks
        const currentExcerpt = excerpt
        const currentTags = tags
        const currentDifficulty = difficulty
        const currentPreviewImage = resolvePreviewUrl()
        const currentDraftId = draftId

        // Функция для преобразования difficulty из frontend в backend формат
        const mapDifficultyToBackend = (diff: 'beginner' | 'intermediate' | 'advanced'): 'easy' | 'medium' | 'hard' => {
          const mapping: Record<'beginner' | 'intermediate' | 'advanced', 'easy' | 'medium' | 'hard'> = {
            beginner: 'easy',
            intermediate: 'medium',
            advanced: 'hard',
          };
          return mapping[diff] || 'medium';
        };

        const draftTitle = currentTitle.trim() || t('createArticle.untitledDraft');
        const finalDraftTitle = draftTitle.length < 10 ? draftTitle.padEnd(10, ' ') : draftTitle;
        
        const contentPayload = {
            format: 'blocknote',
            blocks: currentBlocks
        }
        
        const draftData: any = {
          title: finalDraftTitle,
          content: contentPayload,
          excerpt: currentExcerpt.trim() || ' ', // Используем пробел вместо null для черновиков
          tags: currentTags,
          difficulty: mapDifficultyToBackend(currentDifficulty),
        }

        // Добавляем previewImage только если он есть
        if (currentPreviewImage) {
          draftData.previewImage = currentPreviewImage
          draftData.preview_image = currentPreviewImage // snake_case
          draftData.cover_url = currentPreviewImage // полное имя поля в базе
        }

        // ВАЖНО: Сначала сохраняем в localStorage для быстрого восстановления при потере соединения
        // Это делается ВСЕГДА, даже если не будет сохранения на бэкенд
        const localStorageKey = `draft_${currentDraftId || 'new'}`
        try {
          const localStorageData = {
            title: currentTitle,
            excerpt: currentExcerpt,
            tags: currentTags,
            difficulty: currentDifficulty,
            previewImage: currentPreviewImage || undefined,
            contentBlocks: currentBlocks,
            format: 'blocknote',
            draftId: currentDraftId,
            savedAt: new Date().toISOString(),
          }
          localStorage.setItem(localStorageKey, JSON.stringify(localStorageData))
          logger.debug('[CreateArticlePage] Saved draft to localStorage (auto-save):', { key: localStorageKey })
        } catch (localStorageError) {
          logger.warn('[CreateArticlePage] Failed to save draft to localStorage:', localStorageError)
          // Продолжаем сохранение на бэкенд даже если localStorage не работает
        }

        // Затем сохраняем черновик на бэкенд (если не идет размонтирование)
        // НЕ создаем новый черновик, если уже идет размонтирование
        if (isUnmountingRef.current) {
          logger.debug('[CreateArticlePage] Skipping backend save on unmount during auto-save')
          return
        }
        
        let saved: Article
        if (currentDraftId) {
          try {
            // Пытаемся обновить существующий черновик
            saved = await updateDraft(currentDraftId, draftData)
            logger.debug('[CreateArticlePage] Updated existing draft:', { id: saved.id })
          } catch (error: any) {
            // Если черновик не найден, проверяем существование перед созданием нового
            if (error?.message?.includes('Draft not found') || error?.message?.includes('not found')) {
              logger.warn('[CreateArticlePage] Draft not found, checking for existing drafts before creating new one:', { currentDraftId })
              
              // Проверяем, нет ли уже черновика с таким же содержимым
              try {
                const { getDrafts } = await import('@/api/drafts')
                const existingDrafts = await getDrafts(0, 10)
                
                // Ищем черновик с таким же заголовком и автором
                const similarDraft = existingDrafts.find(d => 
                  d.title.trim() === finalDraftTitle.trim() && 
                  d.author.id === user.id
                )
                
                if (similarDraft) {
                  logger.debug('[CreateArticlePage] Found similar draft, updating it instead:', { id: similarDraft.id })
                  saved = await updateDraft(similarDraft.id, draftData)
                  setDraftId(saved.id)
                } else {
                  // Создаем новый только если нет похожего
                  logger.warn('[CreateArticlePage] Creating new draft after not found:', { currentDraftId })
                  saved = await createDraft(draftData)
                  setDraftId(saved.id)
                }
              } catch (checkError) {
                // Если проверка не удалась, создаем новый
                logger.warn('[CreateArticlePage] Failed to check existing drafts, creating new one:', checkError)
                saved = await createDraft(draftData)
                setDraftId(saved.id)
              }
              
              // Обновляем localStorage с новым ID
              try {
                const newLocalStorageKey = `draft_${saved.id}`
                const oldKey = `draft_${currentDraftId}`
                const oldData = localStorage.getItem(oldKey)
                if (oldData) {
                  const parsedData = JSON.parse(oldData)
                  parsedData.draftId = saved.id
                  localStorage.setItem(newLocalStorageKey, JSON.stringify(parsedData))
                  localStorage.removeItem(oldKey)
                }
              } catch (localStorageError) {
                logger.warn('[CreateArticlePage] Failed to update localStorage after draft recreation:', localStorageError)
              }
            } else {
              throw error
            }
          }
        } else {
          // Если нет draftId, проверяем существование похожего черновика перед созданием
          try {
            const { getDrafts } = await import('@/api/drafts')
            const existingDrafts = await getDrafts(0, 10)
            
            // Ищем черновик с таким же заголовком и автором
            const similarDraft = existingDrafts.find(d => 
              d.title.trim() === finalDraftTitle.trim() && 
              d.author.id === user.id &&
              // Проверяем, что это действительно похожий черновик (недавно обновленный)
              (d.updatedAt ? new Date(d.updatedAt).getTime() > Date.now() - 60000 : false) // В течение последней минуты
            )
            
            if (similarDraft) {
              logger.debug('[CreateArticlePage] Found similar draft, updating it instead of creating new:', { id: similarDraft.id })
              saved = await updateDraft(similarDraft.id, draftData)
              setDraftId(saved.id)
            } else {
              // Создаем новый только если нет похожего
              logger.debug('[CreateArticlePage] Creating new draft (no similar found)')
              saved = await createDraft(draftData)
              setDraftId(saved.id)
            }
          } catch (checkError) {
            // Если проверка не удалась, создаем новый
            logger.warn('[CreateArticlePage] Failed to check existing drafts, creating new one:', checkError)
            saved = await createDraft(draftData)
            setDraftId(saved.id)
          }
        }

        setDraftId(saved.id)
        setLastDraftSaveTime(Date.now())
        
        // Обновляем localStorage с актуальным ID
        if (saved.id) {
          try {
            const newLocalStorageKey = `draft_${saved.id}`
            const oldKey = currentDraftId ? `draft_${currentDraftId}` : localStorageKey
            const oldData = localStorage.getItem(oldKey)
            if (oldData) {
              const parsedData = JSON.parse(oldData)
              parsedData.draftId = saved.id
              localStorage.setItem(newLocalStorageKey, JSON.stringify(parsedData))
              if (oldKey !== newLocalStorageKey) {
                localStorage.removeItem(oldKey) // Удаляем старый ключ
              }
            }
          } catch (error) {
            logger.warn('[CreateArticlePage] Failed to update localStorage key:', error)
          }
        }
        
        // Обновляем URL в query params
        const nextParams = new URLSearchParams(searchParams)
        nextParams.set('draft', saved.id)
        setSearchParams(nextParams, { replace: true })
        loadedDraftIdRef.current = String(saved.id)

        // Инвалидируем кэш черновиков, чтобы они сразу появились в списке
        queryClient.invalidateQueries({ queryKey: ['drafts'] })

        logger.debug('[CreateArticlePage] Auto-saved draft:', { id: saved.id })
      } catch (error: any) {
        logger.error('[CreateArticlePage] Failed to auto-save draft:', error)
        // Если черновик не найден, пытаемся создать новый (только для автосохранения)
        // НЕ создаем новый черновик, если уже идет размонтирование
        if ((error?.message?.includes('Draft not found') || error?.message?.includes('not found')) && !isUnmountingRef.current) {
          try {
            logger.warn('[CreateArticlePage] Draft not found in auto-save, creating new one')
            // Пересоздаем данные для сохранения из текущего state
            const retryTitle = title
            const retryBlocks = blocks
            const retryExcerpt = excerpt
            const retryTags = tags
            const retryDifficulty = difficulty
            const retryPreviewImage = resolvePreviewUrl()
            
            const mapDifficultyToBackend = (diff: 'beginner' | 'intermediate' | 'advanced'): 'easy' | 'medium' | 'hard' => {
              const mapping: Record<'beginner' | 'intermediate' | 'advanced', 'easy' | 'medium' | 'hard'> = {
                beginner: 'easy',
                intermediate: 'medium',
                advanced: 'hard',
              };
              return mapping[diff] || 'medium';
            };
            
            const retryDraftTitle = retryTitle.trim() || t('createArticle.untitledDraft');
            const retryFinalDraftTitle = retryDraftTitle.length < 10 ? retryDraftTitle.padEnd(10, ' ') : retryDraftTitle;
            
            const retryContentPayload = {
                format: 'blocknote',
                blocks: retryBlocks
            }
            
            const retryDraftData: any = {
              title: retryFinalDraftTitle,
              content: retryContentPayload,
              excerpt: retryExcerpt.trim() || ' ',
              tags: retryTags,
              difficulty: mapDifficultyToBackend(retryDifficulty),
            }
            
            if (retryPreviewImage) {
              retryDraftData.previewImage = retryPreviewImage
              retryDraftData.preview_image = retryPreviewImage
              retryDraftData.cover_url = retryPreviewImage
            }
            
            const newDraft = await createDraft(retryDraftData)
            setDraftId(newDraft.id)
            setLastDraftSaveTime(Date.now())
            // Обновляем localStorage с новым ID
            try {
              const newLocalStorageKey = `draft_${newDraft.id}`
              const oldKey = `draft_${retryDraftId || 'new'}`
              const oldData = localStorage.getItem(oldKey)
              if (oldData) {
                const parsedData = JSON.parse(oldData)
                parsedData.draftId = newDraft.id
                localStorage.setItem(newLocalStorageKey, JSON.stringify(parsedData))
                if (oldKey !== newLocalStorageKey) {
                  localStorage.removeItem(oldKey)
                }
              }
            } catch (localStorageError) {
              logger.warn('[CreateArticlePage] Failed to update localStorage after auto-save draft recreation:', localStorageError)
            }
            logger.debug('[CreateArticlePage] Auto-saved new draft after recreation:', { id: newDraft.id })
          } catch (createError) {
            logger.error('[CreateArticlePage] Failed to create new draft in auto-save:', createError)
          }
        }
        // Не показываем toast при ошибке автосохранения, чтобы не раздражать пользователя
      }
    }, 3000) // 3 секунды задержка

    setAutoSaveTimeout(timeout)

    // Очищаем таймаут при размонтировании
    return () => {
      if (timeout) {
        clearTimeout(timeout)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, blocks, excerpt, tags, difficulty, existingPreviewImageId, draftId, user, isLoadingDraft, isSavingDraft])


  const estimateReadTime = (blocks: Block[]) => {
    const text = getPlainTextFromBlocks(blocks)
    const wordsPerMinute = 200
    const words = text.split(/\s+/).length
    return Math.ceil(words / wordsPerMinute) || 1
  }

  const handleSaveDraft = async () => {
    // Закрываем диалог выхода сразу, чтобы он не мешал сохранению
    setShowExitDialog(false)
    
    const currentUser = useAuthStore.getState().user

    if (!currentUser) {
      toast({
        title: t('createArticle.authRequired'),
        description: t('createArticle.authRequiredToSave'),
        variant: 'destructive',
      })
      navigate('/auth')
      return
    }

    // Проверяем cooldown для предотвращения спама
    const now = Date.now()
    const timeSinceLastSave = now - lastDraftSaveTime
    if (timeSinceLastSave < DRAFT_SAVE_COOLDOWN) {
      const remainingTime = Math.ceil((DRAFT_SAVE_COOLDOWN - timeSinceLastSave) / 1000)
      toast({
        title: t('createArticle.saveCooldown') || 'Please wait',
        description: t('createArticle.saveCooldownDescription', { seconds: remainingTime }) || `Please wait ${remainingTime} second(s) before saving again`,
        variant: 'destructive',
      })
      return
    }

    const hasTitle = Boolean(title.trim())
    const plainText = getPlainTextFromBlocks(blocks)
    const hasBody = plainText.length > 0
    const hasExcerpt = Boolean(excerpt.trim())

    if (!hasTitle && !hasBody) {
      toast({
        title: t('createArticle.addContentFirst'),
        description: t('createArticle.addContentFirstDescription'),
        variant: 'destructive',
      })
      return
    }

    if (!hasExcerpt) {
      toast({
        title: t('createArticle.excerptRequired') || 'Excerpt required',
        description: t('createArticle.excerptRequiredDescription') || 'Please add a description for your article',
        variant: 'destructive',
      })
      return
    }

    setIsSavingDraft(true)

    try {
      let previewImageUrl: string | null = null

      try {
        previewImageUrl = await uploadPreviewImageAsset()
        logger.debug('[CreateArticlePage] Preview image uploaded for draft:', { previewImageUrl })
      } catch (error) {
        logger.error('[CreateArticlePage] Preview upload failed, continuing without image:', error)
        // Продолжаем сохранение черновика даже если загрузка изображения не удалась
        // Используем existingPreviewImageId если есть
        previewImageUrl = resolvePreviewUrl()
        toast({
          title: t('createArticle.imageUploadFailed'),
          description: t('createArticle.imageUploadFailedDescription'),
          variant: 'destructive',
        })
        // НЕ прерываем сохранение - продолжаем без изображения
      }

      // Функция для преобразования difficulty из frontend в backend формат
      const mapDifficultyToBackend = (diff: 'beginner' | 'intermediate' | 'advanced'): 'easy' | 'medium' | 'hard' => {
        const mapping: Record<'beginner' | 'intermediate' | 'advanced', 'easy' | 'medium' | 'hard'> = {
          beginner: 'easy',
          intermediate: 'medium',
          advanced: 'hard',
        };
        return mapping[diff] || 'medium';
      };

      // Формируем данные для сохранения (не передаем previewImage, если его нет)
      // Для черновиков используем дефолтные значения если поля пустые, чтобы избежать ошибок валидации
      const draftTitle = title.trim() || t('createArticle.untitledDraft');
      // Убеждаемся, что title имеет минимум 10 символов для черновика (если меньше, добавляем пробелы)
      const finalDraftTitle = draftTitle.length < 10 ? draftTitle.padEnd(10, ' ') : draftTitle;
      
      const contentPayload = {
        format: 'blocknote',
        blocks: blocks
      }
      
      const draftData: any = {
        title: finalDraftTitle,
        content: contentPayload,
        excerpt: excerpt.trim() || ' ', // Используем пробел вместо null для черновиков
        tags,
        difficulty: mapDifficultyToBackend(difficulty),
      }

      // Добавляем previewImage только если он есть
      if (previewImageUrl) {
        draftData.previewImage = previewImageUrl
        draftData.preview_image = previewImageUrl // snake_case для бэка
        draftData.cover_url = previewImageUrl // явное поле в таблице
      }

      let saved: Article
      if (draftId) {
        try {
          // Пытаемся обновить существующий черновик
          saved = await updateDraft(draftId, draftData)
          logger.debug('[CreateArticlePage] Updated existing draft (manual save):', { id: saved.id })
        } catch (error: any) {
          // Если черновик не найден, проверяем существование похожего перед созданием
          if (error?.message?.includes('Draft not found') || error?.message?.includes('not found')) {
            logger.warn('[CreateArticlePage] Draft not found, checking for existing drafts before creating:', { draftId })
            
            try {
              const { getDrafts } = await import('@/api/drafts')
              const existingDrafts = await getDrafts(0, 10)
              
              // Ищем черновик с таким же заголовком и автором
              const similarDraft = existingDrafts.find(d => 
                d.title.trim() === finalDraftTitle.trim() && 
                d.author.id === currentUser.id
              )
              
              if (similarDraft) {
                logger.debug('[CreateArticlePage] Found similar draft, updating it instead:', { id: similarDraft.id })
                saved = await updateDraft(similarDraft.id, draftData)
                setDraftId(saved.id)
              } else {
                // Создаем новый только если нет похожего
                logger.warn('[CreateArticlePage] Creating new draft after not found:', { draftId })
                saved = await createDraft(draftData)
                setDraftId(saved.id)
              }
            } catch (checkError) {
              // Если проверка не удалась, создаем новый
              logger.warn('[CreateArticlePage] Failed to check existing drafts, creating new one:', checkError)
              saved = await createDraft(draftData)
              setDraftId(saved.id)
            }
          } else {
            throw error
          }
        }
      } else {
        // Если нет draftId, проверяем существование похожего черновика перед созданием
        try {
          const { getDrafts } = await import('@/api/drafts')
          const existingDrafts = await getDrafts(0, 10)
          
          // Ищем черновик с таким же заголовком и автором
          const similarDraft = existingDrafts.find(d => 
            d.title.trim() === finalDraftTitle.trim() && 
            d.author.id === currentUser.id
          )
          
          if (similarDraft) {
            logger.debug('[CreateArticlePage] Found similar draft, updating it instead of creating new (manual save):', { id: similarDraft.id })
            saved = await updateDraft(similarDraft.id, draftData)
            setDraftId(saved.id)
          } else {
            // Создаем новый только если нет похожего
            logger.debug('[CreateArticlePage] Creating new draft (no similar found, manual save)')
            saved = await createDraft(draftData)
            setDraftId(saved.id)
          }
        } catch (checkError) {
          // Если проверка не удалась, создаем новый
          logger.warn('[CreateArticlePage] Failed to check existing drafts, creating new one (manual save):', checkError)
          saved = await createDraft(draftData)
          setDraftId(saved.id)
        }
      }

      setDraftId(saved.id)
      setLastDraftSaveTime(Date.now())
      // Сохраняем URL изображения (теперь это строка, а не ID)
      setExistingPreviewImageId(saved.previewImage || null)
      if (saved.previewImage) {
        setCroppedImageUrl(saved.previewImage)
        croppedImageUrlRef.current = saved.previewImage
      }

      const nextParams = new URLSearchParams(searchParams)
      nextParams.set('draft', saved.id)
      setSearchParams(nextParams, { replace: true })
      loadedDraftIdRef.current = String(saved.id)

      // Инвалидируем кэш черновиков, чтобы они сразу появились в списке
      queryClient.invalidateQueries({ queryKey: ['drafts'] })

      // Помечаем черновик как намеренно сохраненный, чтобы DraftRecoveryProvider не показывал плашку
      try {
        const draftKeys = Object.keys(localStorage).filter(k => k.startsWith('draft_'))
        draftKeys.forEach(k => {
          sessionStorage.setItem(`draft_intentionally_saved_${k}`, 'true')
        })
        // Очищаем localStorage после сохранения в базу
        draftKeys.forEach(k => {
          localStorage.removeItem(k)
        })
      } catch (e) {
        logger.warn('[CreateArticlePage] Failed to set intentionally saved flag:', e)
      }

      // Сбрасываем флаг редактирования - это предотвратит показ диалога при навигации
      userHasEditedRef.current = false

      toast({
        title: t('createArticle.draftSaved'),
        description: t('createArticle.draftSavedDescription'),
      })
    } catch (error: unknown) {
      logger.error('Failed to save draft', error)
      const message =
        typeof error === 'object' && error && 'response' in error
          ? (error as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message
          : error instanceof Error
            ? error.message
            : undefined
      toast({
        title: t('createArticle.unableToSaveDraft'),
        description: message || t('createArticle.unableToSaveDraftDescription'),
        variant: 'destructive',
      })
    } finally {
      setIsSavingDraft(false)
    }
  }

  const resetPreviewImage = useCallback(() => {
    const revokeIfObjectUrl = (url: string | null) => {
      if (url && url.startsWith('blob:')) {
        URL.revokeObjectURL(url)
      }
    }

    if (selectedImageUrl && selectedImageUrl !== originalImageUrl) {
      revokeIfObjectUrl(selectedImageUrl)
    }
    if (originalImageUrl) {
      revokeIfObjectUrl(originalImageUrl)
    }
    if (croppedImageUrl) {
      revokeIfObjectUrl(croppedImageUrl)
    }
    setOriginalImageUrl(null)
    setSelectedImageUrl(null)
    setCroppedImageUrl(null)
    setCroppedImageBlob(null)
    setCrop({ x: 0, y: 0 })
    setZoom(1)
    setCroppedAreaPixels(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
    setIsCropDialogOpen(false)
    setIsProcessingImage(false)
    setExistingPreviewImageId(null)
  }, [croppedImageUrl, originalImageUrl, selectedImageUrl])

  const handleImageSelection = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      toast({
        title: t('createArticle.unsupportedFile'),
        description: t('createArticle.unsupportedFileDescription'),
        variant: 'destructive',
      })
      return
    }

    // Валидация размера файла (2 МБ)
    if (file.size > MAX_IMAGE_SIZE) {
      toast({
        title: t('createArticle.fileTooLarge') || 'File too large',
        description: t('createArticle.fileTooLargeDescription') || `Maximum file size is 2 MB. Your file is ${(file.size / 1024 / 1024).toFixed(2)} MB.`,
        variant: 'destructive',
      })
      event.target.value = ''
      return
    }

    // Не вызываем resetPreviewImage() — он ставит setIsCropDialogOpen(false) и в батче может «побеждать».
    // Освобождаем старые blob-URL вручную, затем ставим новый URL и открываем диалог обрезки.
    const revokeIfBlob = (url: string | null) => {
      if (url && url.startsWith('blob:')) URL.revokeObjectURL(url)
    }
    revokeIfBlob(originalImageUrl)
    revokeIfBlob(selectedImageUrl)
    revokeIfBlob(croppedImageUrl)

    const url = URL.createObjectURL(file)
    setCroppedImageUrl(null)
    setCroppedImageBlob(null)
    setExistingPreviewImageId(null)
    setOriginalImageUrl(url)
    setSelectedImageUrl(url)
    setCrop({ x: 0, y: 0 })
    setZoom(1)
    setCroppedAreaPixels(null)
    userHasEditedRef.current = true
    event.target.value = ''
    // Открываем диалог в следующем кадре, чтобы state (originalImageUrl/selectedImageUrl) успел закоммититься и диалог получил imageUrl
    requestAnimationFrame(() => setIsCropDialogOpen(true))
  }

  const onCropComplete = useCallback((_croppedArea: Area, croppedPixels: Area) => {
    setCroppedAreaPixels(croppedPixels)
  }, [])

  const handleConfirmCrop = useCallback(async () => {
    const sourceUrl = selectedImageUrl ?? originalImageUrl
    if (!sourceUrl || !croppedAreaPixels) {
      return
    }

    try {
      setIsProcessingImage(true)
      const blob = await createCroppedImageBlob(sourceUrl, croppedAreaPixels)
      if (croppedImageUrl) {
        URL.revokeObjectURL(croppedImageUrl)
      }
      const objectUrl = URL.createObjectURL(blob)
      setCroppedImageBlob(blob)
      setCroppedImageUrl(objectUrl)
      setIsCropDialogOpen(false)
      setSelectedImageUrl(null)
      setCrop({ x: 0, y: 0 })
      setZoom(1)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    } catch (error) {
      logger.error('Failed to crop image', error)
      toast({
        title: t('createArticle.imageProcessingFailed'),
        description: t('createArticle.imageProcessingFailedDescription'),
        variant: 'destructive',
      })
    } finally {
      setIsProcessingImage(false)
    }
  }, [croppedAreaPixels, croppedImageUrl, originalImageUrl, selectedImageUrl, toast])

  const handleCancelCrop = useCallback(() => {
    setIsCropDialogOpen(false)
    setIsProcessingImage(false)
    if (!croppedImageUrl && originalImageUrl) {
      if (originalImageUrl.startsWith('blob:')) {
        URL.revokeObjectURL(originalImageUrl)
      }
      setOriginalImageUrl(null)
      setCroppedImageBlob(null)
    }
    if (selectedImageUrl && selectedImageUrl !== originalImageUrl) {
      if (selectedImageUrl.startsWith('blob:')) {
        URL.revokeObjectURL(selectedImageUrl)
      }
    }
    setSelectedImageUrl(null)
    setCrop({ x: 0, y: 0 })
    setZoom(1)
    setCroppedAreaPixels(null)
    if (!croppedImageBlob && !croppedImageUrl && fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }, [croppedImageBlob, croppedImageUrl, originalImageUrl, selectedImageUrl])

  const handleAdjustCrop = useCallback(() => {
    if (!originalImageUrl) return
    setSelectedImageUrl(originalImageUrl)
    setCrop({ x: 0, y: 0 })
    setZoom(1)
    setCroppedAreaPixels(null)
    setIsCropDialogOpen(true)
  }, [originalImageUrl])

  useEffect(() => {
    if (!draftIdFromQuery) {
      loadedDraftIdRef.current = null
      return
    }

    // Если этот черновик уже загружен, не загружаем снова
    if (loadedDraftIdRef.current === draftIdFromQuery) {
      logger.debug('[CreateArticlePage] Draft already loaded, skipping:', { draftId: draftIdFromQuery })
      return
    }

    let cancelled = false

    const loadDraft = async () => {
      setIsLoadingDraft(true)
      try {
        logger.debug('[CreateArticlePage] Loading draft from database:', { draftId: draftIdFromQuery })
        const draft = await getDraft(draftIdFromQuery)
        if (cancelled || !draft) {
          logger.warn('[CreateArticlePage] Draft not found or cancelled:', { draftId: draftIdFromQuery, draft })
          return
        }

        logger.debug('[CreateArticlePage] Draft loaded successfully, populating fields:', { 
          draftId: draft.id,
          hasTitle: !!draft.title,
          hasContent: !!draft.content,
          hasContentJSON: !!draft.contentJSON
        })

        loadedDraftIdRef.current = draftIdFromQuery
        setDraftId(draft.id)
        setTitle(draft.title ?? '')
        
        // Load draft content into BlockNote blocks
        if (draft.content) {
          try {
            const rawContent = typeof draft.content === 'string' ? JSON.parse(draft.content) : draft.content
            
            // Check if already in BlockNote format
            if (rawContent && rawContent.format === 'blocknote' && Array.isArray(rawContent.blocks)) {
              logger.debug('[CreateArticlePage] Draft content is BlockNote format')
              setBlocks(rawContent.blocks)
            } else if (Array.isArray(rawContent)) {
              // Legacy Slate format — convert
              logger.debug('[CreateArticlePage] Converting Slate draft content to BlockNote')
              setBlocks(slateToBlockNote(rawContent))
          } else {
              logger.debug('[CreateArticlePage] Unknown draft content format, using empty blocks')
              setBlocks([])
            }
            } catch (e) {
            logger.warn('[CreateArticlePage] Failed to parse draft content:', e)
            setBlocks([])
          }
        } else if (draft.contentJSON) {
          // Legacy contentJSON field — try to convert
          try {
            const jsonContent = typeof draft.contentJSON === 'string' ? JSON.parse(draft.contentJSON) : draft.contentJSON
            if (Array.isArray(jsonContent)) {
              setBlocks(slateToBlockNote(jsonContent))
            } else if (jsonContent?.format === 'blocknote' && Array.isArray(jsonContent.blocks)) {
              setBlocks(jsonContent.blocks)
            } else {
              setBlocks([])
            }
          } catch (e) {
            logger.warn('[CreateArticlePage] Failed to parse draft contentJSON:', e)
            setBlocks([])
          }
        } else {
          logger.debug('[CreateArticlePage] No content found, clearing fields')
          setBlocks([])
        }
        
        setExcerpt(draft.excerpt ?? '')
        setTags(draft.tags ?? [])
        const nextDifficulty =
          draft.difficulty && ['beginner', 'intermediate', 'advanced'].includes(draft.difficulty)
            ? (draft.difficulty as typeof difficulty)
            : 'intermediate'
        setDifficulty(nextDifficulty)
        setExistingPreviewImageId(draft.previewImage || null)
        setCroppedImageBlob(null)
        setCroppedAreaPixels(null)
        if (draft.previewImage) {
          setOriginalImageUrl(draft.previewImage)
          setSelectedImageUrl(draft.previewImage)
          setCroppedImageUrl(draft.previewImage)
          croppedImageUrlRef.current = draft.previewImage
        } else {
          setOriginalImageUrl(null)
          setSelectedImageUrl(null)
          setCroppedImageUrl(null)
        }
        
        logger.debug('[CreateArticlePage] Draft fields populated successfully')
      } catch (error) {
        logger.error('[CreateArticlePage] Failed to load draft:', error)
        if (!cancelled) {
          toast({
            title: t('createArticle.unableToLoadDraft'),
            description: t('createArticle.unableToLoadDraftDescription'),
            variant: 'destructive',
          })
        }
      } finally {
        if (!cancelled) {
          setIsLoadingDraft(false)
        }
      }
    }

    void loadDraft()

    return () => {
      cancelled = true
    }
  }, [draftIdFromQuery, toast, t])

  // Сброс draftId при создании новой статьи (без параметров draft/edit)
  useEffect(() => {
    const hasDraftParam = Boolean(draftIdFromQuery)
    const hasEditParam = Boolean(editArticleIdRef.current || articleToEdit?.id)
    const hasRecoverParam = searchParams.get('recover') === 'true'
    
    // Если нет параметров draft/edit и нет параметра recover, сбрасываем draftId для новой статьи
    if (!hasDraftParam && !hasEditParam && !hasRecoverParam) {
      // Сбрасываем draftId только если он был установлен (не null)
      if (draftId !== null) {
        logger.debug('[CreateArticlePage] Resetting draftId for new article')
        setDraftId(null)
      }
    }
  }, [draftIdFromQuery, searchParams, draftId])

  // Восстановление данных из localStorage при загрузке страницы
  useEffect(() => {
    // Не восстанавливаем, если уже загружается черновик из БД
    if (isLoadingDraft || draftIdFromQuery) {
      return
    }

    // Проверяем, не были ли данные удалены пользователем
    const wasDeleted = sessionStorage.getItem('draft_deleted') === 'true'
    if (wasDeleted) {
      // Удаляем флаг, чтобы он не влиял на будущие заходы
      sessionStorage.removeItem('draft_deleted')
      // Очищаем localStorage на всякий случай
      try {
        const draftKeys = Object.keys(localStorage).filter(key => key.startsWith('draft_'))
        draftKeys.forEach(key => localStorage.removeItem(key))
        logger.debug('[CreateArticlePage] Skipping restoration - draft was deleted by user')
      } catch (e) {
        logger.warn('[CreateArticlePage] Failed to clear localStorage after deletion flag:', e)
      }
      return
    }

    // Пытаемся восстановить из localStorage
    try {
      // Проверяем все возможные ключи черновиков
      const localStorageKeys = Object.keys(localStorage).filter(key => key.startsWith('draft_'))
      
      if (localStorageKeys.length === 0) {
        return
      }

      // Берем самый свежий черновик
      let latestDraft: any = null
      let latestTime = 0

      for (const key of localStorageKeys) {
        try {
          const data = localStorage.getItem(key)
          if (!data) continue

          const parsed = JSON.parse(data)
          if (parsed.savedAt) {
            const savedTime = new Date(parsed.savedAt).getTime()
            if (savedTime > latestTime) {
              latestTime = savedTime
              latestDraft = parsed
            }
          }
        } catch (error) {
          logger.warn('[CreateArticlePage] Failed to parse localStorage draft:', { key, error })
        }
      }

      if (!latestDraft) {
        return
      }

      // Восстанавливаем данные только если:
      // 1. Страница не редактирует существующую статью
      // 2. НЕТ параметра recover (если recover=true, значит мы пришли из панели восстановления и localStorage уже очищен)
      // 3. Есть данные для восстановления
      const hasRecoverParam = searchParams.get('recover') === 'true'
      const isCurrentlyEditing = Boolean(editArticleIdRef.current || articleToEdit?.id)
      
      // НЕ восстанавливаем если есть параметр recover - это значит localStorage уже очищен
      if (!isCurrentlyEditing && !hasRecoverParam && latestDraft) {
        logger.debug('[CreateArticlePage] Restoring draft from localStorage:', { draftId: latestDraft.draftId })
        
        if (latestDraft.title) setTitle(latestDraft.title)
        if (latestDraft.excerpt) setExcerpt(latestDraft.excerpt)
        if (latestDraft.tags && Array.isArray(latestDraft.tags)) setTags(latestDraft.tags)
        if (latestDraft.difficulty) setDifficulty(latestDraft.difficulty)
        if (latestDraft.previewImage) {
          setExistingPreviewImageId(latestDraft.previewImage)
          setCroppedImageUrl(latestDraft.previewImage)
        }
        
        // Восстанавливаем контент из localStorage
        if (latestDraft.contentBlocks && Array.isArray(latestDraft.contentBlocks)) {
          setBlocks(latestDraft.contentBlocks)
        } else if (latestDraft.contentHTML) {
          // Legacy localStorage entry — skip, can't convert HTML to blocks easily
          logger.debug('[CreateArticlePage] Skipping legacy contentHTML from localStorage')
        }
        
        // НЕ восстанавливаем draftId при восстановлении из localStorage для новой статьи
        // draftId должен быть null для новой статьи, чтобы использовался ключ draft_new
        // setDraftId(latestDraft.draftId) - убрано, чтобы всегда использовался draft_new
      }
    } catch (error) {
      logger.warn('[CreateArticlePage] Failed to restore from localStorage:', error)
    }
  }, [searchParams]) // Запускаем при монтировании и при изменении searchParams (для параметра recover)

  useEffect(() => {
    originalImageUrlRef.current = originalImageUrl
  }, [originalImageUrl])

  useEffect(() => {
    selectedImageUrlRef.current = selectedImageUrl
  }, [selectedImageUrl])

  useEffect(() => {
    croppedImageUrlRef.current = croppedImageUrl
  }, [croppedImageUrl])

  // Функция для сохранения в localStorage (используется в beforeunload и при размонтировании)
  const saveToLocalStorage = useCallback(() => {
    try {
      const currentTitle = title
      const currentBlocks = blocks
      const currentExcerpt = excerpt
      const currentTags = tags
      const currentDifficulty = difficulty
      const currentDraftId = draftId
      
      const hasBlockContent = currentBlocks.length > 0
      const hasContent = currentTitle.trim() || hasBlockContent || currentExcerpt.trim()
      if (!hasContent) {
        return
      }

      const previewImage = resolvePreviewUrl()
      
      const draftData = {
        title: currentTitle,
        excerpt: currentExcerpt,
        tags: currentTags,
        difficulty: currentDifficulty,
        previewImage: previewImage || undefined,
        contentBlocks: currentBlocks,
        format: 'blocknote',
        draftId: currentDraftId,
        savedAt: new Date().toISOString(),
      }
      
      const localStorageKey = `draft_${currentDraftId || 'new'}`
      localStorage.setItem(localStorageKey, JSON.stringify(draftData))
      logger.debug('[CreateArticlePage] Saved draft to localStorage:', { key: localStorageKey, hasContent: true })
    } catch (error) {
      logger.warn('[CreateArticlePage] Failed to save draft to localStorage:', error)
    }
  }, [title, blocks, excerpt, tags, difficulty, draftId, resolvePreviewUrl])

  // Отслеживание навигации и сохранение перед выходом со страницы
  useEffect(() => {
    // Если мы покидаем страницу /create, сохраняем данные
    if (prevLocationRef.current === '/create' && location.pathname !== '/create') {
      logger.debug('[CreateArticlePage] Navigating away from /create, saving draft')
      saveToLocalStorage()
      // Небольшая задержка для гарантии сохранения
      setTimeout(() => {
        // Триггерим кастомное событие для DraftRecoveryProvider
        // (StorageEvent не срабатывает в той же вкладке)
        window.dispatchEvent(new CustomEvent('draft-saved'))
        logger.debug('[CreateArticlePage] Dispatched draft-saved event')
      }, 50)
    }
    prevLocationRef.current = location.pathname
  }, [location.pathname, saveToLocalStorage, draftId])

  // Автосохранение перед закрытием страницы и при потере фокуса
  useEffect(() => {
    const handleBeforeUnload = () => {
      // Синхронное сохранение перед закрытием
      saveToLocalStorage()
    }

    const handleVisibilityChange = () => {
      // Сохраняем при скрытии страницы (переключение вкладок, минимизация и т.д.)
      if (document.hidden) {
        saveToLocalStorage()
      }
    }

    const handlePageHide = () => {
      // Сохраняем при скрытии страницы (навигация, закрытие вкладки)
      saveToLocalStorage()
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('pagehide', handlePageHide)
    
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('pagehide', handlePageHide)
    }
  }, [saveToLocalStorage])

  // Автосохранение в localStorage при изменении контента (debounced)
  // Это гарантирует, что данные будут сохранены ДО перехода на другую страницу
  useEffect(() => {
    // Не сохраняем, если нет контента
    const hasBlockContent = blocks.length > 0
    const hasContent = title.trim() || hasBlockContent || excerpt.trim()
    if (!hasContent) return

    // Debounce: сохраняем через 300ms после последнего изменения (быстрее для надёжности)
    const timeoutId = setTimeout(() => {
      saveToLocalStorage()
      logger.debug('[CreateArticlePage] Auto-saved to localStorage on content change')
    }, 300)

    return () => clearTimeout(timeoutId)
  }, [title, blocks, excerpt, tags, difficulty, saveToLocalStorage])

  // Сохранение при любом клике на странице (перед навигацией)
  // Это гарантирует, что данные сохранятся ДО перехода на другую страницу
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      // Проверяем, что клик был на ссылке или кнопке навигации
      const isNavigationClick = target.closest('a[href]') || 
                                 target.closest('button[type="button"]') ||
                                 target.closest('[role="link"]')
      if (isNavigationClick) {
        // Немедленно сохраняем в localStorage
        const hasBlockContent = blocks.length > 0
        const hasContent = title.trim() || hasBlockContent || excerpt.trim()
        if (hasContent) {
          saveToLocalStorage()
          // Устанавливаем флаг pending recovery
          const localStorageKey = `draft_${draftId || 'new'}`
          localStorage.setItem('draft_pending_recovery', JSON.stringify({
            key: localStorageKey,
            timestamp: Date.now()
          }))
          // Отправляем событие для DraftRecoveryProvider
          window.dispatchEvent(new CustomEvent('draft-saved'))
          logger.debug('[CreateArticlePage] Saved to localStorage on navigation click')
        }
      }
    }

    // Используем capture phase чтобы обработать событие ДО навигации
    document.addEventListener('click', handleClick, { capture: true })
    
    return () => {
      document.removeEventListener('click', handleClick, { capture: true })
    }
  }, [title, blocks, excerpt, saveToLocalStorage])

  // Сохранение при размонтировании компонента (выход со страницы)
  // ВАЖНО: Этот useEffect должен быть последним, чтобы сохранить все актуальные данные
  useEffect(() => {
    return () => {
      // Устанавливаем флаг размонтирования, чтобы предотвратить создание новых черновиков
      isUnmountingRef.current = true

      // После удаления черновика через exit-диалог — не пишем в localStorage, чтобы DraftRecovery не показывал окно снова
      if (skipSaveDraftOnUnmountRef.current) {
        return
      }

      // После успешной публикации — только очищаем localStorage, не пишем черновик
      if (publishedSuccessfullyRef.current) {
        try {
          Object.keys(localStorage).filter(k => k.startsWith('draft_')).forEach(k => localStorage.removeItem(k))
          localStorage.removeItem('draft_pending_recovery')
          logger.debug('[CreateArticlePage] Cleared draft localStorage on unmount (published successfully)')
        } catch (e) {
          logger.warn('[CreateArticlePage] Failed to clear localStorage on unmount after publish', e)
        }
        return
      }
      
      // Получаем актуальные значения напрямую из state для надежного сохранения
      try {
        const currentTitle = title
        const currentBlocks = blocks
        const currentExcerpt = excerpt
        const currentTags = tags
        const currentDifficulty = difficulty
        const currentDraftId = draftId
        
        const hasBlockContent = currentBlocks.length > 0
        const hasContent = currentTitle.trim() || hasBlockContent || currentExcerpt.trim()
        if (hasContent) {
          const previewImage = resolvePreviewUrl()
          const localStorageKey = `draft_${currentDraftId || 'new'}`
          const draftData = {
            title: currentTitle,
            excerpt: currentExcerpt,
            tags: currentTags,
            difficulty: currentDifficulty,
            previewImage: previewImage || undefined,
            contentBlocks: currentBlocks,
            format: 'blocknote',
            draftId: currentDraftId,
            savedAt: new Date().toISOString(),
          }
          // Синхронное сохранение в localStorage для надежности
          localStorage.setItem(localStorageKey, JSON.stringify(draftData))
          
          // Также устанавливаем флаг, что есть несохранённый черновик
          // DraftRecoveryProvider будет проверять этот флаг
          localStorage.setItem('draft_pending_recovery', JSON.stringify({
            key: localStorageKey,
            timestamp: Date.now()
          }))
          
          logger.debug('[CreateArticlePage] Saved draft to localStorage on unmount:', { 
            key: localStorageKey, 
            hasContent: true,
            pathname: window.location.pathname
          })
          
          // Отправляем событие draft-saved СИНХРОННО для DraftRecoveryProvider
          window.dispatchEvent(new CustomEvent('draft-saved'))
          logger.debug('[CreateArticlePage] Dispatched draft-saved event on unmount (sync)')
          
          // Дублируем через setTimeout для надежности
          setTimeout(() => {
            window.dispatchEvent(new CustomEvent('draft-saved'))
          }, 50)
          setTimeout(() => {
            window.dispatchEvent(new CustomEvent('draft-saved'))
          }, 150)
        }
      } catch (error) {
        logger.warn('[CreateArticlePage] Failed to save draft to localStorage on unmount:', error)
      }
      
      // Также пытаемся сохранить на бэкенд асинхронно (не блокируем размонтирование)
      // ВАЖНО: Используем ТОЛЬКО updateDraft, НЕ createDraft, чтобы не создавать дубликаты
      if (user && draftId) {
        // Используем navigator.sendBeacon или fetch с keepalive для надежного сохранения
        try {
          // Получаем актуальные значения из refs (они могут быть более актуальными)
          const currentTitle = title
          const currentBlocks = blocks
          const currentExcerpt = excerpt
          const currentTags = tags
          const currentDifficulty = difficulty
          
          const hasBlockContent = currentBlocks.length > 0
          const hasContent = currentTitle.trim() || hasBlockContent || currentExcerpt.trim()
          if (!hasContent) {
            return
          }

          const contentPayload = {
            format: 'blocknote',
            blocks: currentBlocks
          }

          const mapDifficultyToBackend = (diff: 'beginner' | 'intermediate' | 'advanced'): 'easy' | 'medium' | 'hard' => {
            const mapping: Record<'beginner' | 'intermediate' | 'advanced', 'easy' | 'medium' | 'hard'> = {
              beginner: 'easy',
              intermediate: 'medium',
              advanced: 'hard',
            };
            return mapping[diff] || 'medium';
          };

          const draftTitle = currentTitle.trim() || t('createArticle.untitledDraft');
          const finalDraftTitle = draftTitle.length < 10 ? draftTitle.padEnd(10, ' ') : draftTitle;

          const draftData: any = {
            title: finalDraftTitle,
            content: contentPayload,
            excerpt: currentExcerpt.trim() || ' ',
            tags: currentTags,
            difficulty: mapDifficultyToBackend(currentDifficulty),
          }

          const previewImage = resolvePreviewUrl()
          if (previewImage) {
            draftData.previewImage = previewImage
            draftData.preview_image = previewImage
            draftData.cover_url = previewImage
          }

          // Пытаемся сохранить на бэкенд (не блокируем размонтирование)
          // ВАЖНО: Используем ТОЛЬКО updateDraft, НЕ createDraft, чтобы не создавать дубликаты
          // Используем setTimeout чтобы не блокировать размонтирование
          setTimeout(() => {
            updateDraft(draftId, draftData).catch((error) => {
              // НЕ создаем новый черновик при ошибке - просто логируем
              // Это предотвращает создание множественных копий
              logger.warn('[CreateArticlePage] Failed to save draft on unmount:', error)
            })
          }, 0)
        } catch (error) {
          logger.warn('[CreateArticlePage] Error preparing draft save on unmount:', error)
        }
      }
    }
  }, [user, draftId, title, blocks, excerpt, tags, difficulty, saveToLocalStorage, resolvePreviewUrl, t])

  useEffect(() => {
    return () => {
      const originalUrl = originalImageUrlRef.current
      const selectedUrl = selectedImageUrlRef.current
      const croppedUrl = croppedImageUrlRef.current

      if (selectedUrl && selectedUrl.startsWith('blob:')) {
        URL.revokeObjectURL(selectedUrl)
      }
      if (originalUrl && originalUrl !== selectedUrl && originalUrl.startsWith('blob:')) {
        URL.revokeObjectURL(originalUrl)
      }
      if (
        croppedUrl &&
        croppedUrl !== originalUrl &&
        croppedUrl !== selectedUrl &&
        croppedUrl.startsWith('blob:')
      ) {
        URL.revokeObjectURL(croppedUrl)
      }
    }
  }, [])

  const handlePublish = async () => {
    logger.debug('[CreateArticlePage] handlePublish called')
    
    const currentUser = useAuthStore.getState().user

    if (!currentUser) {
      logger.warn('[CreateArticlePage] Publish attempted without user')
      toast({
        title: t('createArticle.authRequired'),
        description: t('createArticle.authRequiredToPublish'),
        variant: 'destructive',
      })
      navigate('/auth')
      return
    }

    const hasTitle = Boolean(title.trim())
    const hasContent = blocks && blocks.length > 0 && (blocks.length > 1 || (blocks[0] && blocks[0].content && Array.isArray(blocks[0].content) && blocks[0].content.length > 0))
    const hasExcerpt = Boolean(excerpt.trim())

    if (!hasTitle) {
      toast({
        title: t('createArticle.titleRequired') || 'Title required',
        description: t('createArticle.titleRequiredDescription') || 'Please add a title for your article',
        variant: 'destructive',
      })
      return
    }

    if (!hasContent) {
      toast({
        title: t('createArticle.contentRequired') || 'Content required',
        description: t('createArticle.contentRequiredDescription') || 'Please add content to your article',
        variant: 'destructive',
      })
      return
    }

    if (!hasExcerpt) {
      toast({
        title: t('createArticle.excerptRequired') || 'Excerpt required',
        description: t('createArticle.excerptRequiredDescription') || 'Please add a description for your article',
        variant: 'destructive',
      })
      return
    }

    const bodyCharCount = getPlainTextFromBlocks(blocks).length
    if (bodyCharCount > CONTENT_MAX_LENGTH) {
      toast({
        title: t('createArticle.contentTooLong') || 'Content too long',
        description: t('createArticle.contentTooLongDescription', { max: CONTENT_MAX_LENGTH }) || `Maximum ${CONTENT_MAX_LENGTH.toLocaleString()} characters allowed`,
        variant: 'destructive',
      })
      return
    }

    setIsPublishing(true)

    try {
      let previewImageUrl: string | null = null
      try {
        previewImageUrl = await uploadPreviewImageAsset()
      } catch (error) {
        logger.error('Preview upload failed', error)
        previewImageUrl = resolvePreviewUrl()
      }

      const contentPayload = {
        format: 'blocknote',
        blocks: blocks
      }

      const articleData = {
        title: title.trim(),
        content: contentPayload,
        excerpt: excerpt.trim(),
        tags,
        difficulty,
        previewImage: previewImageUrl,
        category,
        publishedAt: new Date().toISOString(),
      }

      let resultArticle: Article;

      if (editArticleIdRef.current) {
        resultArticle = await updateArticle(editArticleIdRef.current, articleData)
      } else {
        resultArticle = await createArticle(articleData)
      }

      publishedSuccessfullyRef.current = true
      
      // Полностью удаляем кеш статей чтобы при следующем визите на ленту данные загрузились с сервера.
      // invalidateQueries не достаточно — персистентный кеш (localStorage) всё равно восстановит старые данные.
      queryClient.removeQueries({ queryKey: ['articles'] })
      queryClient.removeQueries({ queryKey: ['trending-articles'] })
      queryClient.invalidateQueries({ queryKey: ['drafts'] })
      // Удаляем статьи из персистентного кеша (localStorage), чтобы при перезагрузке страницы
      // не восстанавливались устаревшие данные
      removeFromPersistentCache('articles', 'trending-articles', 'trending-articles-snapshot')
      
      try {
        const draftKeys = Object.keys(localStorage).filter(k => k.startsWith('draft_'))
        draftKeys.forEach(k => {
          sessionStorage.setItem(`draft_intentionally_saved_${k}`, 'true')
          localStorage.removeItem(k)
        })
      } catch (e) {
        logger.warn('Failed to clear drafts', e)
      }

      toast({
        title: t('createArticle.publicationSuccess'),
        description: t('createArticle.publicationSuccessDescription'),
      })
      
      navigate(`/community/articles/${resultArticle.id}`)

    } catch (error: any) {
      logger.error('Publish failed', error)
      toast({
        title: t('createArticle.publicationFailed'),
        description: error.message || t('createArticle.publicationFailedDescription'),
        variant: 'destructive',
      })
    } finally {
      setIsPublishing(false)
    }
  }


  const steps = [
    { id: 0, label: t('createArticle.steps.content'), icon: FileText, description: t('createArticle.steps.contentDescription') },
    { id: 1, label: t('createArticle.steps.details'), icon: ImageIcon, description: t('createArticle.steps.detailsDescription') },
  ]

  const handleNext = () => {
    if (currentStep === 0) {
      const bodyCharCount = getPlainTextFromBlocks(blocks).length
      if (bodyCharCount > CONTENT_MAX_LENGTH) {
        toast({
          title: t('createArticle.contentTooLong') || 'Content too long',
          description: t('createArticle.contentTooLongDescription', { max: CONTENT_MAX_LENGTH }) || `Maximum ${CONTENT_MAX_LENGTH.toLocaleString()} characters allowed`,
          variant: 'destructive',
        })
        return
      }
    }
    if (currentStep < steps.length - 1) setCurrentStep((s) => s + 1)
  }

  const handlePrevious = () => {
    if (currentStep > 0) setCurrentStep((s) => s - 1)
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header — identical to SettingsPage */}
      <header className="fixed top-0 left-0 z-50 w-full shrink-0 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 transition-all duration-500 ease-out">
        <div className="container flex h-14 sm:h-16 items-center justify-between px-4 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => safeNavigate(-1)}
              className="gap-1.5 sm:gap-2 h-8 sm:h-9 px-2 sm:px-3"
              aria-label={t('common.back')}
            >
              <ArrowLeft className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">{t('common.back')}</span>
            </Button>
            <Separator orientation="vertical" className="hidden h-5 sm:block" />
            <h1 className="truncate text-base font-semibold text-foreground">
              {isEditing ? t('createArticle.editingTitle') : t('createArticle.pageTitle')}
            </h1>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {isMobile && (
              <Button
                variant="ghost"
                size="icon"
                onClick={handleSaveDraft}
                disabled={isSavingDraft || isPublishing || isLoadingDraft || getPlainTextFromBlocks(blocks).length > CONTENT_MAX_LENGTH}
                className="h-9 w-9 shrink-0"
                aria-label={t('createArticle.saveDraft')}
              >
                <Save className="h-4 w-4" />
              </Button>
            )}
            <AccountSheet />
          </div>
        </div>
      </header>
      <div className="h-14 sm:h-16 shrink-0" />

      <div className={cn(
        "flex-1 flex flex-col min-h-0 container py-4 sm:py-6 px-4 sm:px-6",
        isMobile ? "pb-[calc(3.5rem+env(safe-area-inset-bottom))]" : "pb-6"
      )}>
        <div className="flex-1 min-h-0 flex flex-col w-full">
          <div className="flex-1 min-h-[50vh] transition-all duration-300 ease-in-out">
            {/* Step 0: Editor with Notion-style title integrated inside */}
            {currentStep === 0 && (
              <div className="animate-in fade-in-0 slide-in-from-right-4 duration-300 space-y-2">
                <BlockNoteArticleEditor
                  initialContent={blocks.length > 0 ? blocks : getWelcomeBlocks(t)}
                  onChange={(newBlocks) => {
                    setBlocks(newBlocks)
                    userHasEditedRef.current = true
                  }}
                  onUploadMedia={handleUploadMedia}
                  className="min-h-[500px]"
                  title={title}
                  onTitleChange={(v) => { setTitle(v.slice(0, TITLE_MAX_LENGTH)); userHasEditedRef.current = true }}
                  titlePlaceholder={t('createArticle.titlePlaceholder')}
                  titleMaxLength={TITLE_MAX_LENGTH}
                />
              </div>
            )}

            {/* Step 1: Details — two columns on lg, single column on mobile (medium.com style) */}
            {currentStep === 1 && (
              <div className="space-y-6 sm:space-y-8 animate-in fade-in-0 slide-in-from-right-4 duration-300 lg:grid lg:grid-cols-2 lg:gap-8 lg:space-y-0">
                {/* Column 1: Title, Excerpt, Tags (left column) */}
                <div className="space-y-6 sm:space-y-8 order-1">
                  <div className="space-y-1.5">
                    <Label className="text-sm font-semibold">{t('createArticle.articleTitle')}{!title.trim() && <span className="text-destructive">*</span>}</Label>
                    <div className="relative">
                      <Input
                        placeholder={t('createArticle.titlePlaceholder')}
                        value={title}
                        onChange={(e) => { setTitle(e.target.value.slice(0, TITLE_MAX_LENGTH)); userHasEditedRef.current = true }}
                        onFocus={() => setIsTitleFocused(true)}
                        onBlur={() => setIsTitleFocused(false)}
                        className={cn(
                          "rounded-lg border bg-background px-4 py-3 text-base sm:text-lg font-semibold outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring-secondary,var(--ring)))] focus-visible:ring-offset-2 transition-all",
                          isTitleFocused ? "pr-14" : ""
                        )}
                        maxLength={TITLE_MAX_LENGTH}
                      />
                      {isTitleFocused && (
                        <span className="absolute bottom-3 right-3 text-xs text-muted-foreground tabular-nums">{title.length}/{TITLE_MAX_LENGTH}</span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="excerpt" className="text-sm font-semibold">{t('createArticle.excerpt')}{!excerpt.trim() && <span className="text-destructive">*</span>}</Label>
                    <div className="relative">
                      <Textarea
                        id="excerpt"
                        ref={excerptTextareaRef}
                        placeholder={t('createArticle.excerptPlaceholder')}
                        value={excerpt}
                        onChange={(e) => { setExcerpt(e.target.value.slice(0, EXCERPT_MAX_LENGTH)); adjustTextareaHeight(); userHasEditedRef.current = true }}
                        onFocus={() => setIsExcerptFocused(true)}
                        onBlur={() => setIsExcerptFocused(false)}
                        className={cn(
                          "min-h-[100px] sm:min-h-[120px] w-full resize-none rounded-lg border bg-background px-4 py-3 text-sm leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring-secondary,var(--ring)))] focus-visible:ring-offset-2 transition-all",
                          isExcerptFocused ? "pr-14 pb-8" : ""
                        )}
                        rows={3}
                        maxLength={EXCERPT_MAX_LENGTH}
                      />
                      {isExcerptFocused && (
                        <span className="absolute bottom-3 right-3 text-xs text-muted-foreground tabular-nums">{excerpt.length}/{EXCERPT_MAX_LENGTH}</span>
                      )}
                    </div>
                  </div>

                  {/* Tags + Difficulty — left column */}
                  <ArticleEditorMetaFields
                      tags={tags}
                      tagInput={tagInput}
                      onTagInputChange={setTagInput}
                      onAddTag={handleAddTag}
                      onRemoveTag={handleRemoveTag}
                      difficulty={difficulty}
                      onDifficultyChange={setDifficulty}
                    showLabels
                  />
                </div>

                {/* Column 2: Preview, Difficulty label, Rules (right column) */}
                <div className="space-y-4 sm:space-y-6 order-2 lg:order-2">
                  {/* Preview — compact, 16:9 */}
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold">{t('createArticle.previewImageTitle')}</Label>
                    {croppedImageUrl ? (
                      <>
                        <div className="relative overflow-hidden rounded-lg border border-border/60 bg-surface-subtle aspect-video w-full">
                          <img src={croppedImageUrl} alt="" className="w-full h-full object-cover" />
                        </div>
                        <p className="text-[10px] sm:text-xs text-muted-foreground">16:9</p>
                        <div className="flex flex-wrap gap-1.5">
                          <Button variant="outline" size="sm" onClick={handleAdjustCrop} disabled={!originalImageUrl || !UPLOAD_PREVIEW_ENABLED}>
                            <Crop className="h-3 w-3 mr-1" />
                            {t('createArticle.adjustCrop')}
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} disabled={!UPLOAD_PREVIEW_ENABLED}>
                            <RefreshCw className="h-3 w-3 mr-1" />
                            {t('createArticle.replaceImage')}
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => setIsExternalImageDialogOpen(true)}>
                            <Link2 className="h-3 w-3 mr-1" />
                            {t('createArticle.useExternalImage')}
                          </Button>
                          <Button variant="ghost" size="sm" className="text-destructive" onClick={resetPreviewImage}>
                            <XCircle className="h-3 w-3 mr-1" />
                            {t('createArticle.removeImage')}
                          </Button>
                        </div>
                      </>
                    ) : (
                      <div
                        className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border/60 bg-muted/20 py-8 px-4 text-center aspect-video w-full"
                        role="button"
                        tabIndex={0}
                        onClick={() => fileInputRef.current?.click()}
                        onKeyDown={(e) => e.key === 'Enter' && fileInputRef.current?.click()}
                      >
                        <ImagePlus className="h-8 w-8 text-muted-foreground mb-2" />
                        <p className="text-sm font-medium">{t('createArticle.addCoverImage')}</p>
                        <p className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">16:9</p>
                      </div>
                    )}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleImageSelection}
                      disabled={!UPLOAD_PREVIEW_ENABLED}
                    />
                  </div>

                  {/* Rules agreement */}
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold">{t('createArticle.guidelinesTitle')}</Label>
                    <div className="rounded-lg border border-border/60 bg-muted/20 p-3 space-y-2">
                      <div className="flex items-start gap-2">
                        <Checkbox
                          id="agree-terms"
                          checked={agreedToTerms}
                          onCheckedChange={(c) => setAgreedToTerms(c === true)}
                          className="mt-0.5 shrink-0"
                        />
                        <Label htmlFor="agree-terms" className="text-xs sm:text-sm cursor-pointer leading-tight flex-1">
                          {t('createArticle.agreeToGuidelines')}{' '}
                          <Link to="/rules" className="text-primary underline underline-offset-2">{t('createArticle.goToRules')}</Link>
                        </Label>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

          </div>

          {/* Счётчик символов контента — над панелью кнопок (только для шага 0) */}
          {currentStep === 0 && (
            <p
              className={cn(
                "text-xs tabular-nums text-right shrink-0 pt-1",
                getPlainTextFromBlocks(blocks).length > CONTENT_MAX_LENGTH
                  ? "text-destructive"
                  : "text-muted-foreground"
              )}
              aria-live="polite"
            >
              {getPlainTextFromBlocks(blocks).length.toLocaleString()} / {CONTENT_MAX_LENGTH.toLocaleString()}
            </p>
          )}

          {/* Navigation — mobile: sticky at bottom (short content → fixed at bottom; long content → sticks when scrolled to); desktop: row */}
          <div className={cn(
            "shrink-0 mt-6 sm:mt-8 pt-6 sm:pt-6 sm:border-t sm:border-border/60 flex flex-col gap-2 sm:flex-row sm:flex-nowrap items-stretch sm:items-center sm:justify-between sm:gap-4 min-h-[52px] sm:min-h-[44px]",
            isMobile && "sticky z-40 mt-0 pt-3 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 pb-3 bottom-[calc(3.5rem+env(safe-area-inset-bottom))]"
          )}>
            {!isMobile && (
              <Button
                variant="outline"
                onClick={handleSaveDraft}
                className="gap-1.5 sm:gap-2 min-h-[44px] sm:h-10 text-sm w-full sm:w-auto order-1 sm:order-none"
                disabled={isSavingDraft || isPublishing || isLoadingDraft || getPlainTextFromBlocks(blocks).length > CONTENT_MAX_LENGTH}
              >
                <Save className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                {isSavingDraft ? t('settings.profile.saving') : t('createArticle.saveDraft')}
              </Button>
            )}
            <div className="flex gap-2 order-1 sm:order-none sm:ml-auto">
              {currentStep > 0 && (
                <Button
                  variant="outline"
                  onClick={handlePrevious}
                  className="gap-1.5 sm:gap-2 min-h-[44px] sm:h-10 text-sm flex-1 sm:flex-initial"
                >
                  <ChevronLeft className="h-4 w-4" />
                  {t('createArticle.previous')}
                </Button>
              )}
              {currentStep === steps.length - 1 ? (
                <Button
                  onClick={handlePublish}
                  disabled={isPublishing || isSavingDraft || isLoadingDraft || getPlainTextFromBlocks(blocks).length > CONTENT_MAX_LENGTH}
                  className="gap-1.5 sm:gap-2 min-h-[44px] sm:h-10 text-sm flex-1 sm:flex-initial"
                >
                  <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  {isPublishing ? t('createArticle.publishing') : t('createArticle.publish')}
                </Button>
              ) : (
                <Button
                  onClick={handleNext}
                  disabled={getPlainTextFromBlocks(blocks).length > CONTENT_MAX_LENGTH}
                  className="gap-1.5 sm:gap-2 min-h-[44px] sm:h-10 text-sm flex-1 sm:flex-initial"
                >
                  {t('createArticle.next')}
                  <ChevronRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Модальное окно при выходе с несохранёнными изменениями — Drawer на мобильных, Dialog на десктопе */}
      {(() => {
        const handleOpenChange = (open: boolean) => {
          if (open) setShowExitDeleteConfirm(false)
          else { setShowExitDeleteConfirm(false); handleExitContinue() }
        }
        const exitDialogContent = (
          <div className="flex flex-col h-full overflow-hidden flex-1 min-h-0">
            <div className="flex items-center justify-between gap-3 p-4 border-b shrink-0">
              <h2 className="text-lg font-semibold truncate min-w-0 pr-2" id="exit-unsaved-title">{t('draftRecovery.title')}</h2>
              <button
                type="button"
                onClick={() => { setShowExitDeleteConfirm(false); setShowExitDialog(false); handleExitContinue() }}
                className="inline-flex items-center justify-center h-8 w-8 rounded-md hover:bg-surface-hover transition-colors shrink-0"
                aria-label={t('common.close')}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto overflow-x-hidden px-6 py-4 min-h-0 min-w-0">
              {showExitDeleteConfirm ? (
                <p className="text-sm text-muted-foreground" id="exit-unsaved-description">{t('draftRecovery.deleteConfirmDescription')}</p>
              ) : (
                <div id="exit-unsaved-description" className="text-sm text-muted-foreground space-y-3" role="region" aria-label={t('draftRecovery.title')}>
                  <p>{t('createArticle.unsavedChangesWarning')}</p>
                  {title && (
                    <div className="flex items-center gap-2 sm:gap-3 text-sm bg-muted/30 p-3 rounded-lg border border-border/50 min-w-0">
                      <FileText className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                      <p className="font-medium text-foreground truncate min-w-0">{title || t('createArticle.untitledDraft')}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="flex flex-row gap-2 px-6 py-4 border-t shrink-0 min-w-0 overflow-hidden w-full [&>button]:flex-1 [&>button]:min-h-10 [&>button]:min-w-0 [&>button]:overflow-hidden [&>button]:justify-center">
              {showExitDeleteConfirm ? (
                <>
                  <Button variant="destructive" onClick={() => { handleExitDelete(); setShowExitDeleteConfirm(false) }}><span className="truncate min-w-0 max-w-full block">{t('draftRecovery.confirm')}</span></Button>
                  <Button variant="default" onClick={() => setShowExitDeleteConfirm(false)}><span className="truncate min-w-0 max-w-full block">{t('common.cancel')}</span></Button>
                </>
              ) : (
                <>
                  <Button variant="destructive" onClick={() => setShowExitDeleteConfirm(true)}><span className="truncate min-w-0 max-w-full block">{t('draftRecovery.delete')}</span></Button>
                  <Button onClick={handleExitSaveDraft}>
                    <Save className="mr-2 h-4 w-4 shrink-0" aria-hidden />
                    <span className="truncate min-w-0 max-w-full">{t('draftRecovery.saveToDraft')}</span>
                  </Button>
                </>
              )}
            </div>
          </div>
        )
        if (isMobile) {
          return (
            <Drawer open={showExitDialog} onOpenChange={handleOpenChange} direction="bottom">
              <Drawer.Content className="h-auto max-h-[92dvh] flex flex-col p-0 gap-0" hideCloseButton showHandle aria-describedby="exit-unsaved-description" aria-labelledby="exit-unsaved-title">
                {exitDialogContent}
              </Drawer.Content>
            </Drawer>
          )
        }
        return (
          <Dialog open={showExitDialog} onOpenChange={handleOpenChange}>
            <DialogContent
              className="max-w-[min(480px,calc(100vw-2rem))] w-[min(100%,calc(100vw-2rem))] p-0 gap-0 overflow-hidden flex flex-col max-h-[90vh] rounded-[var(--radius-md)] sm:rounded-[var(--radius-lg)]"
              aria-describedby="exit-unsaved-description"
              hideCloseButton
            >
              <DialogTitle className="sr-only" id="exit-unsaved-title">{t('draftRecovery.title')}</DialogTitle>
              {exitDialogContent}
            </DialogContent>
          </Dialog>
        )
      })()}

      <Dialog open={isExternalImageDialogOpen} onOpenChange={setIsExternalImageDialogOpen}>
        <DialogContent className="max-w-[min(400px,calc(100vw-2rem))] p-4 sm:p-6">
          <DialogHeader>
            <DialogTitle>{t('createArticle.externalImageTitle') || 'Image URL'}</DialogTitle>
            <DialogDescription>
              {t('createArticle.externalImageDescription') || 'Paste a direct image link (https).'}
              {!UPLOAD_PREVIEW_ENABLED && (
                <span className="mt-2 block text-amber-600 dark:text-amber-400 text-xs">{t('createArticle.uploadDisabledNotice')}</span>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 pt-2">
            <Label htmlFor="external-image-url">{t('createArticle.externalImageLabel') || 'URL'}</Label>
            <Input
              id="external-image-url"
              placeholder="https://…"
              value={externalImageUrl}
              onChange={(e) => setExternalImageUrl(e.target.value)}
            />
          </div>
          <DialogFooter className="pt-4">
            <Button variant="ghost" onClick={() => setIsExternalImageDialogOpen(false)}>{t('common.cancel')}</Button>
            <Button onClick={applyExternalImageUrl}>{t('common.apply')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <CropPreviewDialog
        open={isCropDialogOpen}
        onOpenChange={setIsCropDialogOpen}
        imageUrl={effectiveImageUrl ?? null}
        crop={crop}
        zoom={zoom}
        onCropChange={setCrop}
        onZoomChange={setZoom}
        onCropComplete={onCropComplete}
        isProcessing={isProcessingImage}
        hasCroppedArea={croppedAreaPixels !== null}
        onConfirm={handleConfirmCrop}
        onCancel={handleCancelCrop}
      />
    </div>
  )
}

