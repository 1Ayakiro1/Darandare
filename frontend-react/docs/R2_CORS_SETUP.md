# R2 CORS: загрузка изображений из браузера

Если статьи (или аватары/обложки) создаются **без изображений**, а в консоли браузера видно:

- `CORS Missing Allow Origin`
- `Cross-Origin Request Blocked ... (Reason: CORS header 'Access-Control-Allow-Origin' missing)`
- `Status code: 403` на запросах к `*.r2.cloudflarestorage.com`

значит у бакета R2 **не настроен CORS**. Браузер блокирует прямые запросы (PUT/GET) к R2 из вашего фронтенда.

## Решение: добавить CORS-политику на бакет

### Вариант 1: Cloudflare Dashboard

1. Открой [R2 Overview](https://dash.cloudflare.com/?to=/:account/r2/overview).
2. Выбери бакет (например `aetheris-media`) → **Settings**.
3. В блоке **CORS Policy** нажми **Add CORS policy**.
4. Во вкладке **JSON** вставь содержимое файла **`r2-cors.json`** из корня `frontend-react/`:

```json
[
  {
    "AllowedOrigins": [
      "https://theinsided.fluy1337.workers.dev",
      "http://localhost:5173",
      "http://localhost:3000",
      "http://127.0.0.1:5173",
      "http://127.0.0.1:3000"
    ],
    "AllowedMethods": ["GET", "PUT", "HEAD", "DELETE"],
    "AllowedHeaders": [
      "Content-Type",
      "Authorization",
      "x-amz-date",
      "x-amz-content-sha256",
      "x-amz-security-token"
    ],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

5. **Сохрани** (Save). Подожди до ~30 секунд — распространение CORS может занять время.

**Важно:** если фронтенд открыт с другого домена (например прод или другой workers.dev), добавь его в `AllowedOrigins` (без слэша в конце: `https://your-domain.com`). Для Cloudflare Pages уже добавлен `https://theinsided.pages.dev`; для кастомного домена добавь его в `r2-cors.json` и заново примени CORS к бакету.

### Вариант 2: Wrangler CLI

Из папки `frontend-react/` (нужен включённый R2 в аккаунте Cloudflare и `wrangler login`):

```bash
npx wrangler r2 bucket cors set aetheris-media --file r2-cors.json
```

Имя бакета должно совпадать с `VITE_R2_BUCKET_NAME`. Проверка текущих правил:

```bash
npx wrangler r2 bucket cors list aetheris-media
```

Если wrangler выдаёт ошибку вроде «Please enable R2 through the Cloudflare Dashboard», настрой CORS через **Dashboard** (вариант 1).

## Проверка

1. Открой сайт с того origin, который указан в `AllowedOrigins`.
2. Создай или отредактируй статью и загрузи изображение (превью или в контент).
3. В Network вкладке запрос к `*.r2.cloudflarestorage.com` должен вернуть **200** и в ответе должны быть заголовки `Access-Control-Allow-Origin` и т.п.

## Ссылки

- [Configure CORS · Cloudflare R2](https://developers.cloudflare.com/r2/buckets/cors/)
- [R2 Wrangler commands](https://developers.cloudflare.com/r2/reference/wrangler-commands/) — `r2 bucket cors set/list/delete`
