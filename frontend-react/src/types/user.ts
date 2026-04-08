export interface User {
  id: number
  uuid?: string // Оригинальный UUID из базы данных для запросов
  username: string
  tag?: string
  email?: string // КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ: Email опциональный (скрыт для безопасности)
  avatar?: string
  coverImage?: string
  firstName?: string
  lastName?: string
  bio?: string
  website?: string
  location?: string
  birthDate?: string | Date

  followersCount?: number
  followingCount?: number
  isFollowing?: boolean

  articlesCount: number
  commentsCount: number
  likesReceived: number
  viewsReceived: number

  createdAt: string | Date
  updatedAt?: string | Date
  lastLoginAt?: string | Date
  lastSeenAt?: string | Date

  status: 'active' | 'inactive' | 'banned' | 'pending'
  role: 'user' | 'moderator' | 'admin' | 'super_admin'
  isVerified: boolean
  confirmed?: boolean

  isProfilePublic: boolean
  showEmail: boolean
  showLastSeen: boolean

  reputation: number
  level: number
  experience: number

  /** Стрик дней подряд с активностью (посещение/действия) */
  streakDays?: number
  /** Лучший стрик за всё время */
  bestStreak?: number
  /** Дата последней активности YYYY-MM-DD */
  lastActivityDate?: string | null
}

export interface PublicUser {
  id: number
  username: string
  avatar?: string
  role: string
  isVerified: boolean
  reputation: number
  level: number
  articlesCount: number
}

export interface LoginCredentials {
  login: string
  password: string
  rememberMe?: boolean
}

export interface RegisterData {
  username: string
  email: string
  password: string
  confirmPassword: string
  agreeToTerms: boolean
  agreeToPrivacy: boolean
}

export interface AuthResponse {
  success: boolean
  user: User
  token: string
  refreshToken?: string
  expiresIn: number
  message?: string
}

