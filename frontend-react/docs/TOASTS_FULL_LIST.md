# Полный список тостов и уведомлений на сайте Aetheris

**Источник:** Sonner — `import { toast } from 'sonner'`. Рендер: `<Toaster />` из `@/components/ui/sonner` в `app/root.tsx`. Типы: `toast()`, `toast.success()`, `toast.error()`, `toast.warning()`, `toast.info()`, `toast.promise()`. Description передаётся только где уже был или нужен (например текст ошибки).

**Локализация:** ключи через `useTranslation()` → `t('key')` из `src/locales/ru.json` / `en.json`. Если в таблице указано «Локализовано: да» — используется только `t(...)` (или `t(...)` с fallback на EN строку в коде). «Нет» — строка захардкожена на английском.

---

## 0. Полный перечень всех тостов Sonner (сводная таблица)

| № | Файл | Тип | Название (title) | Описание (description) | Опции | Локализовано |
|---|------|-----|------------------|-------------------------|-------|--------------|
| 1 | AccountSheet.tsx | success | accountSheet.signedOut | — | — | Да |
| 2 | FriendsSheet.tsx | info | common.inDevelopment | — | — | Да |
| 3 | SiteHeader.tsx | info | common.inDevelopment | — | — | Да |
| 4 | ReloadPrompt.tsx | info | pwa.updateAvailable | pwa.updateDescription | duration: Infinity, action: Reload | Да |
| 5 | DraftRecoveryDialog.tsx | success | draftRecovery.deleted | draftRecovery.deletedDescription | — | Да |
| 6 | DraftRecoveryDialog.tsx | error | draftRecovery.deleteError | draftRecovery.deleteErrorDescription | — | Да |
| 7 | DraftRecoveryDialog.tsx | success | draftRecovery.saved | draftRecovery.savedDescription | — | Да |
| 8 | DraftRecoveryDialog.tsx | error | draftRecovery.saveError | error?.message \|\| draftRecovery.saveErrorDescription | — | Да |
| 9 | ReportDialog.tsx | error | common.error | report.loginRequired | — | Да |
| 10 | ReportDialog.tsx | success | report.submitted | report.submittedDescription | — | Да |
| 11 | ReportDialog.tsx | error | common.error | e.message | — | Да |
| 12 | RichTextEditor.tsx | default | settings.hotkeys.reassigned | settings.hotkeys.reassignedDescription (other: editor.hotkey*) | — | Да |
| 13 | useRateLimitHandler.ts | warning | common.rateLimitExceeded | common.waitOneSecond / common.waitSeconds | id: 'rate-limit' | Да (fallback) |
| 14 | useRateLimitHandler.ts | warning | common.rateLimitExceeded | common.waitAMoment | id: 'rate-limit' | Да (fallback) |
| 15 | useSessionGuard.ts | error | settings.sessions.sessionExpired | — | duration: 5000 | Да |
| 16 | useHubSubscription.ts | success | feedSettings.subscribedSuccess (name: hub.name) | — | — | Да |
| 17 | useDraftSync.ts | error | createArticle.unableToLoadDraft | createArticle.unableToLoadDraftDescription | — | Да |
| 18 | useDraftSync.ts | error | createArticle.authRequired | createArticle.authRequiredToSave | — | Да |
| 19 | useDraftSync.ts | warning | createArticle.saveCooldown | createArticle.saveCooldownDescription (seconds) | — | Да (fallback) |
| 20 | useDraftSync.ts | success | draftRecovery.saved | draftRecovery.savedDescription | — | Да |
| 21 | useDraftSync.ts | error | draftRecovery.saveError | error?.message \|\| description | — | Да |
| 22 | AuthPage.tsx | info | auth.oauthOpenedExternally | auth.completeAuthInBrowser | — | Да |
| 23 | AuthCallbackPage.tsx | success | auth.signedInSuccess | auth.signedInSuccessDescription | — | Да |
| 24 | OnboardingPage.tsx | error | onboarding.invalidAvatarUrl | onboarding.invalidAvatarUrlDescription | — | Да |
| 25 | OnboardingPage.tsx | error | onboarding.invalidCoverUrl | onboarding.invalidCoverUrlDescription | — | Да |
| 26 | OnboardingPage.tsx | error | onboarding.fillRequiredFields | onboarding.fillRequiredFieldsDescription | — | Да |
| 27 | OnboardingPage.tsx | success | onboarding.profileSaved | onboarding.profileSavedDescription | — | Да |
| 28 | OnboardingPage.tsx | error | onboarding.failedToSaveProfile | error?.message \|\| onboarding.pleaseTryAgain | — | Да |
| 29 | OnboardingPage.tsx | success | onboarding.subscriptionsSaved | — | — | Да |
| 30 | OnboardingPage.tsx | error | onboarding.failedToSaveSubscriptions | err?.message \|\| onboarding.pleaseTryAgain | — | Да |
| 31 | ArticlePage.tsx | error | article.reactionError | getErrorMessage(error, t) | — | Да (fallback) |
| 32 | ArticlePage.tsx | warning | article.wait | article.waitDescription | — | Да |
| 33 | ArticlePage.tsx | success | collections.addedToCollection | — | — | Да |
| 34 | ArticlePage.tsx | error | common.error | getErrorMessage | — | Да |
| 35 | ArticlePage.tsx | warning | article.authRequired | article.authRequiredToBookmark | — | Да |
| 36 | ArticlePage.tsx | success | article.removedFromReadingList / article.savedForLater | wasSaved ? … : … | — | Да |
| 37 | ArticlePage.tsx | error | common.error | article.bookmarkError | — | Да |
| 38 | ArticlePage.tsx | success | article.deleted | article.deletedDescription | — | Да (fallback) |
| 39 | ArticlePage.tsx | error | article.articleError | getErrorMessage | — | Да (fallback) |
| 40 | ArticleSharePanel.tsx | success | article.linkCopied | article.linkCopiedDescription | — | Да |
| 41 | ArticleSharePanel.tsx | error | article.copyError | article.copyErrorDescription | — | Да |
| 42 | ArticleSharePanel.tsx | success | article.shared | article.sharedDescription | — | Да |
| 43 | ArticleSharePanel.tsx | error | article.shareFailed | article.shareFailedDescription | — | Да |
| 44 | ArticleComments.tsx | success | article.commentSaved | article.commentSavedDescription | — | Да |
| 45 | ArticleComments.tsx | error | article.commentError | getErrorMessage | — | Да (fallback) |
| 46 | ArticleComments.tsx | success | article.commentUpdated | article.commentUpdatedDescription | — | Да (fallback) |
| 47 | ArticleComments.tsx | error | article.commentError | getErrorMessage | — | Да (fallback) |
| 48 | ArticleComments.tsx | success | article.commentDeleted | article.commentDeletedDescription | — | Да (fallback) |
| 49 | ArticleComments.tsx | error | article.reactionError | getErrorMessage | — | Да |
| 50 | ArticleComments.tsx | error | article.commentError | article.commentEmpty | — | Да |
| 51 | ArticleComments.tsx | error | article.commentTooLong | article.commentTooLongDescription (maxLength) | — | Да (fallback) |
| 52 | ArticleComments.tsx | error | article.emptyComment | article.emptyCommentDescription | — | Да |
| 53 | CollectionDetailPage.tsx | success | collections.updated | — | — | Да |
| 54 | CollectionDetailPage.tsx | error | common.error | getErrorMessage | — | Да |
| 55 | CollectionDetailPage.tsx | success | collections.deleted | — | — | Да |
| 56 | CollectionDetailPage.tsx | success | collections.removedFromCollection | — | — | Да |
| 57 | CollectionsListPage.tsx | success | collections.created | — | — | Да |
| 58 | CollectionsListPage.tsx | error | common.error | getErrorMessage | — | Да |
| 59 | CollectionsListPage.tsx | success | collections.updated | — | — | Да |
| 60 | CollectionsListPage.tsx | success | collections.deleted | — | — | Да |
| 61 | ReadingListPage.tsx | success | readingList.remove | readingList.removedFromFavorites | — | Да |
| 62 | ReadingListPage.tsx | error | common.error | readingList.removeError | — | Да |
| 63 | ReadingListPage.tsx | success | readingList.clearAll | readingList.allRemoved | — | Да |
| 64 | ReadingListPage.tsx | error | common.error | readingList.clearError | — | Да |
| 65 | DraftsPage.tsx | success | drafts.deleted | drafts.deletedDescription | — | Да |
| 66 | DraftsPage.tsx | error | drafts.deleteError | description (или error) | — | Да |
| 67 | DraftsPage.tsx | error | drafts.draftNotFound | drafts.draftNotFoundDescription (или error.message) | — | Да |
| 68 | ProfilePage.tsx | success | profile.followed | profile.followedDescription | — | Да |
| 69 | ProfilePage.tsx | error | common.error | … \|\| profile.followError | — | Да |
| 70 | ProfilePage.tsx | success | profile.unfollowed | profile.unfollowedDescription | — | Да |
| 71 | ProfilePage.tsx | error | common.error | … \|\| profile.unfollowError | — | Да |
| 72 | ProfilePage.tsx | success | profile.linkCopied | profile.linkCopiedDescription | — | Да |
| 73 | ProfilePage.tsx | error | common.error | profile.copyError | — | Да |
| 74 | NotificationsPage.tsx | error | common.error \|\| 'Error' | err.message | — | Да (fallback) |
| 75 | PricingPage.tsx | success | pricing.paymentSuccess | pricing.subscriptionActivated | — | Да |
| 76 | PricingPage.tsx | error | pricing.paymentError | message | — | Да |
| 77 | CreateArticlePage.tsx / EditArticlePage.tsx | error | draftRecovery.saveError | error \|\| description | — | Да |
| 78 | CreateArticlePage.tsx / EditArticlePage.tsx | error | common.error / createArticle.invalidImageUrl | createArticle.invalidImageUrl | — | Да (fallback) |
| 79 | CreateArticlePage.tsx / EditArticlePage.tsx | error | createArticle.maxTagsReached | maxTagsReachedDescription (max) | — | Да (fallback) |
| 80 | CreateArticlePage.tsx / EditArticlePage.tsx | error | createArticle.tagTooLong | tagTooLongDescription (max) | — | Да (fallback) |
| 81 | CreateArticlePage.tsx / EditArticlePage.tsx | error | createArticle.editNotAuthorized | editNotAuthorizedDescription | — | Да (fallback) |
| 82 | CreateArticlePage.tsx / EditArticlePage.tsx | error | createArticle.articleNotFound | articleNotFoundDescription | — | Да (fallback) |
| 83 | CreateArticlePage.tsx / EditArticlePage.tsx | error | createArticle.loadError | loadErrorDescription | — | Да (fallback) |
| 84 | CreateArticlePage.tsx / EditArticlePage.tsx | error | createArticle.authRequired | authRequiredToSave | — | Да |
| 85 | CreateArticlePage.tsx / EditArticlePage.tsx | warning | createArticle.saveCooldown | saveCooldownDescription (seconds) | — | Да (fallback) |
| 86 | CreateArticlePage.tsx / EditArticlePage.tsx | error | createArticle.addContentFirst | addContentFirstDescription | — | Да |
| 87 | CreateArticlePage.tsx / EditArticlePage.tsx | error | createArticle.excerptRequired | excerptRequiredDescription | — | Да (fallback) |
| 88 | CreateArticlePage.tsx / EditArticlePage.tsx | error | createArticle.imageUploadFailed | imageUploadFailedDescription | — | Да |
| 89 | CreateArticlePage.tsx / EditArticlePage.tsx | error | createArticle.unsupportedFile | unsupportedFileDescription | — | Да |
| 90 | CreateArticlePage.tsx / EditArticlePage.tsx | error | createArticle.fileTooLarge | fileTooLargeDescription | — | Да (fallback) |
| 91 | CreateArticlePage.tsx / EditArticlePage.tsx | error | createArticle.imageProcessingFailed | imageProcessingFailedDescription | — | Да |
| 92 | CreateArticlePage.tsx / EditArticlePage.tsx | warning | createArticle.guidelinesTitle | readRulesBeforePublish | — | Да |
| 93 | CreateArticlePage.tsx / EditArticlePage.tsx | error | createArticle.authRequired | authRequiredToPublish | — | Да |
| 94 | CreateArticlePage.tsx / EditArticlePage.tsx | error | createArticle.titleRequired | titleRequiredDescription | — | Да (fallback) |
| 95 | CreateArticlePage.tsx / EditArticlePage.tsx | error | createArticle.contentRequired | contentRequiredDescription | — | Да (fallback) |
| 96 | CreateArticlePage.tsx / EditArticlePage.tsx | error | createArticle.contentTooLong | contentTooLongDescription (max) | — | Да (fallback) |
| 97 | CreateArticlePage.tsx / EditArticlePage.tsx | success | createArticle.publicationSuccess | publicationSuccessDescription | — | Да |
| 98 | CreateArticlePage.tsx / EditArticlePage.tsx | error | createArticle.publicationFailed | error.message \|\| description | — | Да |
| 99 | EditArticlePage.tsx | success | createArticle.draftSaved | draftSavedDescription | — | Да |
| 100 | EditArticlePage.tsx | error | createArticle.unableToSaveDraft | message \|\| description | — | Да |
| 101 | EditArticlePage.tsx | error | createArticle.imageUploadFailed | imageUploadFailedPublishDescription | — | Да |
| 102 | EditArticlePage.tsx | error | createArticle.editorNotReady | contentRequired | — | Да |
| 103 | EditArticlePage.tsx | success | createArticle.success.updated / articlePublished | success.updatedDescription / articlePublishedDescription | — | Да (fallback) |
| 104 | ProfileSettings.tsx | error | settings.profile.nicknameTooShort | nicknameTooShortDescription | — | Да |
| 105 | ProfileSettings.tsx | error | settings.profile.tagInvalid | tagInvalidDescription | — | Да |
| 106 | ProfileSettings.tsx | error | settings.profile.bioTooLong | bioTooLongDescription (limit) | — | Да |
| 107 | ProfileSettings.tsx | success | settings.profile.profileUpdated | settings.profile.description | — | Да |
| 108 | ProfileSettings.tsx | error | settings.profile.profileUpdateFailed | profileUpdateFailed | — | Да |
| 109 | ProfileSettings.tsx | success | settings.profile.contactDetailsSaved | description | — | Да |
| 110 | ProfileSettings.tsx | success | settings.profile.professionalProfileSaved | description | — | Да |
| 111 | PrivacySettings.tsx | success | settings.privacy.preferencesSaved | preferencesSavedDescription | — | Да |
| 112 | NotificationsSettings.tsx | success | settings.notifications.preferencesSaved | preferencesSavedDescription | — | Да |
| 113 | LanguageSettings.tsx | success | settings.language.languageSaved | languageDescription | — | Да |
| 114 | HotkeysSettings.tsx | default | settings.hotkeys.reassigned | reassignedDescription (other) | — | Да |
| 115 | HotkeysSettings.tsx | success | settings.hotkeys.resetDone | resetDoneDescription | — | Да |
| 116 | BillingSettings.tsx | success | settings.billing.cancelSuccess | cancelSuccessDescription | — | Да |
| 117 | BillingSettings.tsx | error | settings.billing.error | err.message \|\| errorGeneric | — | Да |
| 118 | BillingSettings.tsx | success | settings.billing.reactivateSuccess | reactivateSuccessDescription | — | Да |
| 119 | SessionsSettings.tsx | success | settings.sessions.sessionRevoked | sessionRevokedDescription | — | Да |
| 120 | SessionsSettings.tsx | error | settings.sessions.revokeError | — | — | Да |
| 121 | SessionsSettings.tsx | success | settings.sessions.otherSessionsSignedOut | otherSessionsSignedOutDescription | — | Да |
| 122 | AppearanceSettings.tsx / ThemeBuilderModal.tsx | success | settings.appearance.themeRemovedFromFavorites | themeRemovedFromFavoritesDescription | — | Да |
| 123 | AppearanceSettings.tsx / ThemeBuilderModal.tsx | success | settings.appearance.themeAddedToFavorites | themeAddedToFavoritesDescription | — | Да |
| 124 | AppearanceSettings.tsx / ThemeBuilderModal.tsx | error | settings.appearance.themeNameRequired | themeNameRequiredDescription | — | Да |
| 125 | AppearanceSettings.tsx / ThemeBuilderModal.tsx | success | settings.appearance.themeCreated | themeCreatedDescription (name) | — | Да |
| 126 | AppearanceSettings.tsx / ThemeBuilderModal.tsx | success | settings.appearance.themeDeleted | themeDeletedDescription | — | Да |
| 127 | AppearanceSettings.tsx / ThemeBuilderModal.tsx | success | settings.appearance.themeImported | themeImportedDescription | — | Да |
| 128 | AppearanceSettings.tsx / ThemeBuilderModal.tsx | error | settings.appearance.importFailed | importFailedDescription | — | Да |
| 129 | AppearanceSettings.tsx / ThemeBuilderModal.tsx | success | settings.appearance.themeReset | themeResetDescription | — | Да |
| 130 | ThemeBuilderModal.tsx | error | settings.appearance.enterThemeName \|\| 'Enter a theme name' | — | — | Да (fallback EN) |
| 131 | ThemeBuilderModal.tsx | success | settings.appearance.themeApplied \|\| 'Theme applied' | theme.name | — | Да (fallback EN) |
| 132 | ThemeBuilderModal.tsx | error | settings.appearance.invalidJson \|\| 'Invalid JSON' | — | — | Да (fallback EN) |
| 133 | ThemeBuilderModal.tsx | success | settings.appearance.themeExported \|\| 'Exported' | — | — | Да (fallback EN) |
| 134 | AdminModerationQueuePage.tsx | success | admin.moderation.approved | — | — | Да |
| 135 | AdminModerationQueuePage.tsx | error | common.error | e.message | — | Да |
| 136 | AdminModerationQueuePage.tsx | success | admin.moderation.rejected | — | — | Да |
| 137 | AdminContentPage.tsx | success | admin.content.deleted | — | — | Да |
| 138 | AdminContentPage.tsx | error | common.error | e.message | — | Да |
| 139 | AdminContentPage.tsx | info | common.notImplemented | — | — | Да |
| 140 | AdminSettingsPage.tsx | success | admin.settings.saved | — | — | Да |
| 141 | AdminSettingsPage.tsx | error | common.error | e.message | — | Да |
| 142 | AdminFeedbackPage.tsx | success | admin.feedback.updated | — | — | Да |
| 143 | AdminFeedbackPage.tsx | error | common.error | e.message | — | Да |
| 144 | AdminReportsPage.tsx | success | admin.reports.resolved / admin.reports.dismissed | — | — | Да |
| 145 | AdminReportsPage.tsx | error | common.error | e.message | — | Да |
| 146 | AdminReportsPage.tsx | info | common.notImplemented | — | — | Да |
| 147 | AdminNotificationsPage.tsx | success | admin.notifications.sent | sentTo + result.sent + users | — | Да |
| 148 | AdminNotificationsPage.tsx | error | common.error | message | — | Да |
| 149 | AdminSubscriptionsPage.tsx | error | admin.subscriptions.error | error.message \|\| common.unknownError | — | Да |
| 150 | AdminSubscriptionsPage.tsx | error | admin.subscriptions.invalidDays | — | — | Да |
| 151 | AdminSubscriptionsPage.tsx | success | admin.subscriptions.extendSuccess (days) | — | — | Да |
| 152 | AdminSubscriptionsPage.tsx | success | admin.subscriptions.cancelSuccess | — | — | Да |
| 153 | AdminSubscriptionsPage.tsx | success | admin.subscriptions.expireSuccess | — | — | Да |
| 154 | AdminSubscriptionsPage.tsx | error | admin.subscriptions.actionError | message \|\| common.unknownError | — | Да |
| 155 | AdminSubscriptionsPage.tsx | error | admin.subscriptions.duplicateSubscription | — | — | Да |
| 156 | AdminSubscriptionsPage.tsx | success | admin.subscriptions.createSuccess | — | — | Да |
| 157 | AdminSubscriptionsPage.tsx | info | common.notImplemented | — | — | Да |
| 158 | AdminTasksPage.tsx | success | admin.tasks.created | — | — | Да |
| 159 | AdminTasksPage.tsx | error | common.error | e.message | — | Да |
| 160 | AdminTasksPage.tsx | success | admin.tasks.deleted | — | — | Да |
| 161 | AdminUsersPage.tsx | success | admin.users.banSuccess | — | — | Да |
| 162 | AdminUsersPage.tsx | error | common.error | e.message | — | Да |
| 163 | AdminUsersPage.tsx | success | admin.users.unbanSuccess | — | — | Да |
| 164 | AdminUsersPage.tsx | info | common.notImplemented | — | — | Да |

**Итого:** 164+ тоста (часть пунктов объединяет несколько одинаковых по смыслу вызовов в разных файлах). Типы Sonner: `toast.success`, `toast.error`, `toast.warning`, `toast.info`, `toast()` (default). Опции: `description`, `duration`, `action`, `id` — только где используются в коде.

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

- **Компонент:** Sonner. Обёртка: `@/components/ui/sonner.tsx` (theme от themeStore, `richColors={false}`, стили из переменных темы). API: `import { toast } from 'sonner'` — `toast()`, `toast.success()`, `toast.error()`, `toast.warning()`, `toast.info()`, `toast.promise()`.
- **Рендер:** один глобальный `<Toaster />` из `@/components/ui/sonner` в `app/root.tsx` и в `HydrateFallback`.
- **Типы:** default, success, info, warning, error, promise. Цвета только из темы сайта (CSS-переменные), без встроенных цветов Sonner.
- **Опции:** `description`, `duration`, `action`, `id` (например `id: 'rate-limit'` в useRateLimitHandler).
