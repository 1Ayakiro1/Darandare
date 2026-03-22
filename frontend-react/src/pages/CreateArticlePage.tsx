import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useNavigate, useSearchParams, useLocation, Link, useBlocker } from 'react-router'
import { useCommunityBasePath, useRealmId } from '@/hooks/useRealm'
import { useQueryClient } from '@tanstack/react-query'
import { getHttpStatus } from '@/lib/errors'
import { logger } from '@/lib/logger'
import { isBlobUrl } from '@/lib/r2-url-helper'
import { removeFromPersistentCache } from '@/lib/queryCache'
// sanitizeHtml no longer needed with BlockNote
import { FloppyDisk, Eye, Plus, ArrowClockwise, X, XCircle, Crop, CaretRight, CaretLeft, FileText, Image, WarningCircle, CheckCircle, Link as LinkIcon } from '@phosphor-icons/react'
import type { Area } from 'react-easy-crop'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { toast } from 'sonner'

import { BlockNoteArticleEditor } from '@/components/BlockNoteArticleEditor'
import { BlockNoteArticleViewer } from '@/components/BlockNoteArticleViewer'
import { getWelcomeBlocks } from '@/lib/blocknoteWelcomeContent'
import { slateToBlockNote } from '@/lib/slate-to-blocknote'
import type { Block } from '@blocknote/core'
import { EDITOR_MOBILE_BREAKPOINT } from '@/lib/constants'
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
import { createArticle, updateArticle, getArticle } from '@/api/articles'
import { updateDraft } from '@/api/drafts'
import { useDraftSync } from '@/hooks/useDraftSync'
import { useHideBarOnScrollDown } from '@/hooks/useHideBarOnScrollDown'
import type { Article } from '@/types/article'
import { uploadImage } from '@/lib/upload'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/hooks/useTranslation'
import {
  CONTENT_MAX_LENGTH,
  EXCERPT_MAX_LENGTH,
  TITLE_MAX_LENGTH,
  TAG_MAX_LENGTH,
  DRAFT_SAVE_COOLDOWN,
  UPLOAD_PREVIEW_ENABLED,
  MAX_IMAGE_SIZE,
  MAX_TAGS,
} from '@/pages/create-edit/constants'
import { StickyFormBar } from '@/components/StickyFormBar'
import { CreateArticleStepContent, CreateArticleStepMeta, CreateArticleStepPreview } from '@/pages/create-edit'
import { createCroppedImageBlob, getPlainTextFromBlocks } from '@/pages/create-edit/utils'
import { CropPreviewDialog } from '@/components/article-editor/CropPreviewDialog'
import { ArticleEditorMetaFields } from '@/components/article-editor/ArticleEditorMetaFields'

export default function CreateArticlePage() {
  const navigate = useNavigate()
  const communityBase = useCommunityBasePath()
  const realmId = useRealmId()
  const location = useLocation()
  const user = useAuthStore((s) => s.user)
  const registerActivity = useGamificationStore((s) => s.registerActivity)
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()
  const prevLocationRef = useRef(location.pathname)

  const [title, setTitle] = useState('')
  const [blocks, setBlocks] = useState<Block[]>([])
  const [excerpt, setExcerpt] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState('')
  const [selectedHubIds, setSelectedHubIds] = useState<string[]>([])
  const [publicationType, setPublicationType] = useState<'article' | 'tutorial' | 'discuss' | 'news'>('article')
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
  const [draftId, setDraftId] = useState<string | null>(null)
  const [existingPreviewImageId, setExistingPreviewImageId] = useState<string | null>(null)
  const stepParam = searchParams.get('step')
  const initialStep = stepParam !== null ? Math.min(2, Math.max(0, parseInt(stepParam, 10) || 0)) : 0
  const [currentStep, setCurrentStep] = useState(initialStep)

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

  const {
    isSavingDraft,
    isLoadingDraft,
    lastDraftSaveTime,
    saveDraft,
    loadDraft,
    markPublished,
    markSkipSaveOnUnmount,
    loadedDraftIdRef,
    publishedSuccessfullyRef,
    skipSaveDraftOnUnmountRef,
    isUnmountingRef,
  } = useDraftSync({
    draftId,
    setDraftId,
    title,
    blocks,
    excerpt,
    tags,
    difficulty,
    resolvePreviewUrl,
    searchParams,
    setSearchParams,
  })

  // EDITOR_MOBILE_BREAKPOINT (639px): nav fixed + Save draft in header below this; above 640px: nav in flow + Save draft in nav
  const isMobile = useMediaQuery(EDITOR_MOBILE_BREAKPOINT)
  // На мобилках: панель скрывается при скролле вниз, показывается при скролле вверх или у верха (hide-on-scroll-down, show-on-scroll-up). Учитывает prefers-reduced-motion.
  const stickyBarVisible = useHideBarOnScrollDown({ enabled: isMobile, respectReducedMotion: true })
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

  const bodyCharCount = useMemo(() => getPlainTextFromBlocks(blocks).length, [blocks])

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
  const userHasEditedRef = useRef(false)
  
  // Проверяем, есть ли несохранённые изменения
  const hasUnsavedChanges = useCallback(() => {
    const hasBlockContent = blocks.length > 0 && (blocks.length > 1 || (blocks[0]?.content && Array.isArray(blocks[0].content) && blocks[0].content.length > 0))
    return userHasEditedRef.current && Boolean(
      title.trim() || hasBlockContent || excerpt.trim() || tags.length > 0 || 
      croppedImageUrl || selectedImageUrl || originalImageUrl
    )
  }, [title, blocks, excerpt, tags, croppedImageUrl, selectedImageUrl, originalImageUrl])

  // Не блокируем при переключении только шага (Содержание / Превью и описание / Теги и правила) — это та же страница
  const isOnlyStepChange = useCallback(
    (current: { pathname: string; search: string }, next: { pathname: string; search: string }) => {
      if (current.pathname !== next.pathname) return false
      const cur = new URLSearchParams(current.search)
      const nxt = new URLSearchParams(next.search)
      const allKeys = new Set([...cur.keys(), ...nxt.keys()])
      for (const key of allKeys) {
        if (key === 'step') continue
        if (cur.get(key) !== nxt.get(key)) return false
      }
      return true
    },
    [],
  )

  const blocker = useBlocker(
    useCallback(
      ({ currentLocation, nextLocation }) => {
        if (!hasUnsavedChanges()) return false
        if (currentLocation.pathname !== nextLocation.pathname) return true
        if (currentLocation.hash !== nextLocation.hash) return true
        if (currentLocation.search === nextLocation.search) return false
        return !isOnlyStepChange(currentLocation, nextLocation)
      },
      [hasUnsavedChanges, isOnlyStepChange],
    ),
  )

  useEffect(() => {
    if (blocker.state === 'blocked') {
      setShowExitDeleteConfirm(false)
      setShowExitDialog(true)
    }
  }, [blocker.state])
  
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
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault()
        userHasEditedRef.current = false
        saveDraft()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [saveDraft])
  
  // Обработчик: Удалить и выйти
  const handleExitDelete = useCallback(() => {
    markSkipSaveOnUnmount()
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

    if (blocker.state === 'blocked') {
      blocker.proceed()
    } else {
      navigate(`${communityBase}/articles`, { replace: true })
    }
  }, [blocker, navigate])
  
  // Обработчик: Продолжить редактирование
  const handleExitContinue = useCallback(() => {
    setShowExitDialog(false)
    setShowExitDeleteConfirm(false)
    if (blocker.state === 'blocked') {
      blocker.reset()
    }
  }, [blocker])
  
  // Обработчик: Сохранить в черновик и выйти
  const handleExitSaveDraft = useCallback(async () => {
    setShowExitDialog(false)
    try {
      await saveDraft()
      userHasEditedRef.current = false
      if (blocker.state === 'blocked') {
        blocker.proceed()
      } else {
        navigate(`${communityBase}/articles`, { replace: true })
      }
    } catch (error: any) {
      logger.error('[CreateArticlePage] Failed to save draft:', error)
      toast.error(error?.message || t('draftRecovery.saveError'))
    }
  }, [blocker, navigate, saveDraft, t])
  
  // ============================================================================

  const uploadPreviewImageAsset = useCallback(async (): Promise<string | null> => {
    logger.debug('[uploadPreviewImageAsset] Starting upload with debug info:', {
      UPLOAD_PREVIEW_ENABLED,
      hasCroppedImageBlob: !!croppedImageBlob,
      existingPreviewImageId,
      croppedImageBlobSize: croppedImageBlob?.size,
      croppedImageBlobType: croppedImageBlob?.type,
      editArticleId: editArticleIdRef.current,
      articleToEditId: articleToEdit?.id,
      draftId,
    });

    // Временно отключаем загрузку в наше хранилище
    if (!UPLOAD_PREVIEW_ENABLED) {
      logger.warn('[uploadPreviewImageAsset] Upload preview disabled, returning existing URL');
      // Возвращаем уже выбранный/установленный URL (включая внешний)
      return resolvePreviewUrl();
    }

    if (!croppedImageBlob) {
      logger.debug('[uploadPreviewImageAsset] No cropped image blob, returning existing ID:', { existingPreviewImageId });
      return existingPreviewImageId ? String(existingPreviewImageId) : null;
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
        // Если создаём новую, используем draftId (если есть) или генерируем временный ID
        let currentArticleId = editArticleIdRef.current || articleToEdit?.id || (draftId ? Number(draftId) : undefined);
        
        // Для новой статьи без draftId генерируем временный ID на основе timestamp
        if (!currentArticleId) {
          currentArticleId = `temp-${Date.now()}`;
          logger.debug('[uploadPreviewImageAsset] Generated temporary articleId:', currentArticleId);
        }
        
        logger.debug('[uploadPreviewImageAsset] About to call uploadImage with articleId:', {
          currentArticleId,
          editArticleIdRef: editArticleIdRef.current,
          articleToEditId: articleToEdit?.id,
          draftId,
          draftIdAsNumber: draftId ? Number(draftId) : undefined,
        });
        const result = await uploadImage(file, 'articles', undefined, currentArticleId)
        
        logger.debug('[CreateArticlePage] Preview image uploaded successfully:', { url: result.url })
        setExistingPreviewImageId(result.url)
        setCroppedImageBlob(null)
        return result.url
      } catch (error: any) {
        lastError = error
        const status = getHttpStatus(error)
        logger.error(`[CreateArticlePage] Upload attempt ${attempt} failed:`, {
          error: error.message,
          code: error.code,
          status,
          response: (error as any).response?.data,
        })
        
        // Если это не сетевая ошибка или таймаут, не повторяем
        if (error.code !== 'ECONNABORTED' && error.code !== 'ERR_NETWORK' && status !== 408) {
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
      toast.error(t('createArticle.invalidImageUrl') || t('common.error'))
      return
    }
    setOriginalImageUrl(url)
    setSelectedImageUrl(url)
    setCroppedImageUrl(url)
    setCroppedImageBlob(null)
    setExistingPreviewImageId(url)
    setIsExternalImageDialogOpen(false)
  }, [externalImageUrl, t])

  const handleAddTag = () => {
    const trimmedTag = tagInput.trim()
    if (!trimmedTag) return
    
    // Проверяем лимит количества тегов
    if (tags.length >= MAX_TAGS) {
      toast.error(t('createArticle.maxTagsReached') || 'Maximum tags reached')
      return
    }
    
    if (!tags.includes(trimmedTag)) {
      // Ограничиваем длину тега
      const limitedTag = trimmedTag.slice(0, TAG_MAX_LENGTH)
      if (limitedTag.length < trimmedTag.length) {
        toast.error(t('createArticle.tagTooLong') || 'Tag too long')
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
      getArticle(targetEditId, { realmId: realmId ?? undefined })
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
              toast.error(t('createArticle.editNotAuthorized') || 'Not authorized')
              navigate(`${communityBase}/articles`, { replace: true })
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
            toast.error(t('createArticle.articleNotFound') || 'Article not found')
            navigate(`${communityBase}/articles`, { replace: true })
          }
        })
        .catch((error) => {
          logger.error('[CreateArticlePage] Failed to load article for editing:', error)
          toast.error(t('createArticle.loadError') || 'Error loading article')
          navigate(`${communityBase}/articles`, { replace: true })
        })
        .finally(() => {
          setIsLoadingArticle(false)
        })
    }
  }, [editArticleIdRef, user, isLoadingArticle, articleToEdit, navigate, toast, t])

  // Sync currentStep from URL (e.g. when user clicks step in second panel)
  const stepFromUrl = searchParams.get('step') !== null ? Math.min(2, Math.max(0, parseInt(searchParams.get('step')!, 10) || 0)) : 0
  useEffect(() => {
    setCurrentStep(stepFromUrl)
  }, [stepFromUrl])

  // Reset agreement when leaving tags & rules step (step 2)
  useEffect(() => {
    if (currentStep !== 2) {
      setAgreedToTerms(false)
    }
  }, [currentStep])

  const estimateReadTime = (blocks: Block[]) => {
    const text = getPlainTextFromBlocks(blocks)
    const wordsPerMinute = 200
    const words = text.split(/\s+/).length
    return Math.ceil(words / wordsPerMinute) || 1
  }

  const handleSaveDraft = async () => {
    setShowExitDialog(false)
    logger.debug('[handleSaveDraft] Starting draft save with full context:', {
      hasUser: !!user,
      userId: user?.id,
      titleLength: title.length,
      blocksCount: blocks.length,
      excerptLength: excerpt.length,
      tagsCount: tags.length,
      hasCroppedImageBlob: !!croppedImageBlob,
      existingPreviewImageId,
      isPublishing,
      draftId,
      editArticleId: editArticleIdRef.current,
      articleToEditId: articleToEdit?.id,
    });

    if (!user) {
      toast.error(t('createArticle.authRequired'))
      navigate('/auth')
      return
    }

    // Проверяем cooldown для предотвращения спама
    const now = Date.now()
    const timeSinceLastSave = now - lastDraftSaveTime
    if (timeSinceLastSave < DRAFT_SAVE_COOLDOWN) {
      const remainingTime = Math.ceil((DRAFT_SAVE_COOLDOWN - timeSinceLastSave) / 1000)
      toast.warning(t('createArticle.saveCooldown') || 'Please wait')
      return
    }

    const hasTitle = Boolean(title.trim())
    const plainText = getPlainTextFromBlocks(blocks)
    const hasBody = plainText.length > 0
    const hasExcerpt = Boolean(excerpt.trim())

    if (!hasTitle && !hasBody) {
      toast.error(t('createArticle.addContentFirst'))
      return
    }

    if (!hasExcerpt) {
      toast.error(t('createArticle.excerptRequired') || 'Excerpt required')
      return
    }

    let previewImageUrl: string | null = null
    try {
      logger.debug('[handleSaveDraft] About to call uploadPreviewImageAsset');
      previewImageUrl = await uploadPreviewImageAsset()
      logger.debug('[handleSaveDraft] Preview image upload result:', { 
        previewImageUrl, 
        hasUrl: !!previewImageUrl,
        urlLength: previewImageUrl?.length,
      });
    } catch (error) {
      logger.error('[CreateArticlePage] Preview upload failed, continuing without image:', error)
      const fallback = resolvePreviewUrl()
      previewImageUrl = isBlobUrl(fallback) ? null : fallback
      toast.error(t('createArticle.imageUploadFailed'))
    }
    await saveDraft({ previewImageUrl: previewImageUrl ?? undefined })
    userHasEditedRef.current = false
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

  const handleImageSelection = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    logger.debug('[handleImageSelection] Image selection triggered:', {
      hasFile: !!file,
      fileName: file?.name,
      fileSize: file?.size,
      fileType: file?.type,
      filesCount: event.target.files?.length,
    });

    if (!file) {
      logger.warn('[handleImageSelection] No file selected');
      return;
    }

    if (!file.type.startsWith('image/')) {
      toast.error(t('createArticle.invalidFileType'));
      logger.error('[handleImageSelection] Invalid file type:', { fileType: file.type });
      return;
    }

    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      toast.error(t('createArticle.fileTooLarge'));
      logger.error('[handleImageSelection] File too large:', { fileSize: file.size, maxSize });
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result;
      logger.debug('[handleImageSelection] File read completed:', { 
        hasResult: !!result,
        resultType: typeof result,
        resultLength: result?.toString().length,
      });

      if (typeof result === 'string') {
        // Правильный отзыв blob URL
        if (croppedImageUrl && croppedImageUrl.startsWith('blob:')) {
          URL.revokeObjectURL(croppedImageUrl);
          logger.debug('[handleImageSelection] Revoked old cropped image URL');
        }

        const url = URL.createObjectURL(file);
        logger.debug('[handleImageSelection] Creating object URL:', { 
          url: url.substring(0, 50) + '...',
          fileName: file.name,
        });

        setCroppedImageUrl(null);
        setCroppedImageBlob(null);
        setExistingPreviewImageId(null);
        setOriginalImageUrl(url);
        setSelectedImageUrl(url);
        setCrop({ x: 0, y: 0 });
        setZoom(1);
        setCroppedAreaPixels(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        setIsCropDialogOpen(true);
        setIsProcessingImage(false);

        logger.info('[handleImageSelection] Image states updated:', {
          originalImageUrl: url.substring(0, 50) + '...',
          selectedImageUrl: url.substring(0, 50) + '...',
          croppedImageUrl: null,
          croppedImageBlob: null,
          isCropDialogOpen: true,
        });
      }
    };
    reader.onerror = (error) => {
      logger.error('[handleImageSelection] FileReader error:', error);
      toast.error(t('createArticle.imageLoadError'));
    };
    reader.readAsDataURL(file);
  }, [t]);

  const onCropComplete = useCallback((_croppedArea: Area, croppedPixels: Area) => {
    setCroppedAreaPixels(croppedPixels)
  }, [])

  const handleConfirmCrop = useCallback(async () => {
    const sourceUrl = selectedImageUrl ?? originalImageUrl;
    logger.debug('[handleConfirmCrop] Starting crop confirmation:', {
      hasSourceUrl: !!sourceUrl,
      hasCroppedAreaPixels: !!croppedAreaPixels,
      selectedImageUrl: selectedImageUrl?.substring(0, 50) + '...',
      originalImageUrl: originalImageUrl?.substring(0, 50) + '...',
    });

    if (!sourceUrl || !croppedAreaPixels) {
      logger.error('[handleConfirmCrop] Missing required data:', { 
        hasSourceUrl: !!sourceUrl,
        hasCroppedAreaPixels: !!croppedAreaPixels 
      });
      return;
    }

    try {
      setIsProcessingImage(true);
      logger.debug('[handleConfirmCrop] Creating cropped image blob...');
      const blob = await createCroppedImageBlob(sourceUrl, croppedAreaPixels);
      
      logger.debug('[handleConfirmCrop] Cropped blob created:', {
        blobSize: blob.size,
        blobType: blob.type,
      });

      if (croppedImageUrl) {
        URL.revokeObjectURL(croppedImageUrl);
        logger.debug('[handleConfirmCrop] Revoked old cropped image URL');
      }
      
      const objectUrl = URL.createObjectURL(blob);
      logger.debug('[handleConfirmCrop] Created new object URL:', objectUrl.substring(0, 50) + '...');
      
      setCroppedImageBlob(blob);
      setCroppedImageUrl(objectUrl);
      setIsCropDialogOpen(false);
      setIsProcessingImage(false);
      
      logger.info('[handleConfirmCrop] Crop completed successfully:', {
        blobSize: blob.size,
        blobType: blob.type,
        objectUrl: objectUrl.substring(0, 50) + '...',
      });
    } catch (error) {
      logger.error('[handleConfirmCrop] Failed to crop image:', error);
      toast.error(t('createArticle.imageProcessingFailed'));
    } finally {
      setIsProcessingImage(false);
    }
  }, [croppedAreaPixels, croppedImageUrl, originalImageUrl, selectedImageUrl, toast, t]);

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
    if (loadedDraftIdRef.current === draftIdFromQuery) {
      logger.debug('[CreateArticlePage] Draft already loaded, skipping:', { draftId: draftIdFromQuery })
      return
    }
    let cancelled = false
    loadDraft(draftIdFromQuery).then((data) => {
      if (cancelled || !data) return
      loadedDraftIdRef.current = draftIdFromQuery
      setDraftId(draftIdFromQuery)
      setTitle(data.title)
      setBlocks(data.blocks)
      setExcerpt(data.excerpt)
      setTags(data.tags)
      setDifficulty(data.difficulty)
      const safePreview = data.previewImage && !isBlobUrl(data.previewImage) ? data.previewImage : null
      setExistingPreviewImageId(safePreview || null)
      setCroppedImageBlob(null)
      setCroppedAreaPixels(null)
      if (safePreview) {
        setOriginalImageUrl(safePreview)
        setSelectedImageUrl(safePreview)
        setCroppedImageUrl(safePreview)
        croppedImageUrlRef.current = safePreview
      } else {
        setOriginalImageUrl(null)
        setSelectedImageUrl(null)
        setCroppedImageUrl(null)
      }
      logger.debug('[CreateArticlePage] Draft fields populated successfully')
    })
    return () => {
      cancelled = true
    }
  }, [draftIdFromQuery, loadDraft])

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
        if (latestDraft.previewImage && !isBlobUrl(latestDraft.previewImage)) {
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

      const rawPreview = resolvePreviewUrl()
      const previewImage = isBlobUrl(rawPreview) ? undefined : (rawPreview || undefined)
      
      const draftData = {
        title: currentTitle,
        excerpt: currentExcerpt,
        tags: currentTags,
        difficulty: currentDifficulty,
        previewImage,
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
          const rawPreview = resolvePreviewUrl()
          const previewImage = isBlobUrl(rawPreview) ? undefined : (rawPreview || undefined)
          const localStorageKey = `draft_${currentDraftId || 'new'}`
          const draftData = {
            title: currentTitle,
            excerpt: currentExcerpt,
            tags: currentTags,
            difficulty: currentDifficulty,
            previewImage,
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

          const rawPreview = resolvePreviewUrl()
          if (rawPreview && !isBlobUrl(rawPreview)) {
            draftData.previewImage = rawPreview
            draftData.preview_image = rawPreview
            draftData.cover_url = rawPreview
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
    
    if (!agreedToTerms) {
      toast.warning(t('createArticle.guidelinesTitle'))
      return
    }

    const currentUser = useAuthStore.getState().user

    if (!currentUser) {
      logger.warn('[CreateArticlePage] Publish attempted without user')
      toast.error(t('createArticle.authRequired'))
      navigate('/auth')
      return
    }

    const hasTitle = Boolean(title.trim())
    const hasContent = blocks && blocks.length > 0 && (blocks.length > 1 || (blocks[0] && blocks[0].content && Array.isArray(blocks[0].content) && blocks[0].content.length > 0))
    const hasExcerpt = Boolean(excerpt.trim())

    if (!hasTitle) {
      toast.error(t('createArticle.titleRequired') || 'Title required')
      return
    }

    if (!hasContent) {
      toast.error(t('createArticle.contentRequired') || 'Content required')
      return
    }

    if (!hasExcerpt) {
      toast.error(t('createArticle.excerptRequired') || 'Excerpt required')
      return
    }

    if (bodyCharCount > CONTENT_MAX_LENGTH) {
      toast.error(t('createArticle.contentTooLong') || 'Content too long')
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
        publicationType,
        publishedAt: new Date().toISOString(),
        hubIds: selectedHubIds.length > 0 ? selectedHubIds : undefined,
        realmId: realmId ?? '',
      }

      let resultArticle: Article;

      if (editArticleIdRef.current) {
        resultArticle = await updateArticle(editArticleIdRef.current, articleData)
      } else {
        resultArticle = await createArticle(articleData)
      }

      markPublished()
      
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
        localStorage.removeItem('draft_pending_recovery')
      } catch (e) {
        logger.warn('Failed to clear drafts', e)
      }

      toast.success(t('createArticle.articlePublished'))
      
      navigate(`${communityBase}/articles/${resultArticle.id}`, { replace: true })

    } catch (error: any) {
      logger.error('Publish failed', error)
      const msg = error?.message ?? ''
      const code = error?.code

      // Бизнес-ошибка: превышено количество хабов
      if (msg.includes('3 hubs') || msg.includes('Max 3 hubs')) {
        toast.error(t('createArticle.maxHubsExceeded'))
      }
      // Явная ошибка отсутствия realmId на фронте или в API
      else if (msg === 'Realm is not selected for article creation') {
        toast.error(t('createArticle.error.realmRequired') || t('createArticle.publicationFailed'))
      }
      // Нарушение NOT NULL по колонке realm_id в БД (Postgres 23502)
      else if (code === '23502' && typeof msg === 'string' && msg.includes('realm_id')) {
        toast.error(t('createArticle.error.realmRequired') || t('createArticle.publicationFailed'))
      } else {
        toast.error({ title: t('createArticle.publicationFailed'), description: msg || undefined })
      }
    } finally {
      setIsPublishing(false)
    }
  }


  const steps = [
    { id: 0, label: t('createArticle.steps.content'), icon: FileText, description: t('createArticle.steps.contentDescription') },
    { id: 1, label: t('createArticle.steps.previewAndDescription'), icon: Image, description: t('createArticle.steps.previewAndDescriptionDescription') },
    { id: 2, label: t('createArticle.steps.tagsAndRules'), icon: Image, description: t('createArticle.steps.tagsAndRulesDescription') },
  ]

  const handleNext = () => {
    if (currentStep === 0) {
      if (bodyCharCount > CONTENT_MAX_LENGTH) {
        toast.error(t('createArticle.contentTooLong') || 'Content too long', {
          description: t('createArticle.contentTooLongDescription', { max: CONTENT_MAX_LENGTH }) || `Maximum ${CONTENT_MAX_LENGTH.toLocaleString()} characters allowed`,
        })
        return
      }
    }
    if (currentStep < steps.length - 1) {
      const nextStep = currentStep + 1
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev)
        next.set('step', String(nextStep))
        return next
      })
    }
  }

  const handlePrevious = () => {
    if (currentStep > 0) {
      const prevStep = currentStep - 1
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev)
        next.set('step', String(prevStep))
        return next
      })
    }
  }

  return (
    <div className="min-h-full bg-background flex flex-col">
      {/* Контент с padding: только эта часть ограничена контейнером; панель кнопок — снаружи, на всю ширину, чтобы не обрезалась overflow в #app-shell-scroll. */}
      <div className={cn(
        "flex-1 flex flex-col min-h-0 container pt-4 sm:pt-6 px-4 sm:px-6 pb-0"
      )}>
        <div className="flex-1 min-h-0 flex flex-col w-full">
          <div className="flex-1 min-h-[50vh] transition-all duration-300 ease-in-out pb-24 sm:pb-20">
            {currentStep === 0 && (
              <CreateArticleStepContent
                blocks={blocks}
                onBlocksChange={(newBlocks) => {
                  setBlocks(newBlocks)
                  userHasEditedRef.current = true
                }}
                title={title}
                onTitleChange={(v) => {
                  setTitle(v.slice(0, TITLE_MAX_LENGTH))
                  userHasEditedRef.current = true
                }}
                onUploadMedia={handleUploadMedia}
                onMarkEdited={() => { userHasEditedRef.current = true }}
                getWelcomeBlocks={getWelcomeBlocks}
                t={t}
              />
            )}
            {currentStep === 1 && (
              <CreateArticleStepMeta
                title={title}
                onTitleChange={(v) => { setTitle(v); userHasEditedRef.current = true }}
                excerpt={excerpt}
                onExcerptChange={(v) => { setExcerpt(v); userHasEditedRef.current = true }}
                isTitleFocused={isTitleFocused}
                onTitleFocusChange={setIsTitleFocused}
                isExcerptFocused={isExcerptFocused}
                onExcerptFocusChange={setIsExcerptFocused}
                excerptTextareaRef={excerptTextareaRef}
                onAdjustTextareaHeight={adjustTextareaHeight}
                croppedImageUrl={croppedImageUrl}
                fileInputRef={fileInputRef}
                onImageSelection={handleImageSelection}
                onAdjustCrop={handleAdjustCrop}
                onResetPreviewImage={resetPreviewImage}
                onOpenExternalImageDialog={() => setIsExternalImageDialogOpen(true)}
                originalImageUrl={originalImageUrl}
                uploadPreviewEnabled={UPLOAD_PREVIEW_ENABLED}
                t={t}
              />
            )}
            {currentStep === 2 && (
              <CreateArticleStepPreview
                tags={tags}
                tagInput={tagInput}
                onTagInputChange={setTagInput}
                onAddTag={handleAddTag}
                onRemoveTag={handleRemoveTag}
                difficulty={difficulty}
                onDifficultyChange={setDifficulty}
                publicationType={publicationType}
                onPublicationTypeChange={setPublicationType}
                selectedHubIds={selectedHubIds}
                onHubIdsChange={setSelectedHubIds}
                agreedToTerms={agreedToTerms}
                onAgreedToTermsChange={setAgreedToTerms}
                t={t}
              />
            )}

          </div>

          {/* Счётчик символов контента — над панелью кнопок (только для шага 0) */}
          {currentStep === 0 && (
            <p
              className={cn(
                "text-xs tabular-nums text-right shrink-0 pt-1",
              bodyCharCount > CONTENT_MAX_LENGTH
                  ? "text-destructive"
                  : "text-muted-foreground"
              )}
              aria-live="polite"
            >
              {bodyCharCount.toLocaleString()} / {CONTENT_MAX_LENGTH.toLocaleString()}
            </p>
          )}
        </div>
      </div>

      {/* Статичная панель: полная ширина, прижата к низу; на мобилках скрывается при скролле вниз (prefers-reduced-motion учитывается). */}
      <StickyFormBar
        visible={stickyBarVisible}
        aria-hidden={isMobile && !stickyBarVisible}
      >
              <Button
                variant="outline"
                onClick={handleSaveDraft}
                className="min-h-[44px] min-w-0 gap-1.5 text-sm sm:h-10 sm:gap-2"
              disabled={isSavingDraft || isPublishing || isLoadingDraft || bodyCharCount > CONTENT_MAX_LENGTH}
              >
                <FloppyDisk size={14} className="shrink-0 sm:w-4 sm:h-4" />
                <span className="min-w-0 truncate">
                  {isSavingDraft ? t('settings.profile.saving') : t('draftRecovery.saveToDraft')}
                </span>
              </Button>
              {currentStep > 0 ? (
                <div className="flex min-w-0 flex-nowrap gap-2">
                  <Button
                    variant="outline"
                    onClick={handlePrevious}
                    aria-label={t('createArticle.previous')}
                    className="min-h-[44px] min-w-0 flex-1 justify-center gap-1.5 text-sm sm:gap-2 sm:h-10"
                  >
                    <CaretLeft size={16} className="shrink-0" />
                    <span className="hidden min-w-0 truncate sm:inline">{t('createArticle.previous')}</span>
                  </Button>
                  {currentStep === steps.length - 1 ? (
                    <Button
                      onClick={handlePublish}
                    disabled={isPublishing || isSavingDraft || isLoadingDraft || bodyCharCount > CONTENT_MAX_LENGTH || !agreedToTerms}
                      aria-label={isPublishing ? t('createArticle.publishing') : t('createArticle.publish')}
                      className="min-h-[44px] min-w-0 flex-1 justify-center gap-1.5 text-sm sm:gap-2 sm:h-10"
                    >
                      <Eye size={14} className="shrink-0 sm:w-4 sm:h-4" />
                      <span className="hidden min-w-0 truncate sm:inline">{isPublishing ? t('createArticle.publishing') : t('createArticle.publish')}</span>
                    </Button>
                  ) : (
                    <Button
                      onClick={handleNext}
                    disabled={bodyCharCount > CONTENT_MAX_LENGTH}
                      aria-label={t('createArticle.next')}
                      className="min-h-[44px] min-w-0 flex-1 justify-center gap-1.5 text-sm sm:gap-2 sm:h-10"
                    >
                      <span className="hidden min-w-0 truncate sm:inline">{t('createArticle.next')}</span>
                      <CaretRight size={14} className="shrink-0 sm:w-4 sm:h-4" />
                    </Button>
                  )}
                </div>
              ) : currentStep === steps.length - 1 ? (
                <Button
                  onClick={handlePublish}
                  disabled={isPublishing || isSavingDraft || isLoadingDraft || bodyCharCount > CONTENT_MAX_LENGTH || !agreedToTerms}
                  aria-label={isPublishing ? t('createArticle.publishing') : t('createArticle.publish')}
                  className="min-h-[44px] min-w-0 flex-1 justify-center gap-1.5 text-sm sm:gap-2 sm:h-10"
                >
                  <Eye size={14} className="shrink-0 sm:w-4 sm:h-4" />
                  <span className="hidden min-w-0 truncate sm:inline">{isPublishing ? t('createArticle.publishing') : t('createArticle.publish')}</span>
                </Button>
              ) : (
                <Button
                  onClick={handleNext}
                  disabled={bodyCharCount > CONTENT_MAX_LENGTH}
                  aria-label={t('createArticle.next')}
                  className="min-h-[44px] min-w-0 flex-1 justify-center gap-1.5 text-sm sm:gap-2 sm:h-10"
                >
                  <span className="hidden min-w-0 truncate sm:inline">{t('createArticle.next')}</span>
                  <CaretRight size={14} className="shrink-0 sm:w-4 sm:h-4" />
                </Button>
              )}
      </StickyFormBar>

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
                <X size={16} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto overflow-x-hidden px-6 py-4 min-h-0 min-w-0">
              {showExitDeleteConfirm ? (
                <p className="text-sm text-muted-foreground">{t('draftRecovery.deleteConfirmDescription')}</p>
              ) : (
                <div className="text-sm text-muted-foreground space-y-3" role="region" aria-label={t('draftRecovery.title')}>
                  <p>{t('createArticle.unsavedChangesWarning')}</p>
                  {title && (
                    <div className="flex items-center gap-2 sm:gap-3 text-sm bg-muted/30 p-3 rounded-lg border border-border/50 min-w-0">
                      <FileText size={16} className="shrink-0 text-muted-foreground" aria-hidden />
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
                    <FloppyDisk size={16} className="mr-2 shrink-0" aria-hidden />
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
              <DialogDescription id="exit-unsaved-description" className="sr-only">{t('createArticle.unsavedChangesWarning')}</DialogDescription>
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

