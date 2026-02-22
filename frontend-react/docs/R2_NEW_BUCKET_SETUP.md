# Новый R2 бакет: создание и подключение к проекту

Если текущий бакет привязан к чужому аккаунту Cloudflare и настроить его нельзя — создай **новый бакет в своём аккаунте** и подключи его к приложению через переменные окружения.

---

## Шаг 1. Включить R2 и создать бакет

1. Зайди в [Cloudflare Dashboard](https://dash.cloudflare.com/) и выбери **свой** аккаунт.
2. В левом меню: **R2 Object Storage** → [Overview](https://dash.cloudflare.com/?to=/:account/r2/overview).
3. Если R2 ещё не включён — нажми **Purchase R2** (есть бесплатный лимит).
4. Нажми **Create bucket**.
5. Укажи имя, например `aetheris-media` (или любое другое — его потом пропишешь в `.env`).
6. Регион можно оставить по умолчанию. **Create bucket**.

---

## Шаг 2. Узнать Account ID (для S3 endpoint)

Endpoint для S3-совместимого API имеет вид:

```text
https://<ACCOUNT_ID>.r2.cloudflarestorage.com
```

**Как узнать Account ID:**

- В Dashboard в правой колонке на странице R2 Overview часто показывают **Account ID**.
- Либо: **Profile** (иконка профиля) → **Account ID** (в разделе Account details).  
- Документация: [Find account and zone IDs](https://developers.cloudflare.com/fundamentals/account/find-account-and-zone-ids/).

Итог: запомни или сохрани `ACCOUNT_ID`. Endpoint будет:

```text
https://<ACCOUNT_ID>.r2.cloudflarestorage.com
```

---

## Шаг 3. Создать R2 API токен

Без токена приложение не сможет загружать и читать объекты в бакете.

1. На странице R2 Overview нажми **Manage R2 API tokens**.
2. **Create API token**.
3. Выбери тип:
   - **Create Account API token** — привязан к аккаунту (удобно для проекта).
   - **Create User API token** — привязан к твоему пользователю.
4. **Permissions:** выбери **Object Read & Write**.
5. В **Specify bucket(s)** выбери только что созданный бакет (или «Apply to all buckets», если один бакет).
6. **Create API token**.
7. **Важно:** сразу скопируй и сохрани в надёжное место:
   - **Access Key ID**
   - **Secret Access Key**  

   Secret Access Key больше нигде не показывается.

---

## Шаг 4. (Опционально) Публичный доступ к файлам

Приложение умеет работать двумя способами:

- **С публичным URL** — картинки отдаются по постоянной ссылке (например `https://<xxx>.r2.dev/...`). Нужно включить у бакета публичный доступ.
- **Без публичного URL** — приложение само генерирует presigned-ссылки (временные). Публичный доступ к бакету не обязателен.

### Вариант A: включить публичный доступ (проще для отдачи картинок)

1. R2 → твой бакет → **Settings**.
2. Блок **Public access** → **Allow Access** (или **Connect domain**).
3. Выбери **R2.dev subdomain** — Cloudflare выдаст URL вида `https://pub-<id>.r2.dev`. Скопируй его — это будет `VITE_R2_PUBLIC_URL`.

### Вариант B: не включать публичный доступ

В `.env` **не задавай** `VITE_R2_PUBLIC_URL` (или оставь пустым). Код будет использовать presigned URL для отдачи загруженных файлов.

---

## Шаг 5. Настроить CORS на бакете

Иначе браузер будет блокировать загрузку файлов с фронтенда (ошибки CORS в консоли).

1. R2 → твой бакет → **Settings**.
2. **CORS Policy** → **Add CORS policy**.
3. Во вкладке **JSON** вставь содержимое файла **`r2-cors.json`** из корня `frontend-react/`.
4. Если фронт открывается с другого домена — добавь его в массив `AllowedOrigins` (формат: `https://your-site.com`, без слэша в конце).
5. **Save**.

Подробнее: [R2_CORS_SETUP.md](./R2_CORS_SETUP.md).

---

## Шаг 6. Прописать переменные в проекте

В **`frontend-react/.env`** (и при деплое — в переменных окружения сборки) задай:

```env
# Cloudflare R2 — твой новый бакет
VITE_R2_S3_ENDPOINT=https://<ТВОЙ_ACCOUNT_ID>.r2.cloudflarestorage.com
VITE_R2_ACCESS_KEY_ID=<твой Access Key ID из шага 3>
VITE_R2_SECRET_ACCESS_KEY=<твой Secret Access Key из шага 3>
VITE_R2_BUCKET_NAME=<имя бакета из шага 1, например aetheris-media>

# Опционально: только если включил публичный доступ (шаг 4A)
VITE_R2_PUBLIC_URL=https://pub-<id>.r2.dev

# Использовать R2 для загрузки изображений
VITE_STORAGE_PROVIDER=r2
```

Подставь свои значения:

- `<ТВОЙ_ACCOUNT_ID>` — из шага 2.
- Access Key ID и Secret Access Key — из шага 3.
- Имя бакета — как при создании в шаге 1.
- `VITE_R2_PUBLIC_URL` — только если включал публичный r2.dev в шаге 4A.

**Важно:** не коммить `.env` в Git. Для деплоя (Cloudflare Pages / Workers и т.п.) эти же переменные нужно задать в настройках сборки (Environment variables).

---

## Шаг 7. Проверка

1. Перезапусти dev-сервер (`npm run dev` в `frontend-react/`).
2. Создай или отредактируй статью и загрузи изображение (превью или в контент).
3. В Network вкладке запрос к `*.r2.cloudflarestorage.com` должен уходить без CORS-ошибок и возвращать 200.
4. Картинка должна отображаться (по публичному URL или по presigned, в зависимости от шага 4).

---

## Краткий чеклист

- [ ] R2 включён в аккаунте Cloudflare.
- [ ] Создан бакет (имя записано в `VITE_R2_BUCKET_NAME`).
- [ ] Узнан Account ID, endpoint: `https://<ACCOUNT_ID>.r2.cloudflarestorage.com`.
- [ ] Создан R2 API токен с **Object Read & Write** для этого бакета, сохранены Access Key ID и Secret Access Key.
- [ ] (По желанию) Включён публичный доступ и скопирован `VITE_R2_PUBLIC_URL`.
- [ ] На бакет добавлена CORS-политика из `r2-cors.json`.
- [ ] В `.env` прописаны все `VITE_R2_*` и `VITE_STORAGE_PROVIDER=r2`.
- [ ] Загрузка изображений в статье проверена в браузере.

После этого приложение будет использовать **твой** новый бакет; старый бакет из чужого аккаунта в настройках больше не нужен.
