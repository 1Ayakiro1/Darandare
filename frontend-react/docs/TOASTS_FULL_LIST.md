# Полный список тостов и уведомлений на сайте Aetheris

**Источник:** компонент `toast()` из `@/components/ui/use-toast` (Radix UI Toast). Рендер: `<Toaster />` в `app/root.tsx`.

**Локализация:** ключи через `useTranslation()` → `t('key')` из `src/locales/ru.json` / `en.json`. Если в таблице указано «Локализовано: да» — используется только `t(...)` (или `t(...)` с fallback на EN строку в коде). «Нет» — строка захардкожена на английском.

---

## 1. Общие (common) — используются в нескольких местах

| Ключ / контекст | Описание | Вариант | Локализовано |
|-----------------|----------|---------|--------------|
| `common.error` | Общая ошибка (title) | default / destructive | Да |
| `common.notImplemented` | Функция не реализована | default | Да |
| `common.inDevelopment` | Функция в разработке | default | Да |
| `common.rateLimitExceeded` | Слишком много запросов | destructive | Да (с fallback) |
| `common.waitOneSecond` / `common.waitSeconds` | Подождать N сек | — | Да (с fallback) |
| `common.waitAMoment` | Подождите немного | — | Да (с fallback) |
| `common.unknownError` | Неизвестная ошибка | — | Да |

---

## 2. По файлам и местам вызова

### 2.1. `src/components/AccountSheet.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| После выхода | `accountSheet.signedOut` | — | default | Да |

---

### 2.2. `src/components/FriendsSheet.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Клик по действию «в разработке» | `common.inDevelopment` | — | default | Да |

---

### 2.3. `src/components/SiteHeader.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Клик по пункту навигации «в разработке» | `common.inDevelopment` | — | default | Да |

---

### 2.4. `src/components/ReloadPrompt.tsx` (PWA)
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Доступно обновление SW | `pwa.updateAvailable` | `pwa.updateDescription` | default, duration: Infinity, action: Reload | Да |

---

### 2.5. `src/components/DraftRecoveryDialog.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Черновик удалён | `draftRecovery.deleted` | `draftRecovery.deletedDescription` | default | Да |
| Ошибка удаления черновика | `draftRecovery.deleteError` | `draftRecovery.deleteErrorDescription` | destructive | Да |
| Черновик сохранён | `draftRecovery.saved` | `draftRecovery.savedDescription` | default | Да |
| Ошибка сохранения черновика | `draftRecovery.saveError` | error?.message \|\| `draftRecovery.saveErrorDescription` | destructive | Да |

---

### 2.6. `src/components/ReportDialog.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Не авторизован | `common.error` | `report.loginRequired` | destructive | Да |
| Жалоба отправлена | `report.submitted` | `report.submittedDescription` | default | Да |
| Ошибка отправки | `common.error` | e.message | destructive | Да |

---

### 2.7. `src/components/RichTextEditor.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Горячая клавиша переназначена | `settings.hotkeys.reassigned` | `settings.hotkeys.reassignedDescription` (other: editor.hotkey*) | default | Да |

---

### 2.8. `src/hooks/useRateLimitHandler.ts`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Rate limit (с waitTime) | `common.rateLimitExceeded` | `common.waitOneSecond` / `common.waitSeconds` | destructive, dedupeKey: 'rate-limit' | Да (с fallback) |
| Rate limit (без waitTime) | `common.rateLimitExceeded` | `common.waitAMoment` | destructive, dedupeKey: 'rate-limit' | Да (с fallback) |

---

### 2.9. `src/hooks/useSessionGuard.ts`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Сессия истекла | `settings.sessions.sessionExpired` | — | destructive, duration: 5000 | Да |

---

### 2.10. `src/hooks/useHubSubscription.ts`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Подписка на хаб | `feedSettings.subscribedSuccess` (name: hub.name) | — | default | Да |

---

### 2.11. `src/hooks/useDraftSync.ts`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Не удалось загрузить черновик | `createArticle.unableToLoadDraft` | `createArticle.unableToLoadDraftDescription` | destructive | Да |
| Требуется авторизация для сохранения | `createArticle.authRequired` | `createArticle.authRequiredToSave` | destructive | Да |
| Кулдаун сохранения | `createArticle.saveCooldown` | `createArticle.saveCooldownDescription` (seconds) | destructive | Да (с fallback) |
| Черновик сохранён | `draftRecovery.saved` | `draftRecovery.savedDescription` | default | Да |
| Ошибка сохранения | `draftRecovery.saveError` | error?.message \|\| description | destructive | Да |

---

### 2.12. `src/pages/AuthPage.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| OAuth открыт во внешнем браузере (Tauri) | `auth.oauthOpenedExternally` | `auth.completeAuthInBrowser` | default | Да |

### 2.12.1. `src/pages/AuthCallbackPage.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Успешный вход (после OAuth callback) | `auth.signedInSuccess` | `auth.signedInSuccessDescription` | default | Да |

---

### 2.13. `src/pages/OnboardingPage.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Неверный URL аватара | `onboarding.invalidAvatarUrl` | `onboarding.invalidAvatarUrlDescription` | destructive | Да |
| Неверный URL обложки | `onboarding.invalidCoverUrl` | `onboarding.invalidCoverUrlDescription` | destructive | Да |
| Не заполнены обязательные поля | `onboarding.fillRequiredFields` | `onboarding.fillRequiredFieldsDescription` | destructive | Да |
| Профиль сохранён | `onboarding.profileSaved` | `onboarding.profileSavedDescription` | default | Да |
| Ошибка сохранения профиля | `onboarding.failedToSaveProfile` | error?.message \|\| `onboarding.pleaseTryAgain` | destructive | Да |
| Подписки сохранены | `onboarding.subscriptionsSaved` | — | default | Да |
| Ошибка сохранения подписок | `onboarding.failedToSaveSubscriptions` | err?.message \|\| `onboarding.pleaseTryAgain` | destructive | Да |

---

### 2.14. `src/pages/ArticlePage.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Ошибка реакции | `article.reactionError` | getErrorMessage(error, t) | default | Да (с fallback) |
| Подождите (rate limit и т.п.) | `article.wait` | `article.waitDescription` | default | Да |
| Добавлено в коллекцию | `collections.addedToCollection` | — | default | Да |
| Ошибка добавления в коллекцию | `common.error` | getErrorMessage | default | Да |
| Ошибка закладки | `common.error` | getErrorMessage | default | Да |
| Требуется авторизация для закладки | `article.authRequired` | `article.authRequiredToBookmark` | default | Да |
| Удалено из списка чтения / Сохранено на потом | `article.removedFromReadingList` / `article.savedForLater` | wasSaved ? … : … | default | Да |
| Ошибка закладки | `common.error` | `article.bookmarkError` | default | Да |
| Статья удалена | `article.deleted` | `article.deletedDescription` | default | Да (с fallback) |
| Ошибка загрузки/удаления статьи | `article.articleError` | getErrorMessage | default | Да (с fallback) |

---

### 2.15. `src/components/article-page/ArticleSharePanel.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Ссылка скопирована | `article.linkCopied` | `article.linkCopiedDescription` | default | Да |
| Ошибка копирования | `article.copyError` | `article.copyErrorDescription` | default | Да |
| Поделились | `article.shared` | `article.sharedDescription` | default | Да |
| Ошибка шаринга | `article.shareFailed` | `article.shareFailedDescription` | default | Да |

---

### 2.16. `src/components/article-page/ArticleComments.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Комментарий сохранён | `article.commentSaved` | `article.commentSavedDescription` | default | Да |
| Ошибка комментария | `article.commentError` | getErrorMessage | destructive | Да (с fallback) |
| Комментарий обновлён | `article.commentUpdated` | `article.commentUpdatedDescription` | default | Да (с fallback) |
| Комментарий удалён | `article.commentDeleted` | `article.commentDeletedDescription` | default | Да (с fallback) |
| Ошибка реакции на комментарий | `article.reactionError` | getErrorMessage | destructive | Да |
| Пустой комментарий (валидация) | `article.commentError` | `article.commentEmpty` | destructive | Да |
| Комментарий слишком длинный | `article.commentTooLong` | `article.commentTooLongDescription` (maxLength) | destructive | Да (с fallback) |
| Пустой комментарий | `article.emptyComment` | `article.emptyCommentDescription` | destructive | Да |

---

### 2.17. `src/pages/CollectionDetailPage.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Коллекция обновлена | `collections.updated` | — | default | Да |
| Ошибка обновления | `common.error` | getErrorMessage | default | Да |
| Коллекция удалена | `collections.deleted` | — | default | Да | 
| Ошибка удаления | `common.error` | getErrorMessage | default | Да |
| Статья удалена из коллекции | `collections.removedFromCollection` | — | default | Да |
| Ошибка удаления из коллекции | `common.error` | getErrorMessage | default | Да |

---

### 2.18. `src/pages/CollectionsListPage.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Коллекция создана | `collections.created` | — | default | Да |
| Ошибка создания | `common.error` | getErrorMessage | destructive | Да |
| Коллекция обновлена | `collections.updated` | — | default | Да |
| Ошибка обновления | `common.error` | getErrorMessage | destructive | Да |
| Коллекция удалена | `collections.deleted` | — | default | Да |
| Ошибка удаления | `common.error` | getErrorMessage | destructive | Да |

---

### 2.19. `src/pages/ReadingListPage.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Удалено из избранного | `readingList.remove` | `readingList.removedFromFavorites` | default | Да |
| Ошибка удаления | `common.error` | `readingList.removeError` | default | Да |
| Список очищен | `readingList.clearAll` | `readingList.allRemoved` | default | Да |
| Ошибка очистки | `common.error` | `readingList.clearError` | default | Да |

---

### 2.20. `src/pages/DraftsPage.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Черновик удалён | `drafts.deleted` | `drafts.deletedDescription` | default | Да |
| Ошибка удаления | `drafts.deleteError` | description | default | Да |
| Черновик не найден | `drafts.draftNotFound` | `drafts.draftNotFoundDescription` (или error.message) | default | Да |

---

### 2.21. `src/pages/ProfilePage.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Подписались | `profile.followed` | `profile.followedDescription` | default | Да |
| Ошибка подписки | `common.error` | response?.data?.error?.message \|\| `profile.followError` | default | Да |
| Отписались | `profile.unfollowed` | `profile.unfollowedDescription` | default | Да |
| Ошибка отписки | `common.error` | … \|\| `profile.unfollowError` | default | Да |
| Ссылка скопирована | `profile.linkCopied` | `profile.linkCopiedDescription` | default | Да |
| Ошибка копирования | `common.error` | `profile.copyError` | destructive | Да |

---

### 2.22. `src/pages/NotificationsPage.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Ошибка (например загрузки) | `common.error` \|\| 'Error' | err.message | destructive | Да (с fallback) |

---

### 2.23. `src/pages/PricingPage.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Успешная оплата | `pricing.paymentSuccess` | `pricing.subscriptionActivated` | default | Да |
| Ошибка оплаты | `pricing.paymentError` | message | destructive | Да |

---

### 2.24. `src/pages/CreateArticlePage.tsx` и `src/pages/EditArticlePage.tsx`
Общие ключи для создания/редактирования статей (в обоих файлах много одинаковых тостов):

| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Ошибка сохранения черновика (recovery) | `draftRecovery.saveError` | error \|\| description | destructive | Да |
| Неверный URL изображения | `common.error` / `createArticle.invalidImageUrl` | createArticle.invalidImageUrl | destructive | Да (с fallback) |
| Достигнут лимит тегов | `createArticle.maxTagsReached` | maxTagsReachedDescription (max) | destructive | Да (с fallback) |
| Тег слишком длинный | `createArticle.tagTooLong` | tagTooLongDescription (max) | destructive | Да (с fallback) |
| Нет прав на редактирование | `createArticle.editNotAuthorized` | editNotAuthorizedDescription | destructive | Да (с fallback) |
| Статья не найдена | `createArticle.articleNotFound` | articleNotFoundDescription | destructive | Да (с fallback) |
| Ошибка загрузки статьи | `createArticle.loadError` | loadErrorDescription | destructive | Да (с fallback) |
| Требуется авторизация для сохранения | `createArticle.authRequired` | authRequiredToSave | destructive | Да |
| Кулдаун сохранения | `createArticle.saveCooldown` | saveCooldownDescription (seconds) | destructive | Да (с fallback) |
| Добавьте контент | `createArticle.addContentFirst` | addContentFirstDescription | destructive | Да |
| Требуется описание (excerpt) | `createArticle.excerptRequired` | excerptRequiredDescription | destructive | Да (с fallback) |
| Ошибка загрузки изображения | `createArticle.imageUploadFailed` | imageUploadFailedDescription | destructive | Да |
| Неподдерживаемый файл | `createArticle.unsupportedFile` | unsupportedFileDescription | destructive | Да |
| Файл слишком большой | `createArticle.fileTooLarge` | fileTooLargeDescription (или строка с размером) | destructive | Да (с fallback) |
| Ошибка обработки изображения | `createArticle.imageProcessingFailed` | imageProcessingFailedDescription | destructive | Да |
| Прочитайте правила перед публикацией | `createArticle.guidelinesTitle` | readRulesBeforePublish | destructive | Да |
| Требуется авторизация для публикации | `createArticle.authRequired` | authRequiredToPublish | destructive | Да |
| Требуется заголовок | `createArticle.titleRequired` | titleRequiredDescription | destructive | Да (с fallback) |
| Требуется контент | `createArticle.contentRequired` | contentRequiredDescription | destructive | Да (с fallback) |
| Контент слишком длинный | `createArticle.contentTooLong` | contentTooLongDescription (max) | destructive | Да (с fallback) |
| Успешная публикация | `createArticle.publicationSuccess` | publicationSuccessDescription | default | Да |
| Ошибка публикации | `createArticle.publicationFailed` | error.message \|\| description | destructive | Да |
| Черновик сохранён (только Edit) | `createArticle.draftSaved` | draftSavedDescription | default | Да |
| Не удалось сохранить черновик (Edit) | `createArticle.unableToSaveDraft` | message \|\| unableToSaveDraftDescription | destructive | Да |
| Неподдерживаемый файл (Edit, загрузка) | `createArticle.unsupportedFile` | unsupportedFileDescription | destructive | Да |
| Файл слишком большой (Edit) | `createArticle.fileTooLarge` | fileTooLargeDescription | destructive | Да (с fallback) |
| Ошибка обработки изображения (Edit) | `createArticle.imageProcessingFailed` | imageProcessingFailedDescription | destructive | Да |
| Не удалось загрузить черновик (Edit) | `createArticle.unableToLoadDraft` | unableToLoadDraftDescription | destructive | Да |
| Ошибка загрузки при публикации (Edit) | `createArticle.imageUploadFailed` | imageUploadFailedPublishDescription | destructive | Да |
| Редактор не готов | `createArticle.editorNotReady` | createArticle.contentRequired | destructive | Да |
| Успех обновления статьи (Edit) | `createArticle.success.updated` / `createArticle.articlePublished` | success.updatedDescription | default | Да (с fallback) |

---

### 2.25. Настройки (Settings)

#### `src/pages/settings/ProfileSettings.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Никнейм слишком короткий | `settings.profile.nicknameTooShort` | nicknameTooShortDescription | default | Да |
| Тег невалиден | `settings.profile.tagInvalid` | tagInvalidDescription | default | Да |
| Био слишком длинное | `settings.profile.bioTooLong` | bioTooLongDescription (limit) | default | Да |
| Профиль обновлён | `settings.profile.profileUpdated` | settings.profile.description | default | Да |
| Ошибка обновления профиля | `settings.profile.profileUpdateFailed` | profileUpdateFailed | default | Да |
| Контакты сохранены | `settings.profile.contactDetailsSaved` | description | default | Да |
| Проф. профиль сохранён | `settings.profile.professionalProfileSaved` | description | default | Да |

#### `src/pages/settings/PrivacySettings.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Настройки сохранены | `settings.privacy.preferencesSaved` | preferencesSavedDescription | default | Да |

#### `src/pages/settings/NotificationsSettings.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Настройки уведомлений сохранены | `settings.notifications.preferencesSaved` | preferencesSavedDescription | default | Да |

#### `src/pages/settings/LanguageSettings.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Язык сохранён | `settings.language.languageSaved` | languageDescription | default | Да |

#### `src/pages/settings/HotkeysSettings.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Клавиша переназначена | `settings.hotkeys.reassigned` | reassignedDescription (other) | default | Да |
| Горячие клавиши сброшены | `settings.hotkeys.resetDone` | resetDoneDescription | default | Да |

#### `src/pages/settings/BillingSettings.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Подписка отменена | `settings.billing.cancelSuccess` | cancelSuccessDescription | default | Да |
| Ошибка | `settings.billing.error` | err.message \|\| errorGeneric | default | Да |
| Подписка реактивирована | `settings.billing.reactivateSuccess` | reactivateSuccessDescription | default | Да |
| Ошибка реактивации | `settings.billing.error` | error.message \|\| errorGeneric | default | Да |

#### `src/pages/settings/SessionsSettings.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Сессия отозвана | `settings.sessions.sessionRevoked` | sessionRevokedDescription | default | Да |
| Ошибка отзыва | `settings.sessions.revokeError` | — | destructive | Да |
| Остальные сессии вышли | `settings.sessions.otherSessionsSignedOut` | otherSessionsSignedOutDescription | default | Да |
| Ошибка отзыва (все остальные) | `settings.sessions.revokeError` | — | destructive | Да |

#### `src/pages/settings/AppearanceSettings.tsx` и `src/components/settings/ThemeBuilderModal.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Тема удалена из избранного | `settings.appearance.themeRemovedFromFavorites` | themeRemovedFromFavoritesDescription | default | Да |
| Тема добавлена в избранное | `settings.appearance.themeAddedToFavorites` | themeAddedToFavoritesDescription | default | Да |
| Введите название темы | `settings.appearance.themeNameRequired` | themeNameRequiredDescription | destructive | Да |
| Тема создана | `settings.appearance.themeCreated` | themeCreatedDescription (name) | default | Да |
| Тема удалена | `settings.appearance.themeDeleted` | themeDeletedDescription | default | Да |
| Тема импортирована | `settings.appearance.themeImported` | themeImportedDescription | default | Да |
| Ошибка импорта | `settings.appearance.importFailed` | importFailedDescription | destructive | Да |
| Тема сброшена | `settings.appearance.themeReset` | themeResetDescription | default | Да |
| Введите название (ThemeBuilderModal) | `settings.appearance.enterThemeName` \|\| 'Enter a theme name' | — | destructive | Да (fallback EN) |
| Тема создана (ThemeBuilderModal) | `settings.appearance.themeCreated` \|\| 'Theme created' | newTheme.name | default | Да (fallback EN) |
| Тема удалена (ThemeBuilderModal) | `settings.appearance.themeDeleted` \|\| 'Theme deleted' | — | default | Да (fallback EN) |
| Тема применена | `settings.appearance.themeApplied` \|\| 'Theme applied' | theme.name | default | Да (fallback EN) |
| Тема импортирована (ThemeBuilderModal) | `settings.appearance.themeImported` \|\| 'Theme imported' | — | default | Да (fallback EN) |
| Невалидный JSON | `settings.appearance.invalidJson` \|\| 'Invalid JSON' | — | destructive | Да (fallback EN) |
| Экспортировано | `settings.appearance.themeExported` \|\| 'Exported' | — | default | Да (fallback EN) |

---

### 2.26. Админ-панель

#### `src/pages/admin/AdminModerationQueuePage.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Одобрено | `admin.moderation.approved` | — | default | Да |
| Ошибка | `common.error` | e.message | destructive | Да |
| Отклонено | `admin.moderation.rejected` | — | default | Да |

#### `src/pages/admin/AdminContentPage.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Удалено | `admin.content.deleted` | — | default | Да |
| Ошибка | `common.error` | e.message | destructive | Да |
| Не реализовано (approve/reject/delete selected) | `common.notImplemented` | — | default | Да |

#### `src/pages/admin/AdminSettingsPage.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Настройки сохранены | `admin.settings.saved` | — | default | Да |
| Ошибка | `common.error` | e.message | destructive | Да |

#### `src/pages/admin/AdminFeedbackPage.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Фидбек обновлён | `admin.feedback.updated` | — | default | Да |
| Ошибка | `common.error` | e.message | destructive | Да |

#### `src/pages/admin/AdminReportsPage.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Жалоба решена/отклонена | `admin.reports.resolved` / `admin.reports.dismissed` | — | default | Да |
| Ошибка | `common.error` | e.message | destructive | Да |
| Не реализовано (dismiss/resolve selected) | `common.notImplemented` | — | default | Да |

#### `src/pages/admin/AdminNotificationsPage.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Уведомления отправлены | `admin.notifications.sent` | `${admin.notifications.sentTo} ${result.sent} ${admin.notifications.users}` | default | Да |
| Ошибка | `common.error` | message | destructive | Да |

#### `src/pages/admin/AdminSubscriptionsPage.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Ошибка загрузки | `admin.subscriptions.error` | error.message \|\| common.unknownError | destructive | Да |
| Невалидное кол-во дней | `admin.subscriptions.invalidDays` | — | destructive | Да |
| Подписка продлена | `admin.subscriptions.extendSuccess` (days) | — | default | Да |
| Подписка отменена | `admin.subscriptions.cancelSuccess` | — | default | Да |
| Подписка истекла | `admin.subscriptions.expireSuccess` | — | default | Да |
| Ошибка действия | `admin.subscriptions.actionError` | message \|\| common.unknownError | destructive | Да |
| Дубликат подписки | `admin.subscriptions.duplicateSubscription` | — | destructive | Да |
| Подписка создана | `admin.subscriptions.createSuccess` | — | default | Да |
| Ошибка создания / дубликат | duplicateSubscription \|\| common.error | message | default/destructive | Да |
| Не реализовано (cancel/expire selected) | `common.notImplemented` | — | default | Да |

#### `src/pages/admin/AdminTasksPage.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Задача создана | `admin.tasks.created` | — | default | Да |
| Ошибка создания | `common.error` | e.message | destructive | Да |
| Ошибка смены статуса | `common.error` | e.message | destructive | Да |
| Задача удалена | `admin.tasks.deleted` | — | default | Да |
| Ошибка удаления | `common.error` | e.message | destructive | Да |

#### `src/pages/admin/AdminUsersPage.tsx`
| Событие | Title | Description | Вариант | Локализовано |
|---------|--------|-------------|---------|--------------|
| Пользователь забанен | `admin.users.banSuccess` | — | default | Да |
| Ошибка бана | `common.error` | e.message | destructive | Да |
| Пользователь разбанен | `admin.users.unbanSuccess` | — | default | Да |
| Ошибка разбана | `common.error` | e.message | destructive | Да |
| Не реализовано (ban/unban selected) | `common.notImplemented` | — | default | Да |

---

## 3. Сводка по локализации

- **Локализованы полностью (через `t('key')` в ru/en):** все тосты, включая OnboardingPage, AuthCallbackPage (тост после входа), AccountSheet, FriendsSheet, SiteHeader, ReloadPrompt, DraftRecoveryDialog, ReportDialog, RichTextEditor, useRateLimitHandler, useSessionGuard, useHubSubscription, useDraftSync, AuthPage, ArticlePage, ArticleSharePanel, ArticleComments, CollectionDetailPage, CollectionsListPage, ReadingListPage, DraftsPage, ProfilePage, NotificationsPage, PricingPage, CreateArticlePage, EditArticlePage, все настройки, вся админка.
- **С fallback на EN в коде:** часть тостов в CreateArticlePage/EditArticlePage и useRateLimitHandler используют `t('key') || 'English fallback'` — при наличии ключей в ru/en они локализованы; fallback срабатывает только если ключа нет.
- **Проверка «ключ вместо перевода»:** в коде нигде не передаётся строка-ключ (например `'common.error'`) в `title`/`description` вместо `t('key')`; везде используется вызов `t()`.

---

## 4. Технические детали

- **Компонент:** `Toast` / `ToastProvider` из `@/components/ui/toast.tsx` (Radix UI), состояние и API — `@/components/ui/use-toast.ts`. Лимит: 5 тостов, remove delay 5000 ms, поддержка `dedupeKey` и `count`.
- **Рендер:** один глобальный `<Toaster />` в `app/root.tsx`.
- **Варианты:** `default`, `destructive` (передаётся в toast как `variant`).
- Других систем тостов/снэкбаров (например Sonner) в проекте не используется (в todo.md есть пункт «Заменить toast на sonner»).

Если нужно, могу предложить ключи для онбординга (ru/en) и правки в OnboardingPage для полной локализации.
