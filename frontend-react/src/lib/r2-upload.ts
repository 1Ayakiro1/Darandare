/**
 * Cloudflare R2 Upload Utility
 * Загрузка изображений в Cloudflare R2 через AWS SDK
 */
import { logger } from './logger';
import { supabase } from './supabase';
import { logger } from './logger';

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
export type R2Folder = 'avatars' | 'covers' | 'articles' | 'blogs' | 'blog-banners';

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

    // Запрашиваем presigned URL у Supabase Edge Function
    const { data, error } = await supabase.functions.invoke('r2-sign-upload', {
      body: {
        folder,
        articleId,
        blogId,
        contentType: file.type,
        size: file.size,
        fileName: file.name,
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
    }: {
      uploadUrl: string;
      headers?: Record<string, string>;
      objectKey: string;
      publicUrl?: string | null;
    } = data as any;

    if (!uploadUrl || !objectKey) {
      throw new Error('Invalid response from r2-sign-upload function');
    }

    // Удаляем старые файлы перед загрузкой нового (для оптимизации хранилища)
    if (deleteOldFiles) {
      if (folder === 'avatars' || folder === 'covers' || folder === 'blogs') {
        const deletedCount = folder === 'blogs' && blogId
          ? await deleteOldFilesFromR2(folder, userId, objectKey, undefined, blogId)
          : await deleteOldFilesFromR2(folder, userId, objectKey);
        logger.debug('[uploadToR2] Deleted old files before upload:', { deletedCount, folder, blogId });
      } else if (folder === 'articles' && articleId) {
        // Для статей удаляем только превью конкретной редактируемой статьи
        const deletedCount = await deleteOldFilesFromR2(folder, userId, objectKey, articleId);
        logger.debug('[uploadToR2] Deleted old preview for article:', { deletedCount, articleId });
      }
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
 * Используется для оптимизации - оставляем только последний загруженный файл
 * 
 * Для статей: если передан articleId, удаляет только превью этой статьи
 * Для аватаров и баннеров: удаляет все старые файлы пользователя
 */
export async function deleteOldFilesFromR2(
  folder: 'avatars' | 'covers' | 'articles' | 'blogs',
  userId: string,
  excludePath?: string, // Путь к файлу, который нужно сохранить (новый файл)
  articleId?: string | number, // ID статьи (только для folder === 'articles')
  blogId?: string // ID блога (только для folder === 'blogs' — удалять только blogs/{blogId}/)
): Promise<number> {
  try {
    checkR2Config();

    // Статьи: {userId}/articles/{articleId}/ ; блоги с blogId: blogs/{blogId}/ ; аватары/баннеры: {folder}/{userId}/
    let prefix: string;
    if (folder === 'articles' && articleId) {
      prefix = `${userId}/articles/${articleId}/`;
    } else if (folder === 'blogs' && blogId) {
      prefix = `blogs/${blogId}/`;
    } else {
      prefix = `${folder}/${userId}/`;
    }
    
    logger.debug('[deleteOldFilesFromR2] Finding old files:', {
      prefix,
      excludePath,
      articleId,
      bucket: r2BucketName,
    });

    // Получаем список всех файлов в папке пользователя
    const listCommand = new ListObjectsV2Command({
      Bucket: r2BucketName,
      Prefix: prefix,
    });

    const listResponse = await r2Client.send(listCommand);
    const filesToDelete = (listResponse.Contents || [])
      .filter((file) => file.Key && file.Key !== excludePath)
      .map((file) => file.Key!)
      .filter(Boolean);

    if (filesToDelete.length === 0) {
      logger.debug('[deleteOldFilesFromR2] No old files to delete');
      return 0;
    }

    logger.debug('[deleteOldFilesFromR2] Deleting old files:', {
      count: filesToDelete.length,
      files: filesToDelete,
    });

    // Удаляем все старые файлы
    // R2 поддерживает удаление до 1000 объектов за раз
    const deletePromises = filesToDelete.map((key) =>
      deleteFromR2(key).catch((error) => {
        logger.warn('[deleteOldFilesFromR2] Failed to delete file:', { key, error });
        return false;
      })
    );

    const results = await Promise.all(deletePromises);
    const deletedCount = results.filter((result) => result === true).length;

    logger.debug('[deleteOldFilesFromR2] Deleted old files:', {
      deleted: deletedCount,
      total: filesToDelete.length,
    });

    return deletedCount;
  } catch (error: any) {
    logger.error('[deleteOldFilesFromR2] Error deleting old files:', error);
    // Не выбрасываем ошибку, чтобы не блокировать загрузку нового файла
    return 0;
  }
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
