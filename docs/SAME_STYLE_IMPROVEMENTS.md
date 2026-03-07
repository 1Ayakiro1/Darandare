# Улучшения «в том же стиле»

Идеи, согласованные с уже сделанными изменениями: иконки в селектах, группировка/сворачивание, hide-on-scroll на мобилках, единый стиль кнопок, вынос липких панелей из контейнера.

**Выполнено (сессия):** BlogPage — вынос панели из контейнера + hide-on-scroll на мобилках; ReportDialog — иконки у причин жалобы; единый стиль кнопки «Подписаться» (BlogPage, BlogInfoContent); AdminRealmFilter — иконки реалмов (SquaresFour, Laptop, Flask, Leaf).

---

## 1. Hide-on-scroll для липких панелей (мобилки)

**Уже сделано:** CreateArticlePage — панель «Сохранить / Далее»; **BlogPage** — липкая панель «Подписаться»/«Отписаться» с `useHideBarOnScrollDown({ enabled: isMobile })`, transition, translate-y-full, aria-hidden.

Дальше в том же стиле не планируется: остальные липкие панели — глобальная навигация или редкие сценарии.

---

## 2. Иконки в селектах

**Уже сделано:** SocialLinksModal; **ReportDialog** — иконки причин (EnvelopeSimple, ProhibitInset, Warning, Newspaper, DotsThree); **AdminRealmFilter** — иконки реалмов (SquaresFour для «все», Laptop/Flask/Leaf для IT/Science/Life).

**Опционально:** ProfessionalDetailsModal — иконки в селектах по типам; остальные админские селекты — по желанию.

---

## 3. Группировка / сворачивание длинных списков

**Уже сделано:** ArticleEditorMetaFields — хабы по группам в Collapsible; по умолчанию открыты первая группа и группы с выбранными хабами.

**Уже есть в другом виде:** FeedSettingsPage → HubSubscriptionList с Accordion при большом количестве групп (`HUB_ACCORDION_GROUPS_THRESHOLD`).

**Что можно проверить:**

- Длинные списки тегов/фильтров в других экранах (например обсуждения, посты) — если это «навал» пунктов без группировки, рассмотреть Collapsible/Accordion по категориям или секциям.

---

## 4. Липкая панель без обрезки (полная ширина)

**Уже сделано:** CreateArticlePage; **BlogPage** — контент в контейнере с padding, панель вынесена соседним блоком на всю ширину, без отрицательных отступов.

---

## 5. Единый стиль вторичных CTA-кнопок

**Сделано:** Стиль как в BillingSettings (`variant="ghost"` + `bg-primary/5 text-primary ...`) применён к кнопкам «Подписаться» на **BlogPage** (липкая панель) и в **BlogInfoContent** (карточка канала). Остальные места (HubPage, HubCardPopover) — по желанию.
