# Лендинг: снятие «следа нейронки»

**Дата:** 2026-02-28

## Признаки AI-текста (по исследованиям)

- Шаблонные связки: «one place to», «everything in one place», «without the noise», «make it yours», «choose your space».
- Симметричные пары: «Share what you know. Find what you need.» — одинаковый ритм.
- Повтор одной и той же формулы: «Three realms, one place» + «Choose your space: A, B, or C».
- Размытые формулировки: «Several formats for different kinds of content», «The site adapts to you».
- Одинаковая длина предложений и списков (всегда по три пункта в подзаголовках).

## Что сделано

### Копирайт (EN + RU)

- **Hero:** вместо «One place to share… find what you need» — «Pick a realm and dive in» / «Выбери реалм и заходи».
- **Features:** заголовок «What's here» / «Что внутри», подзаголовок без «without the noise» — «Watch the demo or jump straight in» / «Смотри демо или заходи сразу».
- **Card1/Card2:** короче, без идеально парных фраз; «Progress is visible» без «motivation works».
- **Realms:** заголовок «IT, Science, Life» вместо «Three realms, one place»; подзаголовок «Each realm has its own feed and hubs» / «У каждого реалма своя лента и хабы».
- **Customization:** «Themes and accents» / «Темы и акценты», подзаголовок с конкретикой «60+ accent colors» / «60+ акцентов».
- **Formats:** подзаголовок «Long reads, your blog, or threads» вместо «Several formats for different kinds of content»; описания карточек короче.
- **Final CTA:** «No signup form» / «Без формы регистрации» вместо развёрнутого «No email, no password — you're in».
- **SEO description:** короче, без «Join developers, scientists, and creators».

### Код

- Удалены избыточные комментарии в `ForumLandingPage` (типа «Left: Text content — words split for perf», «Glow — blur-2xl for perf»). Оставлена только разметка и `aria-hidden` где нужно.
- Логика и доступность не менялись.

### Безопасность и производительность

- Изменения только в строках i18n и комментариях. XSS, инъекции, запросы — без изменений.
- Производительность не затронута.

## Рекомендации на будущее

- При добавлении новых блоков на лендинг: избегать троек «A, B, and C» в подзаголовках, не повторять «one place» / «в одном месте», проверять текст на симметричные пары предложений.
- Периодически перечитывать копирайт «вслух» — так проще заметить шаблонность.
