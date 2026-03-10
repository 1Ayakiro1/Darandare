# Список тостов Sonner с контентом

Все вызовы `toast.success`, `toast.error`, `toast.info`, `toast.warning` в проекте. Контент — ключ локализации или выражение; где указано «(RU)» — пример текста из `ru.json`.

---

## Сводка по локализации

### Показывается только ключ (ключ отсутствует в ru.json / en.json)

Таких тостов **6** (при срабатывании пользователь видит строку вида `createBlog.avatarInvalidType` вместо перевода):

| Ключ | Где используется |
|------|------------------|
| `createBlog.avatarInvalidType` | CreateBlogPage — неверный тип файла аватара |
| `createBlog.avatarTooLarge` | CreateBlogPage — аватар больше лимита |
| `createBlog.slugTaken` | CreateBlogPage — slug блога уже занят |
| `createArticle.loadError` | CreateArticlePage, EditArticlePage — ошибка загрузки статьи |
| `createArticle.articleNotFound` | CreateArticlePage, EditArticlePage — статья не найдена |
| `createArticle.editNotAuthorized` | CreateArticlePage, EditArticlePage — нет прав на редактирование |

*Примечание:* `createArticle.fileTooLarge` добавлен в локали ранее; при отсутствии других ключей в текущей сессии они тоже будут отображаться как ключ.

### Вообще без локализации (fallback — только английская строка)

Таких мест **9** (при отсутствии `error.message` / ответа API пользователь видит захардкоженный EN-текст):

| Файл | Fallback-текст |
|------|-----------------|
| BlogManageSheet.tsx | `'Failed to add editor'` |
| BlogManageSheet.tsx | `'Failed to remove editor'` |
| BlogManageSheet.tsx | `'Failed to ban user'` |
| BlogManageSheet.tsx | `'Failed to unban'` |
| BlogManageSheet.tsx | `'Failed to delete blog'` |
| BlogPage.tsx | `'Failed to subscribe'` |
| BlogPage.tsx | `'Failed to unsubscribe'` |
| BlogPostEditor.tsx | `'Failed to publish'` |
| CreateBlogPage.tsx | `'Failed to create blog'` (в catch, когда err не Error) |

Плюс **1** случай, когда в тост уходит только динамическое сообщение без ключа: `DraftsPage.tsx` — `toast.error(msg)` (если `msg` с бэкенда на EN, пользователь видит его без перевода).

### Итого

- **6** тостов могут показывать только ключ (нет ключа в локали).
- **10** тостов/мест могут показывать только английский текст (нет вызова `t()` для заголовка или используется только fallback/динамическое сообщение).

---

## AccountSheet.tsx
| Тип     | Title (ключ/выражение)     | Контент (RU)      |
|---------|----------------------------|-------------------|
| success | `accountSheet.signedOut`   | Вы вышли из аккаунта |

---

## ArticleCard.tsx
| Тип     | Title (ключ/выражение)     | Контент (RU)      |
|---------|----------------------------|-------------------|
| error   | `article.reactionError`   | Ошибка |
| warning | `article.authRequired`     | Требуется авторизация |
| error   | `article.bookmarkError`    | Ошибка |
| success | `article.shared`          | Поделились |
| success | `article.copied`           | Скопировано |
| error   | `article.shareFailed`      | Не удалось поделиться |

---

## ArticleCardSquare.tsx
| Тип     | Title (ключ/выражение)     | Контент (RU)      |
|---------|----------------------------|-------------------|
| error   | `article.reactionError`   | Ошибка |
| warning | `article.authRequired` + description | Требуется авторизация |
| error   | `article.bookmarkError` + description | Ошибка |
| success | `article.shared` + description | Поделились |
| success | `article.copied` + description | Скопировано |
| error   | `article.shareFailed` + description | Не удалось поделиться |

---

## ArticleComments.tsx
| Тип     | Title (ключ/выражение)     | Контент (RU)      |
|---------|----------------------------|-------------------|
| success | `article.commentSaved`    | Комментарий сохранён |
| error   | getErrorMessage \|\| `article.commentError` | Ошибка |
| success | `article.commentUpdated`  | Комментарий обновлен |
| success | `article.commentDeleted`  | Комментарий удален |
| error   | `article.reactionError`   | Ошибка |
| error   | `article.emptyComment`    | Пустой комментарий |
| error   | `article.commentTooLong`  | Комментарий слишком длинный |

---

## ArticlePage.tsx
| Тип     | Title (ключ/выражение)     | Контент (RU)      |
|---------|----------------------------|-------------------|
| warning | `article.wait`            | Подождите |
| error   | `article.reactionError`    | Ошибка |
| success | `collections.addedToCollection` | Добавлено в коллекцию |
| info    | `collections.alreadyInCollection` | Статья уже в этой коллекции |
| error   | `common.error`             | Ошибка |
| success | `collections.removedFromCollection` | Убрано из коллекции |
| warning | `article.authRequired`     | Требуется авторизация |
| success | `article.removedFromBookmarks` / `article.savedToBookmarks` | Статья удалена из закладок / Добавлено в закладки |
| error   | `common.error`             | Ошибка |
| success | `article.deleted`          | Статья удалена |
| error   | `article.articleError`     | Ошибка загрузки статьи |

---

## ArticleSharePanel.tsx
| Тип     | Title (ключ/выражение)     | Контент (RU)      |
|---------|----------------------------|-------------------|
| success | `article.linkCopied`      | Ссылка скопирована |
| error   | `article.copyError`       | Ошибка копирования |
| success | `article.shared`         | Поделились |
| error   | `article.shareFailed`    | Не удалось поделиться |

---

## AuthPage.tsx
| Тип  | Title (ключ/выражение)     | Контент (RU)      |
|------|----------------------------|-------------------|
| info | `auth.oauthOpenedExternally` | Авторизация открыта во внешнем браузере |

---

## AuthCallbackPage.tsx
| Тип     | Title (ключ/выражение)     | Контент (RU)      |
|---------|----------------------------|-------------------|
| success | `auth.signedInSuccess`     | Вход выполнен |

---

## BlogInfoContent.tsx
| Тип     | Title (ключ/выражение)     | Контент (RU)      |
|---------|----------------------------|-------------------|
| success | `blog.copyLink`            | Ссылка скопирована |
| error   | `common.error`             | Ошибка |

---

## BlogManageSheet.tsx
| Тип     | Title (ключ/выражение)     | Контент (RU)      |
|---------|----------------------------|-------------------|
| success | `blog.editorAdded`         | Редактор добавлен |
| error   | e.message \|\| 'Failed to add editor' | динамический / EN fallback |
| success | `blog.editorRemoved`       | Редактор удалён |
| error   | e.message \|\| 'Failed to remove editor' | динамический / EN fallback |
| success | `blog.userBanned`          | Пользователь заблокирован |
| success | `blog.userUnbanned`        | Пользователь разблокирован |
| success | `blog.deleteBlogSuccess`   | Блог удалён |
| error   | e.message \|\| 'Failed to delete blog' | динамический / EN fallback |

---

## BlogPage.tsx
| Тип     | Title (ключ/выражение)     | Контент (RU)      |
|---------|----------------------------|-------------------|
| success | `blog.subscribe`           | Подписка оформлена |
| error   | e.message \|\| 'Failed to subscribe' | динамический |
| success | `blog.unsubscribe`         | Подписка отменена |
| error   | e.message \|\| 'Failed to unsubscribe' | динамический |

---

## CollectionDetailPage.tsx / CollectionsListPage.tsx
| Тип     | Title (ключ/выражение)     | Контент (RU)      |
|---------|----------------------------|-------------------|
| success | `collections.updated`      | Коллекция обновлена |
| error   | getErrorMessage \|\| `common.error` | Ошибка |
| success | `collections.deleted`      | Коллекция удалена |
| success | `collections.removedFromCollection` | Убрано из коллекции |
| success | `collections.created`      | Коллекция создана |

---

## CreateArticlePage.tsx
| Тип     | Title (ключ/выражение)     | Контент (RU)      |
|---------|----------------------------|-------------------|
| error   | error?.message \|\| `draftRecovery.saveError` | динамический |
| error   | `createArticle.invalidImageUrl` | Некорректная ссылка на изображение |
| error   | `createArticle.maxTagsReached` | Достигнут лимит тегов |
| error   | `createArticle.tagTooLong` | Тег слишком длинный |
| error   | `createArticle.editNotAuthorized` | Нет прав на редактирование |
| error   | `createArticle.articleNotFound` | Статья не найдена |
| error   | `createArticle.loadError`  | Ошибка загрузки статьи |
| error   | `createArticle.authRequired` | Требуется авторизация |
| warning | `createArticle.saveCooldown` | Подождите перед повторным сохранением |
| error   | `createArticle.addContentFirst` | Сначала добавьте контент |
| error   | `createArticle.excerptRequired` | Требуется описание |
| error   | `createArticle.imageUploadFailed` | Ошибка загрузки изображения |
| error   | `createArticle.unsupportedFile` | Неподдерживаемый файл |
| error   | `createArticle.fileTooLarge` | Файл слишком большой |
| error   | `createArticle.imageProcessingFailed` | Ошибка обработки изображения |
| warning | `createArticle.guidelinesTitle` | Правила перед публикацией |
| error   | `createArticle.titleRequired` | Требуется заголовок |
| error   | `createArticle.contentRequired` | Требуется содержание |
| error   | `createArticle.contentTooLong` | Контент слишком длинный |
| success | `createArticle.publicationSuccess` | Статья опубликована |
| error   | `createArticle.maxHubsExceeded` | Не более 3 хабов на статью |
| error   | `createArticle.error.realmRequired` / publicationFailed | Выберите раздел (IT, Наука, Жизнь) / Ошибка публикации |
| error   | msg \|\| `createArticle.publicationFailed` | динамический |

---

## CreatePostPage.tsx
| Тип     | Title (ключ/выражение)     | Контент (RU)      |
|---------|----------------------------|-------------------|
| success | `common.success`           | Успешно |

---

## DiscussionDetailPage.tsx
| Тип     | Title (ключ/выражение)     | Контент (RU)      |
|---------|----------------------------|-------------------|
| error   | `article.reactionError`    | Ошибка |
| success | `article.copied`           | Скопировано |
| success | `community.discussionDeleted` | Обсуждение удалено |
| error   | `community.deleteDiscussionError` | Не удалось удалить обсуждение |

---

## DraftRecoveryDialog.tsx
| Тип     | Title (ключ/выражение)     | Контент (RU)      |
|---------|----------------------------|-------------------|
| success | `draftRecovery.deleted`    | Черновик удалён |
| error   | `draftRecovery.deleteError` | Ошибка удаления |
| success | `draftRecovery.saved`       | Черновик сохранён |
| error   | error?.message \|\| `draftRecovery.saveError` | динамический |

---

## DraftsPage.tsx
| Тип     | Title (ключ/выражение)     | Контент (RU)      |
|---------|----------------------------|-------------------|
| success | `drafts.deleted`           | Черновик удален |
| error   | msg                        | динамический |
| error   | `drafts.draftNotFound`     | Черновик не найден |
| error   | error?.message \|\| `drafts.draftNotFound` | динамический |

---

## EditArticlePage.tsx
| Тип     | Title (ключ/выражение)     | Контент (RU)      |
|---------|----------------------------|-------------------|
| error   | `createArticle.invalidImageUrl` \|\| `common.error` | Некорректная ссылка на изображение |
| error   | `createArticle.maxTagsReached` | Достигнут лимит тегов |
| error   | `createArticle.tagTooLong` | Тег слишком длинный |
| error   | `createArticle.editNotAuthorized` | Нет прав на редактирование |
| error   | `createArticle.articleNotFound` | Статья не найдена |
| error   | `createArticle.loadError`  | Ошибка загрузки статьи |
| error   | `createArticle.authRequired` | Требуется авторизация |
| warning | `createArticle.saveCooldown` | Подождите |
| error   | `createArticle.addContentFirst` | Сначала добавьте контент |
| error   | `createArticle.excerptRequired` | Требуется описание |
| error   | `createArticle.imageUploadFailed` | Ошибка загрузки изображения |
| success | `createArticle.draftSaved` | Черновик сохранен |
| error   | message \|\| `createArticle.unableToSaveDraft` | динамический |
| error   | `createArticle.unsupportedFile` | Неподдерживаемый файл |
| error   | `createArticle.fileTooLarge` | Файл слишком большой |
| error   | `createArticle.imageProcessingFailed` | Ошибка обработки изображения |
| error   | `createArticle.unableToLoadDraft` | Не удалось загрузить черновик |
| error   | `createArticle.titleRequired` | Требуется заголовок |
| error   | `createArticle.contentRequired` | Требуется содержание |
| error   | `createArticle.contentTooLong` | Контент слишком длинный |
| error   | `createArticle.editorNotReady` | Редактор не готов |
| error   | `createArticle.articleNotFound` | Статья не найдена |
| success | createArticle.success.updated / articlePublished | Статья обновлена / Статья опубликована |
| error   | message \|\| `createArticle.publicationFailed` | динамический |

---

## OnboardingPage.tsx
| Тип     | Title (ключ/выражение)     | Контент (RU)      |
|---------|----------------------------|-------------------|
| error   | `onboarding.fillRequiredFields` | Заполните обязательные поля |
| error   | `settings.profile.nicknameTooLong` | Псевдоним слишком длинный |
| success | `onboarding.profileSaved`  | Профиль сохранён |
| error   | `settings.profile.tagValidationError` | 3–24 символа: только латиница, цифры и подчёркивание. |
| error   | `settings.profile.tagTaken` | Этот тег уже занят. |
| error   | error?.message \|\| `onboarding.failedToSaveProfile` | динамический |
| success | `onboarding.subscriptionsSaved` | Подписки сохранены |
| error   | err?.message \|\| `onboarding.failedToSaveSubscriptions` | динамический |

---

## ProfilePage.tsx
| Тип     | Title (ключ/выражение)     | Контент (RU)      |
|---------|----------------------------|-------------------|
| success | `profile.followed`         | Подписка оформлена |
| error   | `common.error`             | Ошибка |
| success | `profile.unfollowed`       | Подписка отменена |
| success | `profile.linkCopied`       | Ссылка скопирована |
| error   | `profile.copyError`        | Не удалось скопировать ссылку |

---

## ProfileSettings.tsx
| Тип     | Title (ключ/выражение)     | Контент (RU)      |
|---------|----------------------------|-------------------|
| info    | `settings.profile.waitForRealms` | Загрузка разделов. Подождите... |
| error   | `settings.profile.nicknameTooShort` | Псевдоним слишком короткий |
| error   | `settings.profile.nicknameTooLong` | Псевдоним слишком длинный |
| error   | `settings.profile.tagValidationError` | 3–24 символа: только латиница... |
| error   | `settings.profile.bioTooLong` | Биография слишком длинная |
| success | `settings.profile.profileUpdated` | Профиль обновлён |
| error   | `settings.profile.tagValidationError` / tagTaken / profileUpdateFailed | см. ключи выше |
| success | `settings.profile.contactDetailsSaved` | Контакты сохранены |
| success | `settings.profile.professionalProfileSaved` | Профиль сохранён |

---

## ReadingListPage.tsx
| Тип     | Title (ключ/выражение)     | Контент (RU)      |
|---------|----------------------------|-------------------|
| success | `bookmarks.remove`         | Удалено из закладок |
| error   | `bookmarks.removeError`    | Ошибка удаления |
| success | `article.shared` / `article.copied` | Поделились / Скопировано |
| error   | `article.shareFailed`      | Не удалось поделиться |

---

## ReportDialog.tsx
| Тип     | Title (ключ/выражение)     | Контент (RU)      |
|---------|----------------------------|-------------------|
| error   | `report.loginRequired`     | Войдите, чтобы отправить жалобу |
| success | `report.submitted`         | Жалоба отправлена |
| error   | e.message \|\| `common.error` | динамический |

---

## Settings: AppearanceSettings.tsx, ThemeBuilderModal.tsx, HotkeysSettings.tsx, LanguageSettings.tsx, NotificationsSettings.tsx, BillingSettings.tsx, SessionsSettings.tsx
| Тип     | Title (ключ/выражение)     | Контент (RU)      |
|---------|----------------------------|-------------------|
| success | `settings.appearance.themeRemovedFromFavorites` / themeAddedToFavorites | Убрано из избранного / Добавлено в избранное |
| error   | `settings.appearance.themeNameRequired` | Введите название темы |
| success | `settings.appearance.themeCreated` / themeDeleted / themeImported / themeReset | Тема создана / удалена / импортирована / сброшена |
| error   | `settings.appearance.importFailed` | Ошибка импорта |
| success | `settings.appearance.themeApplied` / themeExported | Тема применена / Экспортировано |
| error   | `settings.appearance.enterThemeName` / invalidJson | Введите название темы / Неверный JSON |
| success | `settings.hotkeys.resetDone` | Горячие клавиши сброшены |
| success | `settings.language.languageSaved` | Язык сохранён |
| success | `settings.notifications.preferencesSaved` | Настройки уведомлений сохранены |
| error   | `common.error`             | Ошибка |
| success | `settings.billing.cancelSuccess` / reactivateSuccess | Подписка отменена / Подписка возобновлена |
| error   | `settings.billing.error`   | Ошибка оплаты |
| success | `settings.sessions.sessionRevoked` / otherSessionsSignedOut | Сессия завершена / Другие устройства вышли |
| error   | `settings.sessions.revokeError` | Ошибка завершения сессии |

---

## useSessionGuard.ts
| Тип     | Title (ключ/выражение)     | Контент (RU)      |
|---------|----------------------------|-------------------|
| error   | `settings.sessions.sessionExpired` | Сессия истекла (duration: 5000) |

---

## useHubSubscription.ts
| Тип     | Title (ключ/выражение)     | Контент (RU)      |
|---------|----------------------------|-------------------|
| success | `feedSettings.subscribedSuccess` (name: hub) | Подписка на хаб оформлена |

---

## useDraftSync.ts
| Тип     | Title (ключ/выражение)     | Контент (RU)      |
|---------|----------------------------|-------------------|
| error   | `createArticle.unableToLoadDraft` | Не удалось загрузить черновик |
| error   | `createArticle.authRequired` | Требуется авторизация |
| warning | `createArticle.saveCooldown` | Подождите |
| success | `draftRecovery.saved`       | Черновик сохранён |
| error   | error?.message \|\| `draftRecovery.saveError` | динамический |

---

## useRateLimitHandler.ts
| Тип     | Title (ключ/выражение)     | Контент (RU)      |
|---------|----------------------------|-------------------|
| warning | title (common.rateLimitExceeded) | Слишком много запросов (id: rate-limit) |

---

## PricingPage.tsx
| Тип     | Title (ключ/выражение)     | Контент (RU)      |
|---------|----------------------------|-------------------|
| success | `pricing.paymentSuccess`   | Оплата прошла успешно |
| error   | message \|\| `pricing.paymentError` | динамический |

---

## SiteHeader.tsx
| Тип  | Title (ключ/выражение)     | Контент (RU)      |
|------|----------------------------|-------------------|
| info | `common.inDevelopment`     | В разработке |

---

## Admin: AdminReportsPage, AdminSettingsPage, AdminNotificationsPage, AdminSubscriptionsPage, AdminTasksPage, AdminUsersPage
| Тип     | Title (ключ/выражение)     | Контент (RU)      |
|---------|----------------------------|-------------------|
| success | `admin.reports.resolved` / dismissed | Жалоба рассмотрена / Отклонена |
| error   | e.message \|\| `common.error` | динамический |
| info    | `common.notImplemented`   | Пока не реализовано |
| success | `admin.settings.saved`     | Настройки сохранены |
| success | `admin.notifications.sent` | Уведомления отправлены |
| success | `admin.subscriptions.extendSuccess` / cancelSuccess / expireSuccess / createSuccess | Подписка продлена / отменена / истекла / создана |
| error   | `admin.subscriptions.invalidDays` / duplicateSubscription / actionError | Некорректные дни / Дубликат подписки / Ошибка действия |
| success | `admin.tasks.created` / deleted | Задача создана / удалена |
| success | `admin.users.banSuccess` / unbanSuccess | Пользователь заблокирован / разблокирован |

---

## PostCard.tsx
| Тип     | Title (ключ/выражение)     | Контент (RU)      |
|---------|----------------------------|-------------------|
| success | `common.copied`            | Скопировано |
| success | `common.success`           | Успешно |
| error   | err.message \|\| `common.error` | динамический |

---

## UserCardPopover.tsx
| Тип     | Title (ключ/выражение)     | Контент (RU)      |
|---------|----------------------------|-------------------|
| success | `profile.followed`         | Подписка оформлена |
| success | `profile.unfollowed`       | Подписка отменена |

---

## CreateBlogPage.tsx
| Тип     | Title (ключ/выражение)     | Контент (RU)      |
|---------|----------------------------|-------------------|
| error   | `createArticle.fileTooLarge` | Файл слишком большой |

---

**Примечания:**
- «динамический» — текст приходит из `error?.message`, `getErrorMessage(error, t)` или другого runtime-значения.
- Fallback в коде (например `|| 'File too large'`) используется, если ключ в локали не найден.
- Полный перечень с номерами и описаниями см. в `TOASTS_FULL_LIST.md`.
