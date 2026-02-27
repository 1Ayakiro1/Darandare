# План: правая контекстная панель (в стиле Telegram)

> **Текущее состояние:** CommunityLayout/DiscoverSheet удалены; актуальный UI — App Shell + правая панель.

**Основа:** [analysis-right-panel-telegram-style.md](../analysis-right-panel-telegram-style.md)

**Цель:** добавить правую панель с деталями сущности (канал, профиль, лента), как в Telegram: открытие/скрытие кнопкой в хедере, автоскрытие на средних экранах с возможностью открыть по кнопке, ресайз за край (как у левой второй панели AppShellSecondPanel).

---

## Требования (из запроса)

1. **Открытие/скрытие:** панель можно открывать и скрывать кнопкой в хедере (рядом с поиском), как в Telegram (иконка «две панели» / details).
2. **Средние экраны:** на средних экранах (ещё не мобильные, но уже не десктоп) панель по умолчанию скрыта; открыть её по-прежнему можно нажатием на кнопку в хедере.
3. **Ресайз:** панель можно растягивать за край (ресайз за левый край панели), по аналогии с текущей левой второй панелью (AppShellSecondPanel — ресайз за ручку между панелью и контентом). Те же принципы: min/max ширина, курсор, клавиатура (стрелки, Home).

---

## Этап 1. Состояние и брейкпоинты

**Цель:** единое состояние правой панели в AppShell и правила по ширине экрана.

1. **AppShellContext** — добавить:
   - `rightPanelOpen: boolean` — открыта ли правая панель (на desktop сохраняем предпочтение пользователя).
   - `setRightPanelOpen: (open: boolean) => void`.
   - Опционально: `rightPanelContent: ReactNode`, `setRightPanelContent: (node: ReactNode) => void` — контент панели задаётся страницей (ChannelPage, ProfilePage, HomePage). Либо контент рендерится самими страницами через Outlet/дети и панель только слот; решить в этапе 3.

2. **Брейкпоинты** (зафиксировать в `constants` или `lib/constants`):
   - **Desktop:** ширина ≥ `RIGHT_PANEL_DESKTOP_BREAKPOINT` (например 1280px) — панель может быть открыта как колонка, ресайз включён, состояние `rightPanelOpen` отображается как колонка.
   - **Medium:** ширина в интервале от TABLET (768px) до RIGHT_PANEL_DESKTOP_BREAKPOINT — панель по умолчанию скрыта при переходе на этот брейкпоинт (при resize или при первом заходе); кнопка в хедере показывает/скрывает панель (на medium — как overlay/sheet справа или сдвиг контента, см. этап 2).
   - **Mobile:** по текущему определению (TABLET_BREAKPOINT) — левый кластер уже в drawer; правую панель на мобиле показывать как Sheet справа по кнопке (если вообще показывать на мобиле на страницах с контентом правой панели).

3. **Поведение при смене брейкпоинта:**
   - При переходе с desktop на medium: если панель была открыта, закрыть её (или перевести в «overlay»-режим и считать открытой только пока пользователь видит overlay).
   - При переходе с medium на desktop: оставить панель закрытой (не открывать автоматически), пользователь открывает кнопкой.
   - Сохранение ширины: хранить `rightPanelWidth` (например в localStorage или в store), чтобы при следующем открытии применять сохранённую ширину; на medium при overlay можно использовать ту же сохранённую ширину для sheet.

**Результат:** контекст с флагами и, при необходимости, контентом; константы брейкпоинтов и ширины; правила «когда колонка, когда overlay».

---

## Этап 2. Кнопка в хедере и отображение панели

**Цель:** кнопка «правая панель» в TopBar и отображение панели в трёх режимах (колонка / overlay на medium / sheet на mobile).

1. **Кнопка в TopBar:**
   - Разместить кнопку в хедере рядом с поиском (или в блоке rightActions). Иконка — «две панели» / «sidebar» / «info panel» (например `SidebarSimple` или `PanelRightOpen` из Phosphor), aria-label «Показать/скрыть панель с деталями» (или по ключу i18n).
   - Кнопка видна только на страницах, где есть контент правой панели (ChannelPage, ProfilePage, HomePage при наличии Discover). Вариант: страницы вызывают `setRightPanelContent(...)` и показывают кнопку глобально, когда `rightPanelContent !== null`; либо кнопка всегда в TopBar, но панель пустая/не показывается, если контент не задан.
   - Клик переключает `rightPanelOpen`. На desktop — панель появляется как колонка; на medium — как overlay (см. ниже); на mobile — как Sheet.

2. **Desktop (≥ RIGHT_PANEL_DESKTOP_BREAKPOINT):**
   - Правая панель — третья колонка справа от основной области контента (между контентом и правым краем окна).
   - Layout: `[LeftCluster][Content][ResizeHandle?][RightPanel?]`. Когда `rightPanelOpen` — рендерить RightPanel + опционально ResizeHandle слева от неё.
   - Контентная область сужается (flex), контент не перекрывается.

3. **Medium (TABLET_BREAKPOINT — (RIGHT_PANEL_DESKTOP_BREAKPOINT - 1)):**
   - По умолчанию панель скрыта (`rightPanelOpen` при входе на medium = false или при resize на medium сбрасывать в false).
   - При нажатии кнопки в хедере: панель открывается как **overlay** справа (например фиксированная позиция right: 0, ширина панели, поверх контента с затемнением или без), либо как сдвиг контента влево (тогда контент сжимается). Рекомендация: overlay, чтобы не менять ширину контента резко; закрытие по кнопке или клику вне панели.
   - Кнопка в хедере снова переключает видимость.

4. **Mobile:**
   - Правая панель в виде **Sheet** справа (как текущий ChannelInfoSheet), открываемый по кнопке в хедере. Контент панели тот же, что на desktop (один компонент контента, разный контейнер).

**Результат:** одна кнопка в TopBar; на desktop — колонка; на medium — автоскрытие + открытие по кнопке (overlay или сдвиг); на mobile — sheet.

---

## Этап 3. Компонент правой панели и ресайз

**Цель:** компонент AppShellRightPanel с ресайзом по образцу левой второй панели (AppShellLeftCluster: ручка, mousedown/mousemove/mouseup, min/max, клавиатура).

1. **Константы ширины** (в `AppShellRightPanel` или в общих константах app-shell):
   - `RIGHT_PANEL_MIN` (например 240)
   - `RIGHT_PANEL_MAX` (например 480)
   - `RIGHT_PANEL_DEFAULT` (например 320)
   - `RIGHT_PANEL_RESIZE_HANDLE_WIDTH` = 4

2. **Структура:**
   - Слева от правой панели — **ресайз-ручка** (вертикальная полоса, как между rail и второй панелью слева). Только на desktop и когда панель открыта как колонка; на medium/mobile при overlay/sheet ресайз не показывать (или опционально фиксированная ширина sheet = RIGHT_PANEL_DEFAULT).
   - Ручка: `role="separator"`, `aria-label` «Изменить ширину панели», `tabIndex={0}`, обработчики `onMouseDown`, `onKeyDown` (ArrowLeft — уменьшить, ArrowRight — увеличить, Home — сброс в DEFAULT), двойной клик — сброс в DEFAULT. На `mousedown` — `document.addEventListener('mousemove', ...)`, `document.addEventListener('mouseup', ...)`, `body.style.cursor = 'col-resize'`, `body.style.userSelect = 'none'`; в `mouseup` — снять слушатели и восстановить стили. Логика полностью по аналогии с `AppShellLeftCluster` (handleResizeStart, handleResizeMove, handleResizeEnd), но ось обратная: ресайз по движению мыши по X (например `e.clientX` относительно правого края окна или левого края панели).

3. **Расчёт ширины при ресайзе:**
   - Панель справа; ручка — слева от панели. При движении мыши влево панель расширяется, вправо — сужается. Формула: `newWidth = rightEdgeOfPanel - e.clientX` (или от левого края панели: `e.clientX - panelLeft`), затем clamp в [RIGHT_PANEL_MIN, RIGHT_PANEL_MAX].
   - Сохранять ширину в state (и при желании в localStorage), чтобы при следующем открытии использовать её.

4. **Скролл и контент:**
   - Внутри правой панели — область с `overflow-auto` или `useScrollOnlyWhenOverflow`, чтобы при длинном контенте скроллилась только панель, а не вся страница. По аналогии с левой второй панелью.

5. **Рендер контента:**
   - Вариант A: страницы (ChannelPage, ProfilePage, HomePage) рендерят контент правой панели через контекст (`setRightPanelContent(<>...</>)`), AppShellRightPanel рендерит только `{rightPanelContent}`.
   - Вариант B: страницы рендерят контент в виде дочернего элемента layout (например Route с двумя колонками), а RightPanel — слот для второго столбца. Выбор зависит от роутинга; для минимальных изменений предпочтителен Вариант A с `rightPanelContent` в контексте.

**Результат:** AppShellRightPanel с ресайз-ручкой, min/max/default, сохранением ширины; контент задаётся страницами через контекст или слот.

---

## Этап 4. Интеграция в AppShellLayout

**Цель:** встроить правую панель в разметку shell без дублирования логики и с корректным порядком колонок.

1. **AppShellLayoutInner:**
   - Текущая структура: `[AppShellLeftCluster][ContentColumn]`, где ContentColumn = TopBar + scroll + Outlet + FAB.
   - Новая структура: `[AppShellLeftCluster][ContentColumn][ResizeHandle?][AppShellRightPanel?]`.
   - ContentColumn всегда `flex-1 min-w-0`, чтобы при открытой правой панели сжиматься. ResizeHandle и AppShellRightPanel рендерятся только когда `rightPanelOpen` и (на medium в режиме overlay можно рендерить панель в портале/фиксированно, а не в потоке — тогда в потоке только плейсхолдер не нужен). На desktop в потоке: после ContentColumn идёт ResizeHandle, затем AppShellRightPanel.

2. **Условия рендера:**
   - Desktop: если `rightPanelOpen` и есть контент панели — рендерить ResizeHandle + AppShellRightPanel в потоке.
   - Medium: при `rightPanelOpen` рендерить панель как overlay (position: fixed, right: 0, top, bottom, width) или в портале, поверх контента.
   - Mobile: при `rightPanelOpen` открывать Sheet с тем же контентом (или не рендерить колонку вообще, а только Sheet — тогда кнопка в хедере открывает Sheet, а не колонку).

3. **TopBar:**
   - Передать в TopBar или через контекст флаг «показывать кнопку правой панели» и обработчик переключения. Кнопка вызывает `setRightPanelOpen(!rightPanelOpen)`. Иконка меняется в зависимости от состояния (открыта/закрыта), aria-label обновляется.

**Результат:** layout с тремя зонами (left cluster, content, right panel); панель и ресайз только когда открыта и на desktop; на medium/mobile — overlay/sheet.

---

## Этап 5. Страницы: контент правой панели

**Цель:** ChannelPage, ProfilePage, HomePage задают контент правой панели и при необходимости показывают кнопку.

1. **ChannelPage:**
   - При монтировании (когда есть channel) вызвать `setRightPanelContent(<ChannelRightPanelContent channel={channel} ... />)` (или передать контент в контекст). Контент: аватар, название, подписчики, описание, ссылка, действия (как в текущем ChannelInfoSheet). При размонтировании вызвать `setRightPanelContent(null)` и `setRightPanelOpen(false)` (опционально).
   - Кнопка «Инфо» в TopBar может стать кнопкой «панель» (toggle правой панели) на desktop/medium; на mobile по-прежнему открывать Sheet. Либо одна кнопка: на desktop/medium — toggle колонки/overlay, на mobile — открыть Sheet.

2. **ProfilePage:**
   - Аналогично: при просмотре профиля задать `setRightPanelContent` с блоком «о пользователе» (аватар, уровень, ссылки, достижения кратко). Очистить при уходе со страницы.

3. **HomePage:**
   - Правая панель = блоки Discover (тренды, теги, авторы). При входе на главную в shell задать `setRightPanelContent` с SidebarTrending, SidebarPopularTags и т.д. (те же блоки, что в DiscoverSheet при использовании CommunityLayout). На мобиле — кнопка «Discover» открывает Sheet с тем же контентом.

4. **Единый контент для колонки и Sheet:**
   - Один компонент (например `ChannelRightPanelContent`) рендерится и внутри AppShellRightPanel (desktop/medium overlay), и внутри Sheet (mobile). Не дублировать разметку: один компонент контента, два контейнера (колонка с ресайзом и Sheet).

**Результат:** на Channel, Profile, Home правая панель заполняется контентом; кнопка в хедере доступна; на mobile — sheet с тем же контентом.

---

## Этап 6. Доступность и полировка

**Цель:** a11y, сохранение ширины, сброс при смене маршрута.

1. **Фокус:** при открытии правой панели (колонка или overlay) опционально переносить фокус на первый интерактивный элемент панели или на саму панель (`tabIndex={-1}` и `ref.current?.focus()`). При закрытии возвращать фокус на кнопку в хедере.
2. **Клавиатура:** закрытие по Escape (если панель открыта как overlay/sheet). Ресайз ручка: ArrowLeft/ArrowRight/Home (см. этап 3).
3. **aria-label:** кнопка «Показать панель с деталями» / «Скрыть панель с деталями». Панель: `role="complementary"`, `aria-label` «Детали» или по контексту (канал, профиль, Discover).
4. **Сохранение ширины:** при изменении ширины ресайзом сохранять в localStorage (ключ `app-shell-right-panel-width`) или в zustand-store с persist; при первом открытии читать и применять, иначе RIGHT_PANEL_DEFAULT.
5. **Сброс при смене маршрута:** при переходе на страницу без контента правой панели вызывать `setRightPanelContent(null)` и при желании `setRightPanelOpen(false)`, чтобы панель не показывала старый контент.

**Результат:** предсказуемое поведение, a11y, персистентная ширина, чистое состояние при навигации.

---

## Порядок выполнения (кратко)

1. **Этап 1:** контекст (rightPanelOpen, setRightPanelOpen, rightPanelContent, setRightPanelContent), брейкпоинты, правила desktop/medium/mobile.
2. **Этап 2:** кнопка в TopBar, отображение панели: колонка (desktop), overlay (medium), sheet (mobile).
3. **Этап 3:** компонент AppShellRightPanel + ресайз-ручка (логика как в AppShellLeftCluster), константы ширины, сохранение ширины.
4. **Этап 4:** встраивание в AppShellLayout (порядок колонок, условия рендера).
5. **Этап 5:** наполнение контентом на ChannelPage, ProfilePage, HomePage; один компонент контента для колонки и Sheet.
6. **Этап 6:** a11y, Escape, сохранение ширины, сброс при смене маршрута.

---

## Ссылки

- Текущий ресайз левой панели: `AppShellLeftCluster.tsx` (panelRef, handleResizeStart, handleResizeMove, handleResizeEnd, RESIZE_HANDLE_WIDTH, SIDEBAR_PANEL_MIN/MAX/DEFAULT).
- Текущий TopBar и rightActions: `AppShellTopBar.tsx`.
- Анализ правой панели: `docs/analysis-right-panel-telegram-style.md`.
- Обзор AppShell: `docs/APPSHELL_CURRENT_OVERVIEW.md`.
