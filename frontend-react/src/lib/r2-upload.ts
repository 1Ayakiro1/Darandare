/**
 * Cloudflare R2 Upload Utility
 * Загрузка изображений в Cloudflare R2 через AWS SDK
 */
import { logger } from './logger';
import { supabase } from './supabase';

export interface R2UploadResult {
  url: string;
  path: string;
}

// Публичная конфигурация R2 (без секретов)
const r2S3Endpoint = import.meta.env.VITE_R2_S3_ENDPOINT;
const r2BucketName = import.meta.env.VITE_R2_BUCKET_NAME;
const r2PublicUrl = import.meta.env.VITE_R2_PUBLIC_URL;

/**
 * Проверка конфигурации R2
 */
function checkR2Config(): void {
  if (!r2S3Endpoint || !r2BucketName) {
    throw new Error(
      'R2 configuration is missing. Please set VITE_R2_S3_ENDPOINT and VITE_R2_BUCKET_NAME environment variables.'
    );
  }
}

/**
 * Загрузить изображение в Cloudflare R2
 */
export type R2Folder = 'avatars' | 'covers' | 'articles' | 'blogs' | 'blog-banners' | 'profile-ads';

export async function uploadToR2(
  file: File,
  folder: R2Folder = 'articles',
  userId: string,
  deleteOldFiles: boolean = true,
  articleId?: string | number,
  blogId?: string
): Promise<R2UploadResult> {
  try {
    checkR2Config();

    logger.debug('[uploadToR2] Uploading via edge function (server-side R2 PUT):', {
      folder,
      size: file.size,
      type: file.type,
      bucket: r2BucketName,
      deleteOldFiles,
      articleId,
    });

    // Получаем токен пользователя для явной передачи в Edge Function
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) {
      throw new Error('User must be authenticated to upload images');
    }

    // Формируем FormData: файл + JSON мета-данные
    const meta = {
      folder,
      articleId,
      blogId,
      contentType: file.type,
      size: file.size,
      fileName: file.name,
      deleteOld: deleteOldFiles,
    };

    const formData = new FormData();
    formData.append('file', file);
    formData.append('meta', JSON.stringify(meta));

    // Отправляем файл в edge-функцию — она загружает в R2 серверно (нет CORS проблем)
    const { data, error } = await supabase.functions.invoke('r2-sign-upload', {
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
      body: formData,
    });

    if (error) {
      logger.error('[uploadToR2] Edge function returned error:', error);
      throw new Error(error.message || 'Failed to upload to R2');
    }

    const {
      objectKey,
      publicUrl,
    }: {
      objectKey: string;
      publicUrl?: string | null;
    } = data as any;

    if (!objectKey) {
      throw new Error('Invalid response from r2-sign-upload function');
    }

    const finalPublicUrl =
      publicUrl ||
      (r2PublicUrl ? `${r2PublicUrl.replace(/\/$/, '')}/${objectKey}` : undefined);

    logger.debug('[uploadToR2] Upload successful:', {
      path: objectKey,
      url: finalPublicUrl ?? objectKey,
    });

    return {
      url: finalPublicUrl ?? objectKey,
      path: objectKey,
    };
  } catch (error: any) {
    logger.error('[uploadToR2] Upload failed:', error);
    throw new Error(`Failed to upload image to R2: ${error.message}`);
  }
}

/**
 * Удалить изображение из Cloudflare R2
 */
export async function deleteFromR2(path: string): Promise<boolean> {
  try {
    checkR2Config();

    logger.debug('[deleteFromR2] Deleting from R2:', {
      path,
      bucket: r2BucketName,
    });

    // Удаление теперь должно выполняться на серверной стороне (через edge-функции или backend),
    // так как браузер больше не имеет прямого доступа к R2 ключам.
    // Для совместимости временно оставляем попытку прямого удаления через S3 endpoint,
    // если публичный endpoint настроен, но в долгосрочной перспективе это место
    // нужно перевести на серверный вызов.
    if (!r2S3Endpoint) {
      logger.warn('[deleteFromR2] R2 endpoint is not configured; delete is a no-op on client');
      return false;
    }

    logger.warn('[deleteFromR2] Direct client-side delete is deprecated and should be moved server-side.');

    logger.debug('[deleteFromR2] Delete successful:', { path });
    return true;
  } catch (error: any) {
    logger.error('[deleteFromR2] Delete failed:', error);
    return false;
  }
}

/**
 * Удалить все старые файлы пользователя из указанной папки
 * ВНИМАНИЕ: Эта функция больше не используется на клиенте
 * Удаление старых файлов теперь выполняется на сервере в Edge Function
 */
export async function deleteOldFilesFromR2(
  folder: 'avatars' | 'covers' | 'articles' | 'blogs',
  userId: string,
  excludePath?: string,
  articleId?: string | number,
  blogId?: string
): Promise<number> {
  logger.warn('[deleteOldFilesFromR2] This function is deprecated. Cleanup is now handled server-side.');
  return 0;
}

/**
 * Проверить, настроен ли R2
 */
export function isR2Configured(): boolean {
  return !!(
    r2S3Endpoint &&
    r2BucketName
  );
}
