/**
 * ⚠️ ВРЕМЕННЫЕ МОК-ДАННЫЕ
 * Этот файл содержит временные мок-данные для разработки.
 * В будущем будет заменен на реальные API запросы к KeystoneJS backend.
 * TODO: Заменить на GraphQL запросы к backend
 * 
 * МОК-ДАННЫЕ ДЛЯ СТРАНИЦЫ ПРОФИЛЯ
 * 
 * ⚠️ ВАЖНО: Эти данные используются только для демонстрации UI/UX.
 * 
 * 📋 ИНСТРУКЦИИ ПО ИНТЕГРАЦИИ С БД:
 * 
 * 1. КОММЕНТАРИИ (MockProfileComment):
 *    - Текущий API: GET /api/articles/:documentId/comments уже существует
 *    - Добавить в backend (Strapi):
 *      * В контроллере profile.ts добавить метод `getUserComments(userId)`
 *      * Использовать `strapi.entityService.findMany('api::comment.comment', { filters: { author: userId } })`
 *      * Вернуть массив комментариев с полями: id, text, article (с title, documentId), createdAt, likes_count
 *    - На фронтенде:
 *      * Обновить getUserProfile() в api/profile.ts, добавить поле comments
 *      * Или создать отдельный endpoint: GET /api/profile/:id/comments
 *      * Заменить mockProfileComments на реальные данные из API
 * 
 * 2. ЗАКЛАДКИ (MockProfileBookmark):
 *    - Текущий API: article-bookmark content type уже существует
 *    - Добавить в backend:
 *      * В контроллере profile.ts добавить метод `getUserBookmarks(userId)`
 *      * Использовать `strapi.entityService.findMany('api::article-bookmark.article-bookmark', { filters: { user: userId }, populate: { article: true } })`
 *      * Вернуть массив закладок с полями: id, article (с title, documentId, excerpt/preview)
 *    - На фронтенде:
 *      * Обновить getUserProfile() в api/profile.ts, добавить поле bookmarks
 *      * Или создать отдельный endpoint: GET /api/profile/:id/bookmarks
 *      * Заменить mockProfileBookmarks на реальные данные из API
 * 
 * 3. ТИПЫ ДАННЫХ:
 *    - Расширить UserProfile в types/profile.ts:
 *      * Добавить comments?: ProfileComment[]
 *      * Добавить bookmarks?: ProfileBookmark[]
 *    - Или использовать отдельные запросы через useQuery для каждой вкладки
 * 
 * 4. ОПТИМИЗАЦИЯ:
 *    - Использовать lazy loading для комментариев/закладок (загружать только при открытии вкладки)
 *    - Добавить пагинацию для больших списков
 *    - Кешировать данные через React Query
 * 
 * 5. УДАЛЕНИЕ МОКОВ:
 *    - После подключения реальных данных удалить этот файл
 *    - Убрать импорты mockProfileComments/mockProfileBookmarks из ProfilePage.tsx
 *    - Обновить типы, убрав приставку "Mock"
 * 
 * 📝 ПРИМЕР ИНТЕГРАЦИИ В Backend (Strapi):
 * 
 * ```typescript
 * // backend/strapi-backend/src/api/profile/controllers/profile.ts
 * 
 * async getUserComments(ctx) {
 *   const userId = Number(ctx.params.id)
 *   const comments = await strapi.entityService.findMany('api::comment.comment', {
 *     filters: { author: userId },
 *     populate: {
 *       article: {
 *         fields: ['title', 'documentId'],
 *       },
 *     },
 *     sort: [{ createdAt: 'desc' }],
 *     limit: 50,
 *   })
 *   return ctx.send({ data: comments })
 * }
 * ```
 * 
 * 📝 ПРИМЕР ИНТЕГРАЦИИ НА Frontend:
 * 
 * ```typescript
 * // frontend-react/src/api/profile.ts
 * 
 * export async function getUserComments(userId: number): Promise<ProfileComment[]> {
 *   const response = await apiClient.get(`/api/profile/${userId}/comments`)
 *   return response.data.data.map(transformComment)
 * }
 * 
 * // frontend-react/src/pages/ProfilePage.tsx
 * 
 * const { data: comments } = useQuery({
 *   queryKey: ['profile-comments', profileId],
 *   queryFn: () => getUserComments(profileId!),
 *   enabled: !!profileId && activeTab === 'comments',
 * })
 * ```
 */

export interface MockProfileComment {
  id: string
  articleTitle: string
  articleId: string
  excerpt: string
  publishedAt: string
  likes?: number
}

export interface MockProfileBookmark {
  id: string
  title: string
  description: string
  articleId: string
}

export const mockProfileComments: MockProfileComment[] = [
  {
    id: 'comment-1',
    articleTitle: 'Designing quiet spaces inside loud products',
    articleId: 'mock-article-1',
    excerpt: 'Отличная статья! Особенно понравилась часть про снижение усталости от уведомлений. Обязательно попробую применить в нашем проекте.',
    publishedAt: '2025-03-11T10:00:00.000Z',
    likes: 12,
  },
  {
    id: 'comment-2',
    articleTitle: 'Rebuilding editorial rhythm with mindful tooling',
    articleId: 'mock-article-2',
    excerpt: 'Мы применили вашу модель к нашему календарю контента и сразу увидели улучшение морального духа команды. Спасибо за чек-лист!',
    publishedAt: '2025-02-22T09:15:00.000Z',
    likes: 8,
  },
  {
    id: 'comment-3',
    articleTitle: 'Getting Started with React and TypeScript',
    articleId: 'mock-article-3',
    excerpt: 'Полезный туториал для начинающих. Было бы здорово добавить раздел про практические примеры.',
    publishedAt: '2025-01-30T21:45:00.000Z',
  },
]

export const mockProfileBookmarks: MockProfileBookmark[] = [
  {
    id: 'bookmark-1',
    title: 'Typography tuning in Strapi + shadcn',
    description: 'Отличная статья о том, как синхронизировать модульные шкалы с токенами темизации.',
    articleId: 'ref-typography',
  },
  {
    id: 'bookmark-2',
    title: 'Motion safety checklist',
    description: 'Сборник эвристик для создания доступных анимаций при вестибулярных расстройствах.',
    articleId: 'ref-motion',
  },
  {
    id: 'bookmark-3',
    title: 'Design Systems Best Practices',
    description: 'Руководство по созданию масштабируемых дизайн-систем для больших команд.',
    articleId: 'ref-design-systems',
  },
]

/**
 * 📝 ACTIVITY FEED (Лента активности):
 * - Текущий API: не существует, нужно создать
 * - Добавить в backend (Strapi):
 *   * В контроллере profile.ts добавить метод `getActivityFeed(userId)`
 *   * Собрать данные из различных источников:
 *     - Статьи: последние опубликованные статьи
 *     - Комментарии: последние оставленные комментарии
 *     - Реакции: последние полученные реакции (лайки)
 *     - Закладки: последние добавленные закладки
 *   * Вернуть отсортированный по времени массив активностей
 * - На фронтенде:
 *   * Обновить getUserProfile() в api/profile.ts, добавить поле activityFeed
 *   * Или создать отдельный endpoint: GET /api/profile/:id/activity
 *   * Заменить mockActivityFeed на реальные данные из API
 */
export interface MockActivityItem {
  id: string
  type: 'article' | 'comment' | 'reaction' | 'bookmark'
  title: string
  timestamp: string
  icon: string
}

export const mockActivityFeed: MockActivityItem[] = [
  {
    id: 'activity-1',
    type: 'article',
    title: 'Published article "Deep dive into Strapi v5"',
    timestamp: '2025-03-15T10:30:00Z',
    icon: 'NotebookPen',
  },
  {
    id: 'activity-2',
    type: 'comment',
    title: 'Left a comment on "React and TypeScript"',
    timestamp: '2025-03-14T15:20:00Z',
    icon: 'MessageSquare',
  },
  {
    id: 'activity-3',
    type: 'reaction',
    title: 'Received 25 likes on "Vue vs React"',
    timestamp: '2025-03-13T09:15:00Z',
    icon: 'Heart',
  },
  {
    id: 'activity-4',
    type: 'bookmark',
    title: 'Bookmarked: "Design Systems Best Practices"',
    timestamp: '2025-03-12T14:45:00Z',
    icon: 'Bookmark',
  },
  {
    id: 'activity-5',
    type: 'article',
    title: 'Published "Building responsive UI with Shadcn/ui"',
    timestamp: '2025-03-11T11:00:00Z',
    icon: 'NotebookPen',
  },
]

