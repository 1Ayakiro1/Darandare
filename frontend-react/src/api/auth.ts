/**
 * Auth API using Supabase Auth
 * Supabase API
 */
import { supabase } from '@/lib/supabase';
import { logger } from '@/lib/logger';
import { NICKNAME_MAX_LENGTH } from '@/lib/profile-constants';
import type { User } from '@/types/user';
import { getGamification } from '@/api/gamification';
import { calculateLevelInfo } from '@/lib/gamification';

export interface SupabaseUser {
  id: string;
  email: string;
  username: string;
  avatar?: string;
  bio?: string;
  cover_image?: string;
  role?: string;
  created_at?: string;
  updated_at?: string;
}

/**
 * Build a minimal User from Supabase auth user (no profile/gamification fetch).
 * Used when session exists but profile fetch fails (transient error) to avoid false logout.
 */
function buildMinimalUserFromAuthUser(authUser: { id: string; created_at?: string }): User {
  const uuidToNumber = (uuid: string): number => {
    let hash = 0;
    for (let i = 0; i < uuid.length; i++) {
      hash = ((hash << 5) - hash) + uuid.charCodeAt(i);
      hash = hash & hash;
    }
    return Math.abs(hash);
  };
  return {
    id: uuidToNumber(authUser.id),
    uuid: authUser.id,
    nickname: '',
    email: '',
    avatar: undefined,
    coverImage: undefined,
    tag: undefined,
    bio: undefined,
    role: 'user',
    articlesCount: 0,
    commentsCount: 0,
    likesReceived: 0,
    viewsReceived: 0,
    createdAt: authUser.created_at || new Date().toISOString(),
    updatedAt: undefined,
    status: 'active',
    isVerified: false,
    confirmed: false,
    isProfilePublic: true,
    showEmail: false,
    showLastSeen: false,
    reputation: 0,
    level: 1,
    experience: 0,
    streakDays: 0,
    bestStreak: 0,
    lastActivityDate: null,
  };
}

/**
 * Get current user from session (storage). Does NOT call getUser() — avoids network-dependent
 * logout on init. Use getSession() first; builds full User from profile + gamification.
 * On transient errors returns minimal user so app does not clear session.
 */
export async function getCurrentUser(): Promise<User | null> {
  try {
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    if (sessionError || !session?.user) {
      logger.debug('No session (getSession)');
      return null;
    }
    const authUser = session.user;

    // КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ: Отключаем подтягивание данных из Google OAuth
      // Генерируем рандомные данные вместо использования данных из user_metadata
      const generateRandomUsername = (userId: string): string => {
        const adjectives = ['swift', 'bright', 'clever', 'bold', 'quick', 'wise', 'sharp', 'keen', 'smart', 'brave']
        const nouns = ['coder', 'dev', 'builder', 'creator', 'maker', 'hacker', 'wizard', 'ninja', 'hero', 'star']
        const randomAdjective = adjectives[Math.abs(userId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)) % adjectives.length]
        const randomNoun = nouns[Math.abs(userId.split('').reverse().reduce((acc, char) => acc + char.charCodeAt(0), 0)) % nouns.length]
        const randomNum = Math.abs(userId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)) % 10000
        return `${randomAdjective}_${randomNoun}_${randomNum}`
      }
      
      // Используем рандомный username вместо данных из Google (обрезаем по лимиту БД)
      const usernameFromMeta = generateRandomUsername(authUser.id)
      const safeNickname = usernameFromMeta.slice(0, NICKNAME_MAX_LENGTH)
      // Не используем аватарку из Google - всегда null
      const avatarFromMeta = null

    const buildFallbackProfile = () => ({
      id: authUser.id,
      username: safeNickname,
      nickname: safeNickname,
      avatar: avatarFromMeta,
      avatar_url: avatarFromMeta,
      tag: null,
      bio: null,
      role: 'user',
      created_at: authUser.created_at || new Date().toISOString(),
    })

    // helper: ensure profile row exists for auth user (handles missing profiles for OAuth)
    // КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ: Не перезаписываем существующие данные из Google
    const ensureProfile = async () => {
      // check again before insert to avoid duplicates
      const { data: existing, error: existingError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .maybeSingle();

      if (existing && !existingError) {
        // Если профиль уже существует, не перезаписываем его данными из Google
        return existing;
      }

      // Создаем новый профиль только если его нет, используя рандомные данные
      // КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ: Используем INSERT вместо UPSERT, чтобы не перезаписывать существующие данные
      const { data: inserted, error: insertError } = await supabase
        .from('profiles')
        .insert({
          id: authUser.id,
          username: safeNickname,
          nickname: safeNickname,
          avatar: avatarFromMeta, // null - не используем данные из Google
          avatar_url: avatarFromMeta, // null - не используем данные из Google
        })
        .select()
        .maybeSingle();
      
      // Если профиль уже существует (ошибка уникальности), просто возвращаем существующий
      if (insertError && (insertError as any).code === '23505') {
        const { data: existing } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', authUser.id)
          .maybeSingle();
        return existing;
      }
      
      const upserted = inserted;
      const upsertError = insertError;

      if (upsertError) {
        const msg = (upsertError as any)?.message || ''
        const code = (upsertError as any)?.code || ''
        const isNameSchemaIssue = msg.includes('name') || code === 'PGRST204'
        if (isNameSchemaIssue) {
          logger.warn('Profile upsert failed due to missing name column; returning fallback profile', upsertError)
          return buildFallbackProfile()
        }
        logger.error('Failed to create profile for auth user', upsertError);
        return null;
      }

      return upserted;
    };

    let profile = null;
    let profileError = null;

    const { data: profileData, error: fetchError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authUser.id)
      .maybeSingle();

    profile = profileData;
    profileError = fetchError;

    if (profileError || !profile) {
      logger.warn('Profile missing for auth user, attempting to create...', profileError);
      profile = await ensureProfile();

      // если не удалось создать или получить профиль, используем фолбек,
      // чтобы не зависнуть на загрузке/онбординге
      if (!profile) {
        profile = buildFallbackProfile()
      }

      // если профиль всё ещё пустой, выходим
      if (!profile) {
        return null;
      }
    }


    const uuidToNumber = (uuid: string): number => {
      let hash = 0;
      for (let i = 0; i < uuid.length; i++) {
        const char = uuid.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; 
      }
      return Math.abs(hash);
    };

    const gamification = await getGamification();
    const levelInfo = calculateLevelInfo(gamification.experience);

    const user: User = {
      id: profile.id ? uuidToNumber(profile.id) : 0,
      uuid: profile.id, // Сохраняем оригинальный UUID для запросов к базе 
      nickname: profile.username || '',
      email: '',
      avatar: profile.avatar || profile.avatar_url || undefined,
      coverImage: profile.cover_image || profile.cover_url || undefined,
      tag: profile.tag || undefined,
      bio: profile.bio || undefined,
      role: (profile.role || 'user') as 'user' | 'moderator' | 'admin' | 'super_admin',
      articlesCount: 0,
      commentsCount: 0,
      likesReceived: 0,
      viewsReceived: 0,
      createdAt: profile.created_at || new Date().toISOString(),
      updatedAt: profile.updated_at || undefined,
      status: profile.blocked ? 'banned' : 'active',
      isVerified: false,
      confirmed: !!profile.confirmed,
      isProfilePublic: true,
      showEmail: false,
      showLastSeen: false,
      reputation: 0,
      level: levelInfo.level,
      experience: gamification.experience,
      streakDays: gamification.streak_days,
      bestStreak: gamification.best_streak,
      lastActivityDate: gamification.last_activity_date,
    };

    return user;
  } catch (error: any) {
    logger.warn('Error in getCurrentUser (profile/gamification)', error);
    // Avoid false logout on transient errors: if session still exists, return minimal user
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) return buildMinimalUserFromAuthUser(session.user);
    } catch (_) {
      // ignore
    }
    return null;
  }
}

/**
 * Вход через email и пароль
 */
export async function signIn(email: string, password: string, captchaToken?: string): Promise<{ success: boolean; message?: string }> {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
      options: { captchaToken },
    });

    if (error) {
      logger.error('Sign in error', error);
      return {
        success: false,
        message: error.message || 'Failed to sign in',
      };
    }

    if (!data.user) {
      return {
        success: false,
        message: 'User not found',
      };
    }

    return {
      success: true,
    };
  } catch (error: any) {
    logger.error('Error in signIn', error);
    return {
      success: false,
      message: error.message || 'Failed to sign in',
    };
  }
}

/**
 * Регистрация нового пользователя
 */
export async function signUp(
  email: string,
  password: string,
  username: string,
  captchaToken?: string
): Promise<{ success: boolean; message?: string }> {
  try {
    // Регистрируем пользователя в Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          username,
        },
        captchaToken,
      },
    });

    if (authError || !authData.user) {
      logger.error('Sign up error', authError);
      return {
        success: false,
        message: authError?.message || 'Failed to sign up',
      };
    }

    // Профиль в таблице public.profiles будет создан автоматически триггером
    // Не нужно вручную создавать профиль - триггер сделает это при INSERT в auth.users
    logger.debug('✅ User registered in Supabase Auth, profile will be created by trigger');

    return {
      success: true,
      message: 'Please check your email to confirm your account.',
    };
  } catch (error: any) {
    logger.error('Error in signUp', error);
    return {
      success: false,
      message: error.message || 'Failed to sign up',
    };
  }
}

/**
 * Выход
 */
export async function signOut(): Promise<boolean> {
  try {
    const { error } = await supabase.auth.signOut();
    
    if (error) {
      logger.error('Sign out error', error);
      return false;
    }

    return true;
  } catch (error: any) {
    logger.error('Error in signOut', error);
    return false;
  }
}

/**
 * Сброс пароля
 */
export async function resetPassword(email: string, captchaToken?: string): Promise<{ success: boolean; message?: string }> {
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
      captchaToken,
    });

    if (error) {
      logger.error('Reset password error', error);
      return {
        success: false,
        message: error.message || 'Failed to reset password',
      };
    }

    return {
      success: true,
    };
  } catch (error: any) {
    logger.error('Error in resetPassword', error);
    return {
      success: false,
      message: error.message || 'Failed to reset password',
    };
  }
}

/**
 * Обновление пароля
 */
export async function updatePassword(newPassword: string): Promise<{ success: boolean; message?: string }> {
  try {
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) {
      logger.error('Update password error', error);
      return {
        success: false,
        message: error.message || 'Failed to update password',
      };
    }

    return {
      success: true,
    };
  } catch (error: any) {
    logger.error('Error in updatePassword', error);
    return {
      success: false,
      message: error.message || 'Failed to update password',
    };
  }
}

import { isTauriApp, openInSystemBrowser, getOAuthRedirectOrigin } from '@/lib/tauri'

export type OAuthProvider = 'google' | 'github' | 'discord' | 'gitlab' | 'apple'

/** Результат OAuth: openedExternally = true, если URL открыт в системном браузере (Tauri) */
export type SignInWithOAuthResult = { success: boolean; message?: string; openedExternally?: boolean };

/**
 * Вход через OAuth провайдера (Google, GitHub, Discord и т.д.)
 * В Tauri открывает страницу провайдера в системном браузере; в вебе — в новой вкладке или текущем окне.
 */
const OAUTH_REQUEST_TIMEOUT_MS = 15000

export async function signInWithOAuth(provider: OAuthProvider, captchaToken?: string): Promise<SignInWithOAuthResult> {
  try {
    // Redirect URL: в Tauri (и при origin tauri:// / asset.localhost) ОБЯЗАТЕЛЬНО используем
    // VITE_FRONTEND_URL, иначе Supabase подставит свой URL и пользователь не вернётся в приложение
    let redirectTo: string
    const isTauri = isTauriApp()
    const needsDesktopRedirect = isTauri

    if (needsDesktopRedirect) {
      try {
        const origin = getOAuthRedirectOrigin()
        redirectTo = `${origin}/auth/desktop-callback`
      } catch (error: any) {
        logger.error('Tauri OAuth configuration error:', error)
        return {
          success: false,
          message: error.message || 'Ошибка конфигурации OAuth. В frontend-react/.env задайте VITE_FRONTEND_URL (например http://localhost:5173) и пересоберите приложение.',
        }
      }
    } else {
      // Веб: используем текущий origin. Если открыто с file:// или origin не http(s) — берём VITE_FRONTEND_URL
      const origin = window.location.origin
      const isValidOrigin = typeof origin === 'string' && /^https?:\/\//.test(origin)
      if (isValidOrigin) {
        redirectTo = `${origin}/auth/callback`
      } else {
        const envUrl = import.meta.env.VITE_FRONTEND_URL
        if (envUrl && /^https?:\/\//.test(String(envUrl).trim())) {
          redirectTo = `${String(envUrl).trim().replace(/\/$/, '')}/auth/callback`
        } else {
          return {
            success: false,
            message: 'Не удалось определить URL для редиректа. Задайте VITE_FRONTEND_URL в .env и пересоберите приложение.',
          }
        }
      }
    }

    // Note: captchaToken is validated in UI but not passed to Supabase OAuth (OAuth providers handle bot protection)
    const oauthPromise = supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo,
        scopes: provider === 'google' ? 'openid' : undefined,
      },
    });

    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('OAuth request timed out. Check connection and Supabase Redirect URLs.')), OAUTH_REQUEST_TIMEOUT_MS);
    });

    const { data, error } = await Promise.race([oauthPromise, timeoutPromise]);

    if (error) {
      logger.error(`OAuth sign in error with ${provider}`, error);
      return {
        success: false,
        message: error.message || `Failed to sign in with ${provider}`,
      };
    }

    if (!data?.url || typeof window === 'undefined') {
      return {
        success: false,
        message: 'OAuth URL not received. Please try again.',
      };
    }

    // Tauri: открываем URL в системном браузере
    if (isTauri) {
      const opened = await openInSystemBrowser(data.url)
      if (opened) {
        return { success: true, openedExternally: true }
      }
      // Fallback: если не удалось открыть через Tauri API, используем обычный редирект
      logger.warn('Failed to open in system browser, falling back to window redirect')
      window.location.href = data.url
      return { success: true, openedExternally: true }
    }

    // Веб: открываем провайдера в новой вкладке (лучший UX); при блокировке — редирект в текущем окне
    if (typeof window !== 'undefined') {
      const w = window.open(data.url, '_blank', 'noopener,noreferrer');
      if (!w) {
        // Popup blocked — redirect in current window
        window.location.href = data.url;
      }
      return { success: true };
    }
    
    // Fallback
    window.location.href = data.url;
    return { success: true };
  } catch (error: any) {
    logger.error(`Unexpected OAuth sign in error with ${provider}`, error);
    return {
      success: false,
      message: error.message || `An unexpected error occurred with ${provider}`,
    };
  }
}

