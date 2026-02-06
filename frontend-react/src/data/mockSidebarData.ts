/**
 * Mock data for HomePage mobile sidebar (Trending, Top authors, Collections).
 * For testing scroll behaviour and fade indicators.
 *
 * To remove: set USE_MOCK_SIDEBAR_DATA = false, then delete this file and remove imports in HomePage.
 */
import type { Article } from '@/types/article'
import type { Collection } from '@/types/collection'

export const USE_MOCK_SIDEBAR_DATA = true

const createMockArticle = (id: string, title: string, authorName: string, views: number): Article =>
  ({
    id,
    title,
    content: '',
    author: { id: `author-${id}`, username: authorName, nickname: authorName },
    tags: [],
    createdAt: new Date().toISOString(),
    status: 'published',
    views,
  }) as Article

export const MOCK_TRENDING_ARTICLES: Article[] = [
  createMockArticle('m1', 'Что ж, начнём!', 'Платон Нет', 131),
  createMockArticle('m2', 'React hooks: полный гид', 'Alex Dev', 89),
  createMockArticle('m3', 'TypeScript best practices 2025', 'Maria Code', 76),
  createMockArticle('m4', 'CSS Grid vs Flexbox: когда что', 'Иван Петров', 64),
  createMockArticle('m5', 'Supabase + Next.js за 30 минут', 'Tech Writer', 52),
  createMockArticle('m6', 'Как я переписал проект на Rust', 'RustFan', 41),
]

export const MOCK_TOP_AUTHORS: Array<{ author: Article['author']; score: number }> = [
  { author: { id: 'a1', username: 'Radio_4or_you', nickname: 'Radio_4or_you' }, score: 65.71 },
  { author: { id: 'a2', username: 'Platon_Net', nickname: 'Платон Нет' }, score: 48.2 },
  { author: { id: 'a3', username: 'alex_dev', nickname: 'Alex Dev' }, score: 42.5 },
  { author: { id: 'a4', username: 'maria_code', nickname: 'Maria Code' }, score: 38.1 },
  { author: { id: 'a5', username: 'ivan_p', nickname: 'Иван Петров' }, score: 29.7 },
  { author: { id: 'a6', username: 'tech_writer', nickname: 'Tech Writer' }, score: 21.3 },
  { author: { id: 'a7', username: 'rust_fan', nickname: 'RustFan' }, score: 18.9 },
  { author: { id: 'a8', username: 'ui_designer', nickname: 'UI Designer' }, score: 14.2 },
]

export const MOCK_COLLECTIONS: Collection[] = [
  {
    id: 'mc1',
    ownerId: 'u1',
    title: 'React & TypeScript',
    description: 'Полезные статьи по React',
    coverImage: null,
    isPublic: true,
    inviteToken: null,
    likesCount: 12,
    savesCount: 5,
    articlesCount: 8,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'mc2',
    ownerId: 'u2',
    title: 'Backend архитектура',
    description: 'Проектирование API и БД',
    coverImage: null,
    isPublic: true,
    inviteToken: null,
    likesCount: 9,
    savesCount: 3,
    articlesCount: 6,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'mc3',
    ownerId: 'u3',
    title: 'DevOps и CI/CD',
    description: 'Автоматизация деплоя',
    coverImage: null,
    isPublic: true,
    inviteToken: null,
    likesCount: 7,
    savesCount: 2,
    articlesCount: 4,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'mc4',
    ownerId: 'u4',
    title: '#мне_лень_объяснять',
    description: null,
    coverImage: null,
    isPublic: true,
    inviteToken: null,
    likesCount: 24,
    savesCount: 11,
    articlesCount: 15,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
]
