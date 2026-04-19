import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams, useParams, Link, useBlocker } from 'react-router'
import { useCommunityBasePath } from '@/hooks/useRealm'
import { useQueryClient } from '@tanstack/react-query'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { EDITOR_MOBILE_BREAKPOINT } from '@/lib/constants'
import { getHttpStatus } from '@/lib/errors'
import { logger } from '@/lib/logger'
import { removeFromPersistentCache } from '@/lib/queryCache'
import { sanitizeHtml } from '@/lib/sanitize'
import { FloppyDisk, Eye, Plus, ArrowClockwise, XCircle, Crop, CaretRight, CaretLeft, FileText, Tag, Image, User, Clock, WarningCircle, CheckCircle, Link as LinkIcon, X } from '@phosphor-icons/react'
import type { Area } from 'react-easy-crop'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Checkbox } from '@/components/ui/checkbox'
import { toast } from 'sonner'

import { AccountSheet } from '@/components/AccountSheet'
import { BlockNoteArticleEditor } from '@/components/BlockNoteArticleEditor'
import { BlockNoteArticleViewer } from '@/components/BlockNoteArticleViewer'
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
import { useAppShell } from '@/components/app-shell'
import {
  EXCERPT_MAX_LENGTH,
  TITLE_MAX_LENGTH,
  CONTENT_MAX_LENGTH,
  TAG_MAX_LENGTH,
  MAX_TAGS,
  DRAFT_SAVE_COOLDOWN,
  UPLOAD_PREVIEW_ENABLED,
  MAX_IMAGE_SIZE,
} from '@/pages/create-edit/constants'
import { EditArticleStepBasicInfo, EditArticleStepContent, EditArticleStepTags } from '@/pages/create-edit'
import { normalizeRichText, getPlainTextFromHtml, createCroppedImageBlob, getPlainTextFromBlocks } from '@/pages/create-edit/utils'
import { CropPreviewDialog } from '@/components/article-editor/CropPreviewDialog'
import { ArticleEditorMetaFields } from '@/components/article-editor/ArticleEditorMetaFields'

export default function EditArticlePage() {
  const navigate = useNavigate()
  const communityBase = useCommunityBasePath()
  const { setPageTitle } = useAppShell()
  const user = useAuthStore((s) => s.user)
  const registerActivity = useGamificationStore((s) => s.registerActivity)
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const isMobile = useMediaQuery(EDITOR_MOBILE_BREAKPOINT)

  useEffect(() => {
    const label = t('createArticle.editingTitle') || t('common.edit')
    setPageTitle(label)
    return () => setPageTitle(null)
  }, [t, setPageTitle])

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
  const [isSavingDraft, setIsSavingDraft] = useState(false)
  const [isLoadingDraft, setIsLoadingDraft] = useState(false)
  const [draftId, setDraftId] = useState<string | null>(null)
  const [autoSaveTimeout, setAutoSaveTimeout] = useState<ReturnType<typeof setTimeout> | null>(null)
  const [existingPreviewImageId, setExistingPreviewImageId] = useState<string | null>(null)
  const [lastDraftSaveTime, setLastDraftSaveTime] = useState<number>(0)
  const isUnmountingRef = useRef(false) // Флаг для предотвращения создания новых черновиков при размонтировании
  const publishedSuccessfullyRef = useRef(false) // При успешной публикации — не писать в localStorage при unmount, а очистить
  const userHasEditedRef = useRef(false)
  const [showExitDialog, setShowExitDialog] = useState(false)
  const [showExitDeleteConfirm, setShowExitDeleteConfirm] = useState(false)
  const [currentStep, setCurrentStep] = useState(0)
  const [isTitleFocused, setIsTitleFocused] = useState(false)
  const [isExcerptFocused, setIsExcerptFocused] = useState(false)
  const [isContentExpanded, setIsContentExpanded] = useState(false)
  const [shouldShowExpandButton, setShouldShowExpandButton] = useState(false)
  const [agreedToTerms, setAgreedToTerms] = useState(false)
  const [isExternalImageDialogOpen, setIsExternalImageDialogOpen] = useState(false)
  const [externalImageUrl, setExternalImageUrl] = useState('')
  
  // Основные переменные состояния для контента
  const [content, setContent] = useState('')
  const [contentJSON, setContentJSON] = useState<any>(null)
  const editorRef = useRef<any>(null)
  
  const excerptTextareaRef = useRef<HTMLTextAreaElement | null>(null)
  const contentPreviewRef = useRef<HTMLDivElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const originalImageUrlRef = useRef<string | null>(null)
  const selectedImageUrlRef = useRef<string | null>(null)
  const croppedImageUrlRef = useRef<string | null>(null)
  const loadedDraftIdRef = useRef<string | null>(null)

  const effectiveImageUrl = selectedImageUrl ?? originalImageUrl
  const resolvePreviewUrl = useCallback(
    () => existingPreviewImageId || selectedImageUrl || originalImageUrl || null,
    [existingPreviewImageId, selectedImageUrl, originalImageUrl]
  )

  const hasUnsavedChanges = useCallback(() => {
    return userHasEditedRef.current
  }, [])

  const blocker = useBlocker(
    useCallback(
      ({ currentLocation, nextLocation }: { currentLocation: any; nextLocation: any }) => {
        return hasUnsavedChanges() &&
        (currentLocation.pathname !== nextLocation.pathname ||
          currentLocation.search !== nextLocation.search ||
          currentLocation.hash !== nextLocation.hash)
      },
      [hasUnsavedChanges],
    ),
  )

  useEffect(() => {
    if (blocker.state === 'blocked') {
      setShowExitDeleteConfirm(false)
      setShowExitDialog(true)
    }
  }, [blocker.state])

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

  const handleExitContinue = useCallback(() => {
    setShowExitDialog(false)
    setShowExitDeleteConfirm(false)
    if (blocker.state === 'blocked') {
      blocker.reset()
    }
  }, [blocker])

  const handleExitDiscard = useCallback(() => {
    setShowExitDialog(false)
    userHasEditedRef.current = false
    if (blocker.state === 'blocked') {
      blocker.proceed()
    } else {
      navigate(`${communityBase}/articles`, { replace: true })
    }
  }, [blocker, navigate])

  const { id } = useParams<{ id: string }>()
  const [searchParams, setSearchParams] = useSearchParams()
  // Для страницы редактирования используем ID из URL параметра
  const editArticleId = id || null
  const editArticleIdRef = useRef<string | null>(id || null)
  
  useEffect(() => {
    if (id && id !== editArticleIdRef.current) {
      editArticleIdRef.current = id
    }
  }, [id])
  
  // На странице редактирования не используем draft параметры.
  // D1: Draft logic here could be unified with useDraftSync (edit mode) in future if we add articleId binding.
  const draftIdFromQuery = null
  const [isLoadingArticle, setIsLoadingArticle] = useState(false)
  const [articleToEdit, setArticleToEdit] = useState<any>(null)

  // Функция для загрузки медиа в редактор через R2
  const handleUploadMedia = useCallback(async (file: File, _type: 'image' | 'video' | 'audio'): Promise<string> => {
    if (!user) {
      throw new Error('Пользователь не авторизован')
    }

    // Для медиа используем папку 'articles', передаем articleId для правильной структуры папок
    const currentArticleId = editArticleIdRef.current || articleToEdit?.id
    const result = await uploadImage(file, 'articles', undefined, currentArticleId ? Number(currentArticleId) : undefined)
    return result.url
  }, [user, articleToEdit])

  // Обертка с правильной сигнатурой для EditArticleStepContent
  const handleUpload = useCallback(async (file: File): Promise<string> => {
    return handleUploadMedia(file, 'image')
  }, [handleUploadMedia])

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
        const status = getHttpStatus(error)
        logger.error(`[EditArticlePage] Upload attempt ${attempt} failed:`, {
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
  }, [externalImageUrl, toast, t])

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

  // Загрузка статьи для редактирования (обязательно для EditArticlePage)
  useEffect(() => {
    const targetEditId = editArticleIdRef.current || id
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
              (article.author?.username && user.username && article.author.username === user.username)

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

            if (article.hubs?.length) {
              setSelectedHubIds(article.hubs.map((h) => h.id))
            }

            if (article.publicationType && ['article', 'tutorial', 'discuss', 'news'].includes(article.publicationType)) {
              setPublicationType(article.publicationType)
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
            if (article.blockNoteBlocks && article.blockNoteBlocks.length > 0) {
              setBlocks(article.blockNoteBlocks as any)
            } else if (article.content) {
              try {
                const raw = article.content
                if (Array.isArray(raw)) {
                  setBlocks(slateToBlockNote(raw) as any)
                } else if (typeof raw === 'string') {
                   const s = raw.trim()
                   if (s.startsWith('[') || s.startsWith('{')) {
                      const parsed = JSON.parse(s)
                      if (Array.isArray(parsed)) {
                        setBlocks(slateToBlockNote(parsed) as any)
                      } else if (parsed && parsed.format === 'blocknote' && Array.isArray(parsed.blocks)) {
                        setBlocks(parsed.blocks as any)
                      }
                   }
                }
              } catch (error) {
                logger.error('[EditArticlePage] Failed to parse article content:', error)
                setBlocks([])
              }
            }
            
            logger.debug('[EditArticlePage] Article loaded for editing:', { articleId: article.id })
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

  // Check if content is long enough to need collapsing
  useEffect(() => {
    if (currentStep === 4 && contentPreviewRef.current && content.trim()) {
      // Use requestAnimationFrame to ensure content is rendered
      requestAnimationFrame(() => {
        if (contentPreviewRef.current) {
          const height = contentPreviewRef.current.scrollHeight
          setShouldShowExpandButton(height > 600)
          if (height <= 600) {
            setIsContentExpanded(true)
          } else {
            setIsContentExpanded(false)
          }
        }
      })
    } else if (currentStep !== 4) {
      // Reset when leaving review step
      setIsContentExpanded(false)
    }
  }, [content, currentStep])

  // Вставляем иконки и метки в callout блоки на этапе review
  useEffect(() => {
    if (currentStep === 4 && contentPreviewRef.current) {
      // Используем setTimeout, чтобы убедиться, что HTML уже отрендерен
      const timeoutId = setTimeout(() => {
        const calloutBlocks = contentPreviewRef.current?.querySelectorAll('aside[data-type="callout"]')
        calloutBlocks?.forEach((callout) => {
          const aside = callout as HTMLElement
          const iconSvg = aside.getAttribute('data-icon-svg')
          const label = aside.getAttribute('data-label')
          
          // Вставляем иконку
          if (iconSvg) {
            const iconContainer = aside.querySelector('.callout-icon-container')
            const iconSpan = iconContainer?.querySelector('.callout-icon')
            if (iconSpan && !iconSpan.innerHTML.trim()) {
              iconSpan.innerHTML = iconSvg
            }
          }
          
          // Вставляем метку
          if (label) {
            const labelSpan = aside.querySelector('.callout-label')
            if (labelSpan && !labelSpan.textContent?.trim()) {
              labelSpan.textContent = label
            }
          }
        })
      }, 100)
      
      return () => clearTimeout(timeoutId)
    }
  }, [content, currentStep])

  // Вставляем иконки в кнопки копирования code blocks на этапе review
  useEffect(() => {
    if (currentStep === 4 && contentPreviewRef.current) {
      // Используем setTimeout, чтобы убедиться, что HTML уже отрендерен
      const timeoutId = setTimeout(() => {
        const codeBlocks = contentPreviewRef.current?.querySelectorAll('.code-block-wrapper')
        codeBlocks?.forEach((codeBlock) => {
          const wrapper = codeBlock as HTMLElement
          const copyIconSvg = wrapper.getAttribute('data-copy-icon-svg')
          const checkIconSvg = wrapper.getAttribute('data-check-icon-svg')
          const copyBtn = wrapper.querySelector('.code-block-copy-btn')
          
          // Вставляем иконки в кнопку копирования
          if (copyBtn && !copyBtn.innerHTML.trim()) {
            if (copyIconSvg && checkIconSvg) {
              copyBtn.innerHTML = copyIconSvg + checkIconSvg
            }
          }
          
          // Добавляем обработчик копирования
          if (copyBtn && !(copyBtn as any)._copyHandlerAdded) {
            const handler = async (e: Event) => {
              e.preventDefault()
              e.stopPropagation()
              
              const codeElement = wrapper.querySelector('code')
              if (!codeElement) return
              
              const codeContent = codeElement.textContent || codeElement.innerText || ''
              
              try {
                await navigator.clipboard.writeText(codeContent)
                
                // Показываем иконку "галочка"
                const copyIcon = copyBtn.querySelector('.copy-icon')
                const checkIcon = copyBtn.querySelector('.check-icon')
                
                if (copyIcon && checkIcon) {
                  copyIcon.classList.add('hidden')
                  checkIcon.classList.remove('hidden')
                  
                  setTimeout(() => {
                    copyIcon.classList.remove('hidden')
                    checkIcon.classList.add('hidden')
                  }, 2000)
                }
              } catch (err) {
                console.error('Failed to copy code:', err)
              }
            }
            
            copyBtn.addEventListener('click', handler)
            ;(copyBtn as any)._copyHandlerAdded = true
            ;(copyBtn as any)._copyHandler = handler
          }
        })
      }, 100)
      
      return () => {
        clearTimeout(timeoutId)
        // Очищаем обработчики при размонтировании
        const codeBlocks = contentPreviewRef.current?.querySelectorAll('.code-block-wrapper')
        codeBlocks?.forEach((codeBlock) => {
          const copyBtn = codeBlock.querySelector('.code-block-copy-btn')
          if (copyBtn && (copyBtn as any)._copyHandler) {
            copyBtn.removeEventListener('click', (copyBtn as any)._copyHandler)
            delete (copyBtn as any)._copyHandler
            delete (copyBtn as any)._copyHandlerAdded
          }
        })
      }
    }
  }, [content, currentStep])

  // Reset agreement when leaving guidelines step
  useEffect(() => {
    if (currentStep !== 5) {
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
    if (!user || (title.trim().length === 0 && getPlainTextFromBlocks(blocks).trim().length === 0) || isLoadingDraft || isSavingDraft || isLoadingArticle || isUnmountingRef.current) {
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
      
      // Получаем JSON из редактора
      let currentContentJSON = contentJSON
      if (editorRef.current) {
        try {
          currentContentJSON = editorRef.current.getJSON()
        } catch (e) {
          // Игнорируем ошибки
        }
      }
      
      const hasBlockContent = currentBlocks.length > 0 && (currentBlocks.length > 1 || (currentBlocks[0]?.content && Array.isArray(currentBlocks[0].content) && currentBlocks[0].content.length > 0))
      const hasContent = currentTitle.trim() || (typeof currentContentJSON === 'string' ? currentContentJSON.trim() : false) || currentExcerpt.trim() || hasBlockContent
      if (hasContent) {
        const previewImage = resolvePreviewUrl()
        const localStorageKey = `draft_${currentDraftId || 'new'}`
        const localStorageData = {
          title: currentTitle,
          excerpt: currentExcerpt,
          tags: currentTags,
          difficulty: currentDifficulty,
          previewImage: previewImage || undefined,
          contentHTML: content,
          contentJSON: currentContentJSON,
          contentBlocks: currentBlocks,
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
        const currentContentJSON = contentJSON
        const currentExcerpt = excerpt
        const currentTags = tags
        const currentDifficulty = difficulty
        const currentPreviewImage = resolvePreviewUrl()
        const currentDraftId = draftId

        // Removed editorRef usage
        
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
        const draftTitle = currentTitle.trim() || t('createArticle.untitledDraft');
        // Убеждаемся, что title имеет минимум 10 символов для черновика (если меньше, добавляем пробелы)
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
            contentHTML: currentContentJSON,
            contentJSON: currentContentJSON,
            contentBlocks: currentBlocks,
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
            const retryContent = content
            const retryExcerpt = excerpt
            const retryTags = tags
            const retryDifficulty = difficulty
            const retryPreviewImage = resolvePreviewUrl()
            const retryDraftId = draftId
            
            // Получаем JSON из редактора
            let retryEditorJSON: any = null
            if (editorRef.current) {
              try {
                retryEditorJSON = editorRef.current.getJSON()
              } catch (e) {
                logger.warn('[CreateArticlePage] Failed to get JSON for retry:', e)
              }
            }
            
            const retryFinalContentJSON = retryEditorJSON || contentJSON
            
            // Создаем contentDocument
            let retryContentDocument: any[] = []
            if (retryFinalContentJSON && retryFinalContentJSON.type === 'doc' && Array.isArray(retryFinalContentJSON.content)) {
              retryContentDocument = retryFinalContentJSON.content.map((node: any) => {
                if (node.type === 'paragraph' && Array.isArray(node.content)) {
                  const children = node.content
                    .filter((child: any) => child.type === 'text')
                    .map((child: any) => ({ text: child.text || '' }))
                  return {
                    type: 'paragraph',
                    children: children.length > 0 ? children : [{ text: '' }],
                  }
                }
                return {
                  type: 'paragraph',
                  children: [{ text: '' }],
                }
              }).filter((block: any) => block !== null)
            } else if (Array.isArray(retryFinalContentJSON)) {
              retryContentDocument = retryFinalContentJSON
            } else {
              const plainText = getPlainTextFromHtml(retryContent)
              retryContentDocument = [
                {
                  type: 'paragraph',
                  children: [{ text: plainText || '' }],
                },
              ]
            }
            
            if (!Array.isArray(retryContentDocument) || retryContentDocument.length === 0) {
              retryContentDocument = [
                {
                  type: 'paragraph',
                  children: [{ text: '' }],
                },
              ]
            }
            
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
            
            const retryDraftData: any = {
              title: retryFinalDraftTitle,
              content: retryContentDocument,
              excerpt: retryExcerpt.trim() || ' ',
              tags: retryTags,
              difficulty: mapDifficultyToBackend(retryDifficulty),
            }
            
            if (retryPreviewImage) {
              retryDraftData.previewImage = retryPreviewImage
              retryDraftData.preview_image = retryPreviewImage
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
  }, [title, content, contentJSON, excerpt, tags, difficulty, existingPreviewImageId, draftId, user, isLoadingDraft, isSavingDraft, isLoadingArticle])


  const estimateReadTime = (content: string) => {
    const wordsPerMinute = 200
    const words = content.split(/\s+/).length
    return Math.ceil(words / wordsPerMinute) || 1
  }

  const handleSaveDraft = async () => {
    const currentUser = useAuthStore.getState().user

    if (!currentUser) {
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
        toast.error(t('createArticle.imageUploadFailed'))
        // НЕ прерываем сохранение - продолжаем без изображения
      }

      // Removed editorRef usage
      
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

      // Помечаем черновик как намеренно сохраненный и очищаем localStorage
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
        logger.warn('[EditArticlePage] Failed to set intentionally saved flag:', e)
      }

      toast.success(t('createArticle.draftSaved'))
    } catch (error: unknown) {
      logger.error('Failed to save draft', error)
      const message =
        typeof error === 'object' && error && 'response' in error
          ? (error as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message
          : error instanceof Error
            ? error.message
            : undefined
      toast.error(message || t('createArticle.unableToSaveDraft'))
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
      toast.error(t('createArticle.unsupportedFile'))
      return
    }

    // Валидация размера файла (2 МБ)
    if (file.size > MAX_IMAGE_SIZE) {
      toast.error(t('createArticle.fileTooLarge') || 'File too large')
      event.target.value = ''
      return
    }

    resetPreviewImage()

    const url = URL.createObjectURL(file)
    setOriginalImageUrl(url)
    setSelectedImageUrl(url)
    setCrop({ x: 0, y: 0 })
    setZoom(1)
    setCroppedAreaPixels(null)
    setIsCropDialogOpen(true)
    event.target.value = ''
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
      toast.error(t('createArticle.imageProcessingFailed'))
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
    // На странице редактирования не загружаем черновики (draftIdFromQuery всегда null)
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
      // На странице редактирования draftIdFromQuery всегда null, поэтому этот код не выполнится
      if (!draftIdFromQuery) {
        setIsLoadingDraft(false)
        return
      }
      
      setIsLoadingDraft(true)
      try {
        // Строгая проверка типа для TypeScript
        if (draftIdFromQuery === null || draftIdFromQuery === undefined || typeof draftIdFromQuery !== 'string') {
          setIsLoadingDraft(false)
          return
        }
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
        
        // Используем contentJSON если есть, иначе конвертируем HTML
        if (draft.contentJSON) {
          logger.debug('[CreateArticlePage] Using contentJSON for editor initialization', {
            hasType: !!draft.contentJSON.type,
            type: draft.contentJSON.type,
            isArray: Array.isArray(draft.contentJSON),
            hasDocument: !!(draft.contentJSON.document || draft.contentJSON.document)
          })
          
          // Преобразуем contentJSON в формат TipTap (type: 'doc'), если он не в правильном формате
          let tipTapContentJSON = draft.contentJSON
          
          // Если это уже формат TipTap (type: 'doc'), используем как есть
          if (tipTapContentJSON.type === 'doc' && Array.isArray(tipTapContentJSON.content)) {
            // Уже правильный формат
          } else {
            // Нужно преобразовать в формат TipTap
            try {
              // const { slateToProseMirror } = await import('@/lib/slate-to-prosemirror') // Removed - TipTap dependencies deleted
              // tipTapContentJSON = slateToProseMirror(draft.contentJSON)
              tipTapContentJSON = { type: 'doc', content: [] }; // Empty ProseMirror doc since TipTap is removed
              logger.debug('[CreateArticlePage] Using empty ProseMirror doc (TipTap removed)')
            } catch (e) {
              logger.warn('[CreateArticlePage] Failed to convert contentJSON to TipTap format:', e)
              // Если не удалось преобразовать, пробуем использовать как есть
            }
          }
          
          setContentJSON(tipTapContentJSON)
          // Конвертируем в HTML для отображения
          // const { slateToHtml } = await import('@/lib/slate-to-html') // Removed - TipTap dependencies deleted
          // const html = slateToHtml(draft.contentJSON)
          const html = '' // Empty HTML since slate-to-html is removed
          setContent(html)
        } else if (draft.content) {
          logger.debug('[CreateArticlePage] Converting content to normalized format')
          const normalized = normalizeRichText(draft.content)
          setContent(normalized)
          // Устанавливаем contentJSON как null, редактор будет использовать HTML напрямую
          setContentJSON(null)
        } else {
          logger.debug('[CreateArticlePage] No content found, clearing fields')
          setContent('')
          setContentJSON(null)
        }
        
        setExcerpt(draft.excerpt ?? '')
        setTags(draft.tags ?? [])
        const nextDifficulty =
          draft.difficulty && ['beginner', 'intermediate', 'advanced'].includes(draft.difficulty)
            ? (draft.difficulty as typeof difficulty)
            : 'intermediate'
        setDifficulty(nextDifficulty)
        setExistingPreviewImageId(draft.previewImage || null)
        setOriginalImageUrl(null)
        setSelectedImageUrl(null)
        setCroppedImageBlob(null)
        setCroppedAreaPixels(null)
        if (draft.previewImage) {
          setCroppedImageUrl(draft.previewImage)
          croppedImageUrlRef.current = draft.previewImage
        }
        
        logger.debug('[CreateArticlePage] Draft fields populated successfully')
      } catch (error) {
        logger.error('[CreateArticlePage] Failed to load draft:', error)
        if (!cancelled) {
          toast.error(t('createArticle.unableToLoadDraft'))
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

  // На странице редактирования не восстанавливаем из localStorage (загружаем статью из БД)
  // Этот useEffect намеренно пустой для EditArticlePage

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
      // Получаем актуальные значения из state
      const currentTitle = title
      const currentBlocks = blocks
      const currentExcerpt = excerpt
      const currentTags = tags
      const currentDifficulty = difficulty
      const currentDraftId = draftId
      
      // Получаем JSON из редактора, если он доступен
      let currentContentJSON = contentJSON
      if (editorRef.current) {
        try {
          currentContentJSON = editorRef.current.getJSON()
        } catch (e) {
          logger.warn('[CreateArticlePage] Failed to get JSON from editor:', e)
        }
      }
      
      const hasBlockContent = currentBlocks.length > 0 && (currentBlocks.length > 1 || (currentBlocks[0]?.content && Array.isArray(currentBlocks[0].content) && currentBlocks[0].content.length > 0))
      const hasContent = currentTitle.trim() || (typeof currentContentJSON === 'string' ? currentContentJSON.trim() : false) || currentExcerpt.trim() || hasBlockContent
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
        contentHTML: currentContentJSON,
        contentJSON: currentContentJSON,
        contentBlocks: currentBlocks,
        draftId: currentDraftId,
        savedAt: new Date().toISOString(),
      }
      
      const localStorageKey = `draft_${currentDraftId || 'new'}`
      localStorage.setItem(localStorageKey, JSON.stringify(draftData))
      logger.debug('[CreateArticlePage] Saved draft to localStorage:', { key: localStorageKey, hasContent: true })
    } catch (error) {
      logger.warn('[CreateArticlePage] Failed to save draft to localStorage:', error)
    }
  }, [title, content, excerpt, tags, difficulty, draftId, contentJSON, resolvePreviewUrl])

  // На странице редактирования не отслеживаем навигацию (это только для /create)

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

  // Сохранение при размонтировании компонента (выход со страницы)
  // ВАЖНО: Этот useEffect должен быть последним, чтобы сохранить все актуальные данные
  useEffect(() => {
    return () => {
      // Устанавливаем флаг размонтирования, чтобы предотвратить создание новых черновиков
      isUnmountingRef.current = true

      // После успешной публикации — только очищаем localStorage, не пишем черновик
      if (publishedSuccessfullyRef.current) {
        try {
          Object.keys(localStorage).filter(k => k.startsWith('draft_')).forEach(k => localStorage.removeItem(k))
          localStorage.removeItem('draft_pending_recovery')
          logger.debug('[EditArticlePage] Cleared draft localStorage on unmount (published successfully)')
        } catch (e) {
          logger.warn('[EditArticlePage] Failed to clear localStorage on unmount after publish', e)
        }
        return
      }
      
      // Получаем актуальные значения напрямую из refs и state для надежного сохранения
      try {
        const currentTitle = title
        const currentBlocks = blocks
        const currentExcerpt = excerpt
        const currentTags = tags
        const currentDifficulty = difficulty
        const currentDraftId = draftId
        
        // Получаем JSON из редактора
        let currentContentJSON = contentJSON
        if (editorRef.current) {
          try {
            currentContentJSON = editorRef.current.getJSON()
          } catch (e) {
            // Игнорируем ошибки при размонтировании
          }
        }
        
        const hasBlockContent = currentBlocks.length > 0 && (currentBlocks.length > 1 || (currentBlocks[0]?.content && Array.isArray(currentBlocks[0].content) && currentBlocks[0].content.length > 0))
        const hasContent = currentTitle.trim() || (typeof currentContentJSON === 'string' ? currentContentJSON.trim() : false) || currentExcerpt.trim() || hasBlockContent
        if (hasContent) {
          const previewImage = resolvePreviewUrl()
          const localStorageKey = `draft_${currentDraftId || 'new'}`
          const draftData = {
            title: currentTitle,
            excerpt: currentExcerpt,
            tags: currentTags,
            difficulty: currentDifficulty,
            previewImage: previewImage || undefined,
            contentHTML: currentContentJSON,
            contentJSON: currentContentJSON,
            contentBlocks: currentBlocks,
            draftId: currentDraftId,
            savedAt: new Date().toISOString(),
          }
          // Синхронное сохранение в localStorage для надежности
          localStorage.setItem(localStorageKey, JSON.stringify(draftData))
          logger.debug('[CreateArticlePage] Saved draft to localStorage on unmount:', { 
            key: localStorageKey, 
            hasContent: true,
            pathname: window.location.pathname
          })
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
          
          // Получаем JSON из редактора
          let currentContentJSON = contentJSON
          if (editorRef.current) {
            try {
              currentContentJSON = editorRef.current.getJSON()
            } catch (e) {
              // Игнорируем ошибки при размонтировании
            }
          }
          
          const hasBlockContent = currentBlocks.length > 0 && (currentBlocks.length > 1 || (currentBlocks[0]?.content && Array.isArray(currentBlocks[0].content) && currentBlocks[0].content.length > 0))
          const hasContent = currentTitle.trim() || (typeof currentContentJSON === 'string' ? currentContentJSON.trim() : false) || currentExcerpt.trim() || hasBlockContent
          if (!hasContent) {
            return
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
          
          const contentPayload = {
            format: 'blocknote',
            blocks: currentBlocks
          }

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
  }, [user, draftId, title, content, excerpt, tags, difficulty, contentJSON, saveToLocalStorage, resolvePreviewUrl, t])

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
      toast.error(t('createArticle.authRequired'))
      navigate('/auth')
      return
    }

    const hasTitle = Boolean(title.trim())
    const plainText = getPlainTextFromBlocks(blocks)
    const hasBody = plainText.length > 0
    const hasExcerpt = Boolean(excerpt.trim())

    logger.debug('[CreateArticlePage] Validation check:', {
      hasTitle,
      hasBody,
      hasExcerpt,
      titleLength: title.trim().length,
      contentLength: plainText.length,
      excerptLength: excerpt.trim().length,
    })

    if (!hasTitle) {
      logger.warn('[CreateArticlePage] Validation failed: missing title')
      toast.error(t('createArticle.titleRequired') || 'Title required')
      return
    }

    if (!hasBody) {
      logger.warn('[CreateArticlePage] Validation failed: missing content')
      toast.error(t('createArticle.contentRequired') || 'Content required')
      return
    }

    if (!hasExcerpt) {
      logger.warn('[CreateArticlePage] Validation failed: missing excerpt')
      toast.error(t('createArticle.excerptRequired') || 'Excerpt required')
      return
    }

    if (plainText.length > CONTENT_MAX_LENGTH) {
      toast.error(t('createArticle.contentTooLong') || 'Content too long')
      return
    }

    logger.debug('[CreateArticlePage] Starting publish process')
    setIsPublishing(true)

    try {
      logger.debug('[CreateArticlePage] Step 1: Uploading preview image...')
      let previewImageUrl: string | null = null

      try {
        previewImageUrl = await uploadPreviewImageAsset()
        logger.debug('[CreateArticlePage] Preview image uploaded:', { url: previewImageUrl })
      } catch (error) {
        logger.error('[CreateArticlePage] Preview upload failed, using existing or continuing without:', error)
        // Используем existingPreviewImageId если есть, иначе продолжаем без изображения
        previewImageUrl = resolvePreviewUrl()
        if (!previewImageUrl) {
        toast.error(t('createArticle.imageUploadFailed'))
          // НЕ прерываем публикацию - продолжаем без изображения
        } else {
          logger.debug('[CreateArticlePage] Using existing preview image:', { url: previewImageUrl })
        }
      }

      // BlockNote uses state 'blocks'
      logger.debug('[CreateArticlePage] Step 2: Using blocks from state...')
      
      // BlockNote check
      if (blocks.length === 0) {
        logger.error('[CreateArticlePage] No blocks content')
          toast.error(t('createArticle.editorNotReady'))
        setIsPublishing(false)
        return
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

      const contentPayload = {
        format: 'blocknote',
        blocks: blocks
      }

      const articleData: any = {
        title: title.trim(),
        content: contentPayload,
        excerpt: excerpt.trim(),
        tags,
        difficulty: mapDifficultyToBackend(difficulty),
        publicationType,
        hubIds: selectedHubIds,
      }

      // Добавляем previewImage только если он есть (опциональное поле)
      if (previewImageUrl) {
        articleData.previewImage = previewImageUrl
        articleData.preview_image = previewImageUrl // snake_case для бэка
      }

      logger.debug('[CreateArticlePage] Article data prepared:', {
        title: articleData.title,
        contentLength: blocks.length,
        excerpt: articleData.excerpt,
        excerptLength: articleData.excerpt.length,
        tags: articleData.tags,
        difficulty: articleData.difficulty,
        previewImage: articleData.previewImage,
        hasPreviewImage: !!articleData.previewImage,
        previewImageUrl: previewImageUrl,
        existingPreviewImageId: existingPreviewImageId,
      })

      let publishedArticle
      let wasUpdated = false

      // Жёстко: если есть edit-id, только обновляем существующую запись (не создаём новую)
      const editingTargetId =
        editArticleIdRef.current ||
        (articleToEdit?.id ? String(articleToEdit.id) : null) ||
        editArticleId ||
        id ||
        null

      const isEditMode = Boolean(editingTargetId)

      if (isEditMode) {
        if (!editingTargetId) {
          toast.error(t('createArticle.articleNotFound') || 'Article not found', {
            description: t('createArticle.articleNotFoundDescription') || 'The article you are trying to edit does not exist',
          })
          setIsPublishing(false)
          return
        }

        publishedArticle = await updateArticle(editingTargetId, {
                ...articleData,
          publishedAt: articleToEdit?.publishedAt || new Date().toISOString(),
              })
        wasUpdated = true
      } else if (draftId) {
        // Обновляем по draftId (обратная совместимость)
        publishedArticle = await updateArticle(String(draftId), {
                ...articleData,
                publishedAt: new Date().toISOString(),
        })
        wasUpdated = true
      } else {
        // Создаем новую статью
        publishedArticle = await createArticle({
            ...articleData,
            publishedAt: new Date().toISOString(),
          })
      }
      
      // После успешной публикации инвалидируем кэш списка и трендовых статей,
      // чтобы на HomePage новые статьи появились сразу, без жесткого перезагруза.
      queryClient.removeQueries({ queryKey: ['articles'] })
      queryClient.removeQueries({ queryKey: ['trending-articles'] })
      // Удаляем из персистентного кеша, чтобы при перезагрузке не восстанавливались устаревшие данные
      removeFromPersistentCache('articles', 'trending-articles', 'trending-articles-snapshot')
      // Сбрасываем кэш страницы статьи, чтобы при переходе на /article/:id подтянулась новая версия
      queryClient.removeQueries({ queryKey: ['article', String(publishedArticle.id)] })

      registerActivity('publish_article')
      
      // id - это строковое представление числового Strapi id
      const articleId = publishedArticle.id

      // Не даём unmount-эффекту записать черновик в localStorage после успешной публикации
      publishedSuccessfullyRef.current = true
      
      logger.debug('[CreateArticlePage] Article published:', {
        id: publishedArticle.id,
        articleId,
      })

      toast.success(wasUpdated
          ? t('createArticle.success.updated') || 'Article updated'
          : t('createArticle.articlePublished'))
      resetPreviewImage()
      setTitle('')
      setContent('')
      setExcerpt('')
      setTags([])
      setTagInput('')
      setDifficulty('intermediate')
      setDraftId(null)
      setExistingPreviewImageId(null)

      const nextParams = new URLSearchParams(searchParams)
      nextParams.delete('draft')
      setSearchParams(nextParams, { replace: true })
      loadedDraftIdRef.current = null

      // Небольшая задержка перед навигацией, чтобы дать время базе данных синхронизироваться
      // Это особенно важно для только что созданных статей
      await new Promise(resolve => setTimeout(resolve, 200))

      // Очищаем localStorage после задержки; replace — чтобы Back с статьи вёл на ленту, а не в редактор
      try {
        Object.keys(localStorage).filter(k => k.startsWith('draft_')).forEach(k => localStorage.removeItem(k))
        localStorage.removeItem('draft_pending_recovery')
        logger.debug('[EditArticlePage] Cleared draft localStorage after publish')
      } catch (e) {
        logger.warn('[EditArticlePage] Failed to clear localStorage after publish:', e)
      }
      
      navigate(`${communityBase}/articles/${articleId}`, { replace: true })
    } catch (error: unknown) {
      // Логируем полную информацию об ошибке
      logger.error('[CreateArticlePage] Failed to publish article:', {
        error,
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        errorType: typeof error,
        errorKeys: error && typeof error === 'object' ? Object.keys(error) : [],
        response: (error as any)?.response,
        responseData: (error as any)?.response?.data,
        responseErrors: (error as any)?.response?.errors,
      });
      
      // Извлекаем сообщение об ошибке из ответа API
      let message: string | undefined = undefined
      if (error && typeof error === 'object' && 'response' in error) {
        const response = (error as any).response
        if (response?.errors && Array.isArray(response.errors) && response.errors.length > 0) {
          // Ошибки API
          message = response.errors.map((e: any) => e.message).join(', ')
        } else if (response?.data?.error?.message) {
          message = response.data.error.message
        } else if (response?.data?.message) {
          message = response.data.message
        }
      }
      
      if (!message && error instanceof Error) {
        message = error.message
      }
      
      if (!message) {
        message = t('createArticle.publicationFailedDescription')
      }
      if (message && (message.includes('3 hubs') || message.includes('Max 3 hubs'))) {
        message = t('createArticle.maxHubsExceeded')
      }
      toast.error(message || t('createArticle.publicationFailed'))
    } finally {
      setIsPublishing(false)
    }
  }

  const steps = [
    {
      id: 0,
      label: t('createArticle.steps.basicInfo'),
      icon: FileText,
      description: t('createArticle.steps.basicInfoDescription'),
    },
    {
      id: 1,
      label: t('createArticle.steps.content'),
      icon: FileText,
      description: t('createArticle.steps.contentDescription'),
    },
    {
      id: 2,
      label: t('createArticle.steps.metadata'),
      icon: Tag,
      description: t('createArticle.steps.metadataDescription'),
    },
    {
      id: 3,
      label: t('createArticle.steps.preview'),
      icon: Image,
      description: t('createArticle.steps.previewDescription'),
    },
    {
      id: 4,
      label: t('createArticle.steps.review'),
      icon: Eye,
      description: t('createArticle.steps.reviewDescription'),
    },
    {
      id: 5,
      label: t('createArticle.steps.guidelines'),
      icon: WarningCircle,
      description: t('createArticle.steps.guidelinesDescription'),
    },
  ]

  const handleNext = () => {
    if (currentStep === 1) {
      const bodyCharCount = getPlainTextFromBlocks(blocks).length
      if (bodyCharCount > CONTENT_MAX_LENGTH) {
        toast.error(t('createArticle.contentTooLong') || 'Content too long', {
          description: t('createArticle.contentTooLongDescription', { max: CONTENT_MAX_LENGTH }) || `Maximum ${CONTENT_MAX_LENGTH.toLocaleString()} characters allowed`,
        })
        return
      }
    }
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1)
    } else {
      // Циклическое переключение: с последнего шага переходим на первый
      setCurrentStep(0)
    }
  }

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1)
    } else {
      // Циклическое переключение: с первого шага переходим на последний
      setCurrentStep(steps.length - 1)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container pt-4 sm:pt-8 pb-4 sm:pb-6 px-4 sm:px-6">
        {/* Navigation Strip - Modern Design */}
        <div className="mb-6 sm:mb-12">
          {/* Step Name - Above the navigation */}
          <div className="mb-3 text-center">
            <h2 className="text-base sm:text-lg font-semibold text-foreground">
              {steps[currentStep]?.label || ''}
            </h2>
            {steps[currentStep]?.description && (
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                {steps[currentStep].description}
              </p>
            )}
          </div>

          {/* Navigation Strip with Arrows and Progress Bar */}
          <div className="flex items-center justify-center gap-2 sm:gap-4">
            {/* Previous Button */}
            <button
              type="button"
              onClick={handlePrevious}
              className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full border-2 border-primary/40 bg-background text-primary hover:bg-primary/10 hover:border-primary cursor-pointer transition-all duration-200"
              aria-label={t('common.previous')}
            >
              <CaretLeft size={20} className="sm:w-6 sm:h-6" />
            </button>

            {/* Progress Bar Container */}
            <div className="flex-1 max-w-md h-2 sm:h-3 bg-muted rounded-full overflow-hidden relative">
              <div
                className="h-full bg-primary transition-all duration-300 rounded-full"
                style={{
                  width: `${((currentStep + 1) / steps.length) * 100}%`,
                }}
              />
            </div>

            {/* Next Button */}
            <button
              type="button"
              onClick={handleNext}
              className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full border-2 border-primary/40 bg-background text-primary hover:bg-primary/10 hover:border-primary cursor-pointer transition-all duration-200"
              aria-label={t('common.next')}
            >
              <CaretRight size={20} className="sm:w-6 sm:h-6" />
            </button>
          </div>

          {/* Current Step Indicator - Below the navigation */}
          <div className="mt-3 text-center">
            <span className="text-sm sm:text-base text-muted-foreground font-medium">
              {currentStep + 1} / {steps.length}
            </span>
          </div>
        </div>

        {/* Content Area - Full Width with Steps */}
        <div className="w-full">
          <div
            className="transition-all duration-300 ease-in-out"
            style={{
              opacity: 1,
              transform: 'translateX(0)',
            }}
          >
            {currentStep === 0 && (
              <EditArticleStepBasicInfo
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
                t={t}
              />
            )}
            {currentStep === 1 && (
              <EditArticleStepContent
                blocks={blocks}
                onBlocksChange={(newBlocks) => {
                  setBlocks(newBlocks)
                  publishedSuccessfullyRef.current = false
                  userHasEditedRef.current = true
                }}
                onUploadMedia={handleUpload}
              />
            )}
            {currentStep === 2 && (
              <EditArticleStepTags
                tags={tags}
                tagInput={tagInput}
                onTagInputChange={(v) => { setTagInput(v); userHasEditedRef.current = true }}
                onAddTag={handleAddTag}
                onRemoveTag={handleRemoveTag}
                difficulty={difficulty}
                onDifficultyChange={(v) => { setDifficulty(v); userHasEditedRef.current = true }}
                publicationType={publicationType}
                onPublicationTypeChange={(v) => { setPublicationType(v); userHasEditedRef.current = true }}
                selectedHubIds={selectedHubIds}
                onHubIdsChange={(v) => { setSelectedHubIds(v); userHasEditedRef.current = true }}
              />
            )}

            {/* Step 3: Preview Image */}
            {currentStep === 3 && (
              <div className="space-y-4 sm:space-y-6 animate-in fade-in-0 slide-in-from-right-4 duration-300">
          <Card>
            <CardHeader className="p-4 sm:p-6">
                    <CardTitle className="text-base sm:text-lg flex items-center gap-1.5 sm:gap-2">
                      <Image size={16} className="sm:w-5 sm:h-5" />
                      {t('createArticle.previewImageTitle')}
                    </CardTitle>
                    <p className="text-xs sm:text-sm text-muted-foreground">
                      {t('createArticle.previewImageDescription')}
                    </p>
            </CardHeader>
            <CardContent className="space-y-4 sm:space-y-5 p-4 sm:p-6 pt-0">
              {croppedImageUrl ? (
                <>
                  <div className="relative overflow-hidden rounded-xl border border-border/60 bg-muted/20">
                    <img
                      loading="lazy"
                      src={croppedImageUrl}
                      alt="Article preview"
                      className="aspect-video w-full object-cover"
                    />
                    <div className="pointer-events-none absolute bottom-2 sm:bottom-4 left-2 sm:left-4 hidden items-center gap-1.5 sm:gap-2 rounded-full border border-border/50 bg-background/80 px-2 sm:px-3 py-0.5 sm:py-1 text-[10px] sm:text-xs font-medium text-muted-foreground shadow-sm backdrop-blur sm:flex">
                      <Badge variant="secondary" className="rounded-sm px-1.5 sm:px-2 py-0.5 uppercase tracking-wide text-[9px] sm:text-[10px]">
                        16:9
                      </Badge>
                      {t('createArticle.perfectForSocial')}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <Button
                      variant="outline"
                      className="gap-1.5 sm:gap-2 h-8 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm"
                      onClick={handleAdjustCrop}
                      disabled={!originalImageUrl || !UPLOAD_PREVIEW_ENABLED}
                    >
                      <Crop className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      {t('createArticle.adjustCrop')}
                    </Button>
                    <Button
                      variant="outline"
                      className="gap-1.5 sm:gap-2 h-8 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={!UPLOAD_PREVIEW_ENABLED}
                    >
                      <ArrowClockwise size={14} className="sm:w-4 sm:h-4" />
                      {t('createArticle.replaceImage')}
                    </Button>
                    <Button
                      variant="outline"
                      className="gap-1.5 sm:gap-2 h-8 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm"
                      onClick={() => setIsExternalImageDialogOpen(true)}
                    >
                      <LinkIcon size={14} className="sm:w-4 sm:h-4" />
                      {t('createArticle.useExternalImage') || 'Use external URL'}
                    </Button>
                    <Button
                      variant="ghost"
                      className="gap-1.5 sm:gap-2 h-8 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm text-destructive hover:text-destructive"
                      onClick={resetPreviewImage}
                    >
                      <XCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      {t('createArticle.removeImage')}
                    </Button>
                  </div>
                  <p className="text-[10px] sm:text-xs text-muted-foreground">
                    {t('createArticle.imageUploadHint')}
                  </p>
                </>
              ) : (
                      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-muted-foreground/40 bg-surface-subtle px-4 sm:px-6 py-12 sm:py-16 text-center">
                        <div className="flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-full bg-muted/40">
                          <Plus size={32} className="sm:w-10 sm:h-10 text-muted-foreground" />
                  </div>
                        <h4 className="mt-4 sm:mt-6 text-base sm:text-lg font-semibold">{t('createArticle.addHeroImage')}</h4>
                        <p className="mt-2 max-w-md text-xs sm:text-sm text-muted-foreground">
                          {t('createArticle.addHeroImageDescription')}
                  </p>
                  <Button
                    className="mt-4 sm:mt-6 gap-1.5 sm:gap-2 h-9 sm:h-10 text-xs sm:text-sm"
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={!UPLOAD_PREVIEW_ENABLED}
                  >
                    <Plus size={14} className="sm:w-4 sm:h-4" />
                    {t('createArticle.uploadImage')}
                  </Button>
                  <Button
                    className="mt-2 gap-1.5 sm:gap-2 h-9 sm:h-10 text-xs sm:text-sm"
                    variant="ghost"
                    onClick={() => setIsExternalImageDialogOpen(true)}
                  >
                    <LinkIcon size={14} className="sm:w-4 sm:h-4" />
                    {t('createArticle.useExternalImage') || 'Use external URL'}
                  </Button>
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
              <Dialog open={isExternalImageDialogOpen} onOpenChange={setIsExternalImageDialogOpen}>
                <DialogContent className="max-w-lg">
                  <DialogHeader>
                    <DialogTitle>{t('createArticle.externalImageTitle') || 'Use external image URL'}</DialogTitle>
                    <DialogDescription>
                      {t('createArticle.externalImageDescription') ||
                        'Paste a direct image link (https) from a trusted host. The image will be displayed without uploading to our storage.'}
                      {!UPLOAD_PREVIEW_ENABLED && (
                        <div className="mt-2 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
                          {t('createArticle.uploadDisabledNotice') || 'Direct uploads are temporarily disabled. Use an external image URL.'}
                        </div>
                      )}
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-3 sm:space-y-4">
                    <div className="space-y-1">
                      <Label htmlFor="external-image-url">{t('createArticle.externalImageLabel') || 'Image URL'}</Label>
                      <Input
                        id="external-image-url"
                        placeholder="https://example.com/image.jpg"
                        value={externalImageUrl}
                        onChange={(e) => setExternalImageUrl(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <p className="text-xs text-muted-foreground">
                        {t('createArticle.externalImagePresets') || 'Popular hosts:'}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {[
                          'https://i.imgur.com/example.jpg',
                          'https://res.cloudinary.com/<cloud>/image/upload/v123/sample.jpg',
                          'https://images.unsplash.com/photo-123?w=1200',
                          'https://your-supabase-project.supabase.co/storage/v1/object/public/bucket/path.jpg',
                        ].map((url) => (
                          <Button
                            key={url}
                            type="button"
                            variant="outline"
                            size="sm"
                            className="text-[11px] sm:text-xs"
                            onClick={() => setExternalImageUrl(url)}
                          >
                            {url.replace(/^https?:\/\//, '')}
                          </Button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <DialogFooter className="flex justify-end gap-2">
                    <Button variant="ghost" onClick={() => setIsExternalImageDialogOpen(false)}>
                      {t('common.cancel') || 'Cancel'}
                    </Button>
                    <Button onClick={applyExternalImageUrl}>{t('common.apply') || 'Apply'}</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>
        </div>
            )}

            {/* Step 4: Review */}
            {currentStep === 4 && (
              <div className="animate-in fade-in-0 slide-in-from-right-4 duration-300">
                {/* Preview Image */}
                {croppedImageUrl && (
                  <div className="mb-6 sm:mb-8 overflow-hidden rounded-xl sm:rounded-2xl border border-border/50">
                    <img
                      loading="lazy"
                      src={croppedImageUrl}
                      alt={title.trim() || 'Article preview'}
                      className="w-full h-auto object-contain"
                    />
                  </div>
                )}

                {/* Article Header */}
                <div className="space-y-4 sm:space-y-6">
                  {/* Title */}
                  <h1 className="text-2xl sm:text-3xl lg:text-4xl xl:text-5xl font-bold tracking-tight break-words" style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
                    {title.trim() || <span className="text-muted-foreground italic">{t('createArticle.untitled')}</span>}
                  </h1>

                  {/* Meta Info */}
                  <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs sm:text-sm text-muted-foreground">
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <User className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      <span className="font-medium">{user?.username || user?.email || 'You'}</span>
                    </div>
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      <span>{estimateReadTime(getPlainTextFromBlocks(blocks))} min read</span>
                    </div>
                  </div>

                  {/* Tags and Difficulty */}
                  <div className="flex flex-wrap items-center gap-2 sm:gap-3 pt-2">
                    {tags.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        {tags.map((tag) => (
                          <Badge key={tag} variant="secondary" className="bg-primary/5 text-primary text-[10px] sm:text-xs hover:bg-primary/10">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    ) : (
                      <span className="text-[10px] sm:text-xs text-muted-foreground">{t('createArticle.noTags')}</span>
                    )}
                    <Badge variant="outline" className="capitalize text-[10px] sm:text-xs">
                      {t(`createArticle.difficultyOptions.${difficulty}`)}
                    </Badge>
                  </div>
                </div>

                <Separator className="my-6 sm:my-8" />

                {/* Article Content - Collapsible */}
                <div className="space-y-4">
                    {content.trim() ? (
                      <div className="relative">
                        <div
                          ref={contentPreviewRef}
                          className={cn(
                            'text-foreground leading-relaxed break-words transition-all duration-500 ease-in-out',
                            !isContentExpanded && shouldShowExpandButton && 'max-h-[600px] overflow-hidden'
                          )}
                        >
                        {contentJSON ? (
                          // Используем HTML fallback поскольку ArticleContent удален
                          <div className="prose prose-neutral dark:prose-invert max-w-none">
                          <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(content) }} />
                          </div>
                        ) : (
                          // Fallback на HTML
                          <div className="prose prose-neutral dark:prose-invert max-w-none">
                          <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(content) }} />
                          </div>
                        )}
                        </div>
                        {!isContentExpanded && shouldShowExpandButton && (
                          <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-background via-background/80 to-transparent pointer-events-none" />
                        )}
                      </div>
                    ) : (
                      <p className="text-muted-foreground italic">{t('createArticle.noContentYet')}</p>
                    )}
                  {shouldShowExpandButton && (
                    <div className="flex justify-center -mt-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setIsContentExpanded(!isContentExpanded)}
                        className="gap-1.5 sm:gap-2 relative z-10 h-8 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm"
                      >
                        {isContentExpanded ? (
                          <>
                            <CaretRight size={14} className="sm:w-4 sm:h-4 rotate-90" />
                            {t('createArticle.showLess')}
                          </>
                        ) : (
                          <>
                            <CaretRight size={14} className="sm:w-4 sm:h-4 -rotate-90" />
                            {t('createArticle.showMore')}
                          </>
                        )}
                      </Button>
                    </div>
                  )}
                </div>

                <Separator className="my-8" />

                {/* Metadata Section - Minimal Design */}
                <div className="space-y-4 sm:space-y-6">
                  {/* Excerpt Section */}
                  <div className="space-y-1.5 sm:space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] sm:text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        {t('createArticle.excerptLabel')}
                      </span>
                      <span className="text-[10px] sm:text-xs text-muted-foreground font-mono">
                        {excerpt.length} / {EXCERPT_MAX_LENGTH}
                      </span>
                    </div>
                    {excerpt.trim() ? (
                      <p className="text-xs sm:text-sm text-foreground leading-relaxed break-words pt-1" style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
                        {excerpt}
                      </p>
                    ) : (
                      <p className="text-[10px] sm:text-xs text-muted-foreground italic pt-1">{t('createArticle.noExcerpt')}</p>
                    )}
                  </div>

                  <Separator />

                  {/* Statistics Grid */}
                  <div className="grid grid-cols-3 gap-3 sm:gap-6">
                    <div className="space-y-0.5 sm:space-y-1">
                      <p className="text-[10px] sm:text-xs text-muted-foreground">{t('createArticle.words')}</p>
                      <p className="text-sm sm:text-base font-semibold text-foreground">
                        {getPlainTextFromBlocks(blocks).split(/\s+/).filter(Boolean).length}
                      </p>
                    </div>
                    <div className="space-y-0.5 sm:space-y-1">
                      <p className="text-[10px] sm:text-xs text-muted-foreground">{t('createArticle.titleLabel')}</p>
                      <p className="text-sm sm:text-base font-semibold text-foreground">
                        {title.length} <span className="text-[10px] sm:text-xs font-normal text-muted-foreground">/ {TITLE_MAX_LENGTH}</span>
                      </p>
                    </div>
                    <div className="space-y-0.5 sm:space-y-1">
                      <p className="text-[10px] sm:text-xs text-muted-foreground">{t('createArticle.contentLabel')}</p>
                      <p className="text-sm sm:text-base font-semibold text-foreground">
                        {getPlainTextFromBlocks(blocks).length.toLocaleString()} <span className="text-[10px] sm:text-xs font-normal text-muted-foreground">/ {CONTENT_MAX_LENGTH.toLocaleString()}</span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Step 5: Guidelines */}
            {currentStep === 5 && (
              <div className="space-y-6 sm:space-y-8 animate-in fade-in-0 slide-in-from-right-4 duration-300">
                <div className="space-y-1">
                  <h2 className="text-2xl sm:text-3xl font-bold">{t('createArticle.publishingGuidelines')}</h2>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    {t('createArticle.reviewRulesBeforePublishing')}
                  </p>
                </div>

                <Card className="border-border/60 bg-muted/20">
                  <CardContent className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-6">
                    <p className="text-sm text-foreground">{t('createArticle.readRulesBeforePublish')}</p>
                    <Button variant="outline" size="sm" className="shrink-0 gap-1.5" asChild>
                      <Link to="/rules">
                        <LinkIcon size={14} />
                        {t('createArticle.goToRules')}
                      </Link>
                    </Button>
                  </CardContent>
                </Card>

                <div className="space-y-1.5 sm:space-y-2">
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <WarningCircle size={16} className="sm:w-5 sm:h-5 text-muted-foreground" />
                    <h3 className="text-base sm:text-lg font-semibold">{t('createArticle.important')}</h3>
                  </div>
                  <p className="text-xs sm:text-sm text-foreground pl-5 sm:pl-7 break-words" style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
                    {t('createArticle.byPublishingYouConfirm')}
                  </p>
                </div>

                <div className="space-y-2 sm:space-y-3">
                  <div className="flex items-start gap-3 sm:gap-4">
                    <Checkbox
                      id="agree-terms"
                      checked={agreedToTerms}
                      onCheckedChange={(checked) => {
                        setAgreedToTerms(checked === true)
                      }}
                      className="mt-1 h-4 w-4 sm:h-5 sm:w-5 shrink-0"
                    />
                    <div className="space-y-1 flex-1 min-w-0 pt-0.5">
                      <Label
                        htmlFor="agree-terms"
                        className="text-xs sm:text-sm font-medium leading-relaxed cursor-pointer break-words block"
                        style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}
                      >
                        {t('createArticle.agreeToGuidelines')}
                      </Label>
                      <p className="text-[10px] sm:text-xs text-muted-foreground leading-relaxed">
                        {t('createArticle.mustAgree')}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Navigation Buttons */}
          <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 sm:gap-2">
            <Button
              variant="outline"
              onClick={handlePrevious}
              className="gap-1.5 sm:gap-2 h-9 sm:h-10 text-xs sm:text-sm w-full sm:w-auto"
            >
              <CaretLeft size={14} className="sm:w-4 sm:h-4" />
              {t('createArticle.previous')}
            </Button>
            <Button
              variant="outline"
              onClick={handleSaveDraft}
              className="gap-1.5 sm:gap-2 h-9 sm:h-10 text-xs sm:text-sm w-full sm:w-auto"
              disabled={isSavingDraft || isPublishing || isLoadingDraft}
            >
              <FloppyDisk size={14} className="sm:w-4 sm:h-4" />
              {isSavingDraft ? t('settings.profile.saving') : t('createArticle.saveDraft')}
            </Button>
            {currentStep === steps.length - 1 ? (
              <Button
                onClick={handlePublish}
                disabled={isPublishing || isSavingDraft || isLoadingDraft || getPlainTextFromBlocks(blocks).length > CONTENT_MAX_LENGTH}
                className="gap-1.5 sm:gap-2 h-9 sm:h-10 text-xs sm:text-sm w-full sm:w-auto"
              >
                <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                {isPublishing ? t('createArticle.publishing') : t('createArticle.publish')}
              </Button>
            ) : currentStep === steps.length - 2 ? (
              <Button
                onClick={handleNext}
                disabled={currentStep === 1 && getPlainTextFromBlocks(blocks).length > CONTENT_MAX_LENGTH}
                className="gap-1.5 sm:gap-2 h-9 sm:h-10 text-xs sm:text-sm w-full sm:w-auto"
              >
                <CheckCircle size={14} className="sm:w-4 sm:h-4" />
                {t('createArticle.complete')}
              </Button>
            ) : (
              <Button
                onClick={handleNext}
                disabled={currentStep === 1 && getPlainTextFromBlocks(blocks).length > CONTENT_MAX_LENGTH}
                className="gap-1.5 sm:gap-2 h-9 sm:h-10 text-xs sm:text-sm w-full sm:w-auto"
              >
                {t('createArticle.next')}
                <CaretRight size={14} className="sm:w-4 sm:h-4" />
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Модальное окно при выходе с несохранёнными изменениями */}
      {(() => {
        const handleOpenChange = (open: boolean) => {
          if (open) setShowExitDeleteConfirm(false)
          else { setShowExitDeleteConfirm(false); handleExitContinue() }
        }
        const exitDialogContent = (
          <div className="flex flex-col h-full overflow-hidden flex-1 min-h-0">
            <div className="flex items-center justify-between gap-3 p-4 border-b shrink-0">
              <h2 className="text-lg font-semibold truncate min-w-0 pr-2" id="exit-unsaved-title">{t('createArticle.unsavedChangesTitle') || 'Unsaved changes'}</h2>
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
              <div className="text-sm text-muted-foreground space-y-3" role="region" aria-label={t('createArticle.unsavedChangesTitle')}>
                <p>{t('createArticle.unsavedChangesWarning')}</p>
                {title && (
                  <div className="flex items-center gap-2 sm:gap-3 text-sm bg-muted/30 p-3 rounded-lg border border-border/50 min-w-0">
                    <FileText className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                    <p className="font-medium text-foreground truncate min-w-0">{title}</p>
                  </div>
                )}
              </div>
            </div>
            <div className="flex flex-row gap-2 px-6 py-4 border-t shrink-0 min-w-0 overflow-hidden w-full [&>button]:flex-1 [&>button]:min-h-10 [&>button]:min-w-0 [&>button]:overflow-hidden [&>button]:justify-center">
              <Button variant="destructive" onClick={handleExitDiscard}>
                <span className="truncate min-w-0 max-w-full block">{t('common.discardChanges') || 'Discard changes'}</span>
              </Button>
              <Button variant="default" onClick={() => setShowExitDialog(false)}>
                <span className="truncate min-w-0 max-w-full block">{t('createArticle.keepEditing') || 'Keep editing'}</span>
              </Button>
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
              <DialogTitle className="sr-only" id="exit-unsaved-title">{t('createArticle.unsavedChangesTitle')}</DialogTitle>
              <DialogDescription id="exit-unsaved-description" className="sr-only">{t('createArticle.unsavedChangesWarning')}</DialogDescription>
              {exitDialogContent}
            </DialogContent>
          </Dialog>
        )
      })()}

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

