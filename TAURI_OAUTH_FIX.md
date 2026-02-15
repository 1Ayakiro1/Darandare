# 🔧 Исправление OAuth в Tauri Desktop и в собранной веб-версии

## Почему в dev всё работает, а в build — нет?

- **`npm run dev`** — приложение крутится на **http://localhost:5173**. Этот URL у тебя уже есть в Supabase → редирект разрешён.
- **`npm run build` + `npm run preview`** — приложение крутится на **http://localhost:4173** (другой порт). Этого URL в Supabase нет → Supabase редирект туда не разрешает и отправляет на дефолт (или выдаёт ошибку).

**Что сделать:** в Supabase → Authentication → URL Configuration → **Redirect URLs** добавь:
- `http://localhost:4173`
- `http://localhost:4173/auth/callback`

И **Site URL** поставь с протоколом: `http://localhost:5173` (не просто `localhost:5173`). Сохрани. После этого OAuth в собранной версии (preview) будет работать.

---

## Важно: «Редирект на supabase.co» исправлен

Если после входа в Discord/Google вы оставались на странице Supabase (`...supabase.co`) и не возвращались в приложение — причина была в том, что в Tauri-сборке не всегда определялось окружение и в redirect подставлялся не наш URL. Теперь Tauri определяется ещё и по origin (`tauri://`, `asset.localhost`), и для redirect всегда используется **VITE_FRONTEND_URL** из `.env`. Обязательно добавьте этот URL в Supabase Redirect URLs (см. п. 3 ниже).

## Проблемы, которые были найдены:

1. ❌ **Тестовый ключ Turnstile** → OAuth кнопки блокируются в production (капчу можно отключить: `VITE_TURNSTILE_ENABLED=false`)
2. ❌ **localhost URL в VITE_FRONTEND_URL** → для production build нужен реальный домен или запущенный dev-сервер
3. ✅ **Определение Tauri** → по `__TAURI__` и по origin (`tauri://`, `asset.localhost`), redirect всегда берётся из VITE_FRONTEND_URL

---

## ✅ Что нужно сделать:

### 1. Получить настоящий Cloudflare Turnstile Site Key

**Проблема:** В `.env` используется тестовый ключ `1x00000000000000000000AA`, который работает ТОЛЬКО в dev.

**Решение:**

1. Перейдите на https://dash.cloudflare.com/
2. Выберите ваш аккаунт → **Turnstile**
3. Нажмите **Add site**
4. Заполните:
   - **Site name:** Aetheris IT Forum (или любое)
   - **Domain:** ваш домен (можно указать `localhost` для тестов)
   - **Widget Mode:** Managed
5. Скопируйте **Site Key** (публичный)
6. Откройте `frontend-react/.env`
7. Замените:
   ```env
   VITE_TURNSTILE_SITE_KEY=1x00000000000000000000AA
   ```
   на:
   ```env
   VITE_TURNSTILE_SITE_KEY=0x4AAAAAAA...  # ваш настоящий ключ
   ```

8. ⚠️ **ВАЖНО:** Также добавьте **Secret Key** в Supabase:
   - Supabase Dashboard → Authentication → Bot and Abuse Protection
   - Cloudflare Turnstile → вставьте Secret Key

---

### 2. Исправить VITE_FRONTEND_URL для Tauri

**Проблема:** В `.env` указан `http://localhost:5173`, который не работает в built Tauri приложении.

**Решение для local dev (если запускаете через `npm run tauri dev`):**
```env
VITE_FRONTEND_URL=http://localhost:5173
```

**Решение для production build:**

Вариант А: Если у вас есть production домен (например `https://aetheris.com`):
```env
VITE_FRONTEND_URL=https://aetheris.com
```

Вариант Б: Для тестирования локально (можно использовать localhost):
```env
VITE_FRONTEND_URL=http://localhost:5173
```
⚠️ Но тогда вам нужно запустить `npm run dev` в отдельном терминале, чтобы localhost:5173 был доступен.

Вариант В: Использовать локальный HTTP сервер на другом порту:
```env
VITE_FRONTEND_URL=http://127.0.0.1:8080
```
И раздавать `dist/` через `npm run start` (Express сервер на порту 8080).

---

### 3. Добавить Redirect URLs и Site URL в Supabase

**Обязательно!** Supabase должен знать, куда редиректить после OAuth.

1. Откройте Supabase Dashboard → **Authentication** → **URL Configuration**.

2. **Site URL** — обязательно с протоколом, например `http://localhost:5173` (не просто `localhost:5173`). Иначе редирект после OAuth может уходить не туда.

3. В **Redirect URLs** должны быть **все** адреса, с которых ты заходишь и куда должен вернуться редирект:

   **Локальная разработка (npm run dev, порт 5173):**
   ```
   http://localhost:5173
   http://localhost:5173/auth/callback
   http://localhost:5173/auth/desktop-callback
   ```

   **Собранная версия (npm run build && npm run preview, порт 4173):**
   ```
   http://localhost:4173
   http://localhost:4173/auth/callback
   ```
   Без этих двух строк OAuth в build/preview не заработает.

   **Tauri / deep link:**
   ```
   com.aetheris.forum://auth/callback
   ```
   Лишний вариант `com.aetheris.forum://auth/callback:5173` лучше удалить — так не используется.

   **Если заходишь с другого компа в сеть (как у тебя 192.168.50.88):** оставь `http://192.168.50.88:5173` и при необходимости добавь такой же для 4173.

4. Сохраните изменения (**Save**).

---

## 🚀 Пересборка приложения

После изменения `.env`:

```bash
# 1. Пересоберите frontend (чтобы переменные окружения попали в билд)
cd frontend-react
npm run build

# 2. Пересоберите Tauri приложение
cd ..
npm run tauri build
```

Или для dev-режима:
```bash
npm run tauri dev
```

---

## 🧪 Проверка работы

1. ✅ Запустите Tauri приложение
2. ✅ Кликните на любую OAuth кнопку (Google/GitHub/Discord/Apple)
3. ✅ Должно:
   - Появиться уведомление "Вход открыт в новом окне"
   - Открыться системный браузер с провайдером
   - После входа на провайдере → автоматически вернуться в приложение
   - Вы должны быть авторизованы

---

## 🐛 Если не работает:

### Кнопки не нажимаются:
- Проверьте, что используется **настоящий** Turnstile Site Key (не `1x00000000000000000000AA`)
- Откройте DevTools (Cmd+Option+I на macOS) → Console → проверьте ошибки

### Открывается в том же окне:
- Проверьте, что в `.env` задан правильный `VITE_FRONTEND_URL`
- Пересоберите приложение после изменения `.env`

### Не возвращает в приложение:
- Проверьте, что в Supabase Dashboard добавлены Redirect URLs
- Проверьте, что deep link scheme зарегистрирован: `com.aetheris.forum://`
- В логах системного браузера (DevTools) найдите URL redirect — он должен быть `${VITE_FRONTEND_URL}/auth/desktop-callback`

### В dev работает, в production нет:
- Проблема в тестовом Turnstile ключе — замените на настоящий
- Проверьте переменные окружения в `.env` — они должны быть правильными для production

---

## 📝 Технические изменения (для справки)

1. **Создан `src/lib/tauri.ts`** — утилиты для надежного определения Tauri environment
2. **Обновлен `src/api/auth.ts`** — теперь использует `isTauriApp()` и `openInSystemBrowser()`
3. **Обновлен `src/hooks/useTauriDeepLink.ts`** — использует новую утилиту
4. **Обновлены локализации** — добавлены тексты для toast уведомлений
5. **Добавлены комментарии в `.env.example`** — подробные инструкции для настройки

---

## 💡 Рекомендации для production:

1. Используйте **https** домен для `VITE_FRONTEND_URL` (не http)
2. Добавьте оба redirect URL в Supabase (desktop-callback и callback)
3. Настройте Turnstile с правильными доменами
4. Проверьте OAuth на всех провайдерах (Google/GitHub/Discord/Apple)
5. Тестируйте на разных ОС (macOS/Windows/Linux)
