# ProfilePage — инструкции для пересборки блоков

Этот файл содержит API, данные и требования для полной переделки профиля без контекста из прошлых сессий.

---

## 1. Profile Hero (блок баннера + аватар + имя + био + действия)

**Расположение в коде:** `ProfilePage.tsx`, первый блок внутри `<main>` после `HeaderShell`.

### Данные (уже вычислены в компоненте):

| Переменная | Тип | Описание |
|------------|-----|----------|
| `avatarSrc` | `string \| null` | URL аватара (после normalizeR2Url), или null |
| `coverSrc` | `string \| null` | URL баннера/обложки |
| `displayUsername` | `string` | Имя: nickname или username |
| `displayTag` | `string \| null` | Handle без @ (например "samurai") |
| `roleStyle` | `{ bg: string; label: string } \| null` | Стиль роли (Owner, Admin и т.д.), или null |
| `profile.user.bio` | `string \| null` | Биография |
| `displayLocation` | `string \| null` | Локация (из profileDetails или profile.user) |
| `displayWebsite` | `string \| null` | Сайт |
| `displayWebsiteHref` | `string` | URL сайта с https:// |
| `profile.stats.followers` | `number` | Количество подписчиков |
| `profile.user.memberSince` | `string` | Дата регистрации (ISO) |
| `formatDate(date)` | `(date: string) => string` | Форматирует в MM.YYYY |
| `isOwnProfile` | `boolean` | Свой профиль или чужой |
| `followStatus` | `boolean \| undefined` | Подписан ли текущий пользователь |
| `socialEntries` | `Array<{ k, href, Icon }>` | Социальные сети (Twitter, GitHub и т.д.) |

### Обработчики и компоненты:

- `handleShareProfile`, `handleCopyProfileLink`, `handleReport` — уже реализованы
- `DropdownMenu` (More), `DropdownMenu` (Social), `Button` (Settings/Follow)
- `setAvatarError`, `setCoverError` — для fallback при ошибке загрузки изображений
- `followMutation`, `unfollowMutation` — подписка/отписка

### i18n ключи:

- `profile.settings`, `profile.subscribe`, `profile.unsubscribe`
- `profile.shareProfile`, `profile.copyLink`, `profile.linkCopied`, `profile.report`
- `profile.additionalActions`, `profile.socialNetworks`
- `profile.memberSince` — «Прибыл {date}» / «Arrived {date}»
- `profile.followersLabel` — «подписчиков» / «followers»

### Требования:

- Mobile-first
- Аватар: квадратный, `border-radius: var(--radius-lg)` (тема)
- Аватар перекрывает баннер (X.com style)
- Кнопки: минимум 44×44px touch targets
- Соблюдать `.cursorrules`: Tailwind, cn(), i18n, семантика, focus-visible

---

## 2. Clans (блок кланов)

**Расположение:** внутри Grid main column, перед Pills + Tab content.

### Данные:

```ts
// (ранее: mockProfileClans — удалён; при необходимости данные брать из API/профиля)
// тип: Clan[] из @/types/explore
```

Каждый clan: `id`, `name`, `tag`, `logo`, `banner`, `description`, `totalMembers`, и др.

### i18n:

- `profile.clans` — «Кланы» / «Clans»
- `profile.clansEmpty` — пустое состояние
- `profile.clanMembers` — «участников» / «members»

### Навигация:

- `navigate(\`/explore?tab=clans&clan=${clan.id}\`)` при клике на карточку клана

### Требования:

- Карточки с logo и banner
- Сетка: 1 колонка mobile, 2 на sm+
- Соблюдать `.cursorrules`

---

## Структура страницы (текущая)

```
main
├── [1] Profile Hero — ПЕРЕДЕЛАТЬ (placeholder сейчас)
├── section (Grid)
│   ├── div (main content, order-2 lg:order-1)
│   │   ├── [2] Clans — ПЕРЕДЕЛАТЬ (placeholder сейчас)
│   │   ├── PillsGroup (Articles / Comments / Bookmarks)
│   │   └── Tab content (ArticleCard, CommentsTab, BookmarksTab)
│   └── aside (sidebar, order-1 lg:order-2)
│       └── LevelCard, AchievementsCard, ActivityFeedCard, StatsCard
```
