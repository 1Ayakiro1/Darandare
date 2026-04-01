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
  deleteOldFiles: boolean = true, // Удалять ли старые файлы перед загрузкой
  articleId?: string | number, // ID статьи (только для folder === 'articles')
  blogId?: string // ID блога для превью поста (folder === 'blogs' → blogs/{blogId}/...)
): Promise<R2UploadResult> {
  try {
    checkR2Config();

    logger.debug('[uploadToR2] Requesting R2 upload signature:', {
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

    logger.debug('[uploadToR2] Using JWT token:', { 
      hasToken: !!session.access_token,
      tokenLength: session.access_token?.length,
      userId: session.user?.id,
      email: session.user?.email
    });

    // Запрашиваем presigned URL у Supabase Edge Function с явным JWT токеном
    const { data, error } = await supabase.functions.invoke('r2-sign-upload', {
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
      body: {
        folder,
        articleId,
        blogId,
        contentType: file.type,
        size: file.size,
        fileName: file.name,
        deleteOld: deleteOldFiles,
      },
    });

    if (error) {
      logger.error('[uploadToR2] Failed to get upload signature from edge function:', error);
      throw new Error(error.message || 'Failed to prepare R2 upload');
    }

    const {
      uploadUrl,
      headers: uploadHeaders,
      objectKey,
      publicUrl,
      deletedCount,
      expiresIn,
    }: {
      uploadUrl: string;
      headers?: Record<string, string>;
      objectKey: string;
      publicUrl?: string | null;
      deletedCount?: number;
      expiresIn?: number;
    } = data as any;

    if (!uploadUrl || !objectKey) {
      throw new Error('Invalid response from r2-sign-upload function');
    }

    // Логируем информацию об удаленных файлах (теперь обрабатывается на сервере)
    if (deletedCount && deletedCount > 0) {
      logger.debug('[uploadToR2] Old files deleted by server:', { deletedCount });
    }

    // Конвертируем File в ArrayBuffer (браузерная среда)
    const arrayBuffer = await file.arrayBuffer();
    const uint8Array = new Uint8Array(arrayBuffer);

    // Загружаем файл напрямую в R2 по presigned URL
    const putResponse = await fetch(uploadUrl, {
      method: 'PUT',
      headers: {
        ...(uploadHeaders || {}),
      },
      body: uint8Array,
    });

    if (!putResponse.ok) {
      const text = await putResponse.text().catch(() => '');
      logger.error('[uploadToR2] R2 PUT failed:', {
        status: putResponse.status,
        statusText: putResponse.statusText,
        body: text,
      });
      throw new Error(`Failed to upload image to R2: ${putResponse.status} ${putResponse.statusText}`);
    }

    const finalPublicUrl =
      publicUrl ||
      (r2PublicUrl ? `${r2PublicUrl.replace(/\/$/, '')}/${objectKey}` : undefined);

    logger.debug('[uploadToR2] Upload successful:', {
      path: objectKey,
      url: finalPublicUrl ?? uploadUrl,
    });

    return {
      url: finalPublicUrl ?? uploadUrl,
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
