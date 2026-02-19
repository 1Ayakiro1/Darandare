/**
 * Кастомные классы ошибок для приложения
 */

export type RequestType = 'mutation' | 'query' | 'comment' | 'login' | 'upload' | 'reaction' | 'follow' | 'bookmark' | 'article-mutation' | 'profile-update';

/** HTTP status from axios-style (response.status) or fetch-style (error.status). */
export function getHttpStatus(error: unknown): number | undefined {
  if (error == null || typeof error !== 'object') return undefined;
  const e = error as { response?: { status?: number }; status?: number };
  return e.response?.status ?? e.status;
}

export class RateLimitError extends Error {
  public readonly waitTime: number; // Время ожидания в секундах
  public readonly type: RequestType;
  public readonly source?: 'client' | 'server'; // Источник ошибки для отладки

  constructor(waitTime: number, type: RequestType, source?: 'client' | 'server') {
    const message = waitTime > 0
      ? `Rate limit exceeded. Please wait ${waitTime} second${waitTime !== 1 ? 's' : ''} before trying again.`
      : 'Rate limit exceeded. Please wait a moment before trying again.';
    
    super(message);
    this.name = 'RateLimitError';
    this.waitTime = waitTime;
    this.type = type;
    this.source = source || 'client';
    
    // Сохраняем правильный прототип для instanceof
    Object.setPrototypeOf(this, RateLimitError.prototype);
  }
}

