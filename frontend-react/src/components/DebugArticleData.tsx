import { useEffect, useState } from 'react';
import { getArticles } from '@/api/articles';
import { normalizeR2Url } from '@/lib/r2-url-helper';

export default function DebugArticleData() {
  const [debugData, setDebugData] = useState<any[]>([]);

  useEffect(() => {
    const fetchDebugData = async () => {
      try {
        const result = await getArticles({ page: 1, pageSize: 3 });
        const debug = result.data.map(article => ({
          id: article.id,
          title: article.title?.substring(0, 50),
          preview_image_raw: article.previewImage,
          preview_image_type: typeof article.previewImage,
          preview_image_length: article.previewImage?.length,
          normalized_url: normalizeR2Url(article.previewImage),
          normalized_type: typeof normalizeR2Url(article.previewImage),
          env_r2_public_url: import.meta.env.VITE_R2_PUBLIC_URL,
          env_r2_bucket_name: import.meta.env.VITE_R2_BUCKET_NAME,
        }));
        setDebugData(debug);
      } catch (error) {
        console.error('Debug fetch error:', error);
      }
    };

    fetchDebugData();
  }, []);

  if (debugData.length === 0) {
    return <div style={{ padding: '20px', background: '#f0f0f0', margin: '20px' }}>
      <h3>Загрузка отладочных данных...</h3>
    </div>;
  }

  return (
    <div style={{ padding: '20px', background: '#f0f0f0', margin: '20px', fontFamily: 'monospace', fontSize: '12px' }}>
      <h3>Отладочные данные статей:</h3>
      {debugData.map((article, index) => (
        <div key={article.id} style={{ marginBottom: '20px', padding: '10px', background: 'white', border: '1px solid #ccc' }}>
          <h4>Статья {index + 1}: {article.id}</h4>
          <p><strong>Title:</strong> {article.title}</p>
          <p><strong>preview_image_raw:</strong> {JSON.stringify(article.preview_image_raw)}</p>
          <p><strong>preview_image_type:</strong> {article.preview_image_type}</p>
          <p><strong>preview_image_length:</strong> {article.preview_image_length}</p>
          <p><strong>normalized_url:</strong> {JSON.stringify(article.normalized_url)}</p>
          <p><strong>normalized_type:</strong> {article.normalized_type}</p>
          <p><strong>VITE_R2_PUBLIC_URL:</strong> {article.env_r2_public_url || 'не задан'}</p>
          <p><strong>VITE_R2_BUCKET_NAME:</strong> {article.env_r2_bucket_name || 'не задан'}</p>
        </div>
      ))}
    </div>
  );
}
