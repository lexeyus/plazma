# Дизайн-система и тема Nuxt UI

Стили приложения собраны в три слоя. Правила вынесены в переносимый skill [`.agents/skills/nuxt-ui-theme/SKILL.md`](../.agents/skills/nuxt-ui-theme/SKILL.md); здесь — только решения этого проекта.

## Слои

| Слой | Где | Что здесь хранится |
| --- | --- | --- |
| Токены и база | [main.css](../frontend/app/assets/css/main.css) | импорты, шрифты Onest/JetBrains Mono, шкала `brand` 50–950, `--ui-container`, `--ui-header-height`, фон и выделение текста. Никаких готовых CSS-классов и собственной палитры-дубля |
| Общая тема компонентов | [app.config.ts](../frontend/app/app.config.ts) | семантические цвета (`primary: brand`, `neutral: slate`, …) и общие правила для `button`, `badge`, `alert`, `card`, `modal`, `slideover`, `popover`, `table` |
| Компоненты и страницы | `frontend/app/components`, `frontend/app/pages`, `frontend/app/layouts` | Tailwind-раскладка и состояния в шаблонах; Nuxt UI-компоненты получают цвет, размер и стиль через `color` / `variant` / `size` и `ui`-тему |

## Решения в общей теме

- `button`: `cursor-pointer`, `rounded-xl`, `font-semibold`; компактные `sm` / `md` / `lg` заданы в `variants.size`. Цвета — штатные Nuxt UI `color × variant`, не переопределяются классами слота.
- `badge`: полужирный; `rounded-full` задан в каждом `variants.size` (радиус в этой теме принадлежит размеру, а не слоту).
- `alert`: `rounded-2xl`, по умолчанию `variant="subtle"`; цвета — штатные.
- `card`: `rounded-3xl`, `shadow-sm`, вариант по умолчанию `outline`.
- `modal`: `rounded-3xl` в `variants.fullscreen.false.content`, общий футер с выравниванием вправо. Ширина одна — штатная `max-w-lg`. `slideover`: правая панель `sm:max-w-[590px]`, общий футер.
- `popover`: `rounded-2xl`; конкретная ширина меню/фильтра остаётся локальным layout-исключением.
- `table`: стили `th` / `td` заданы слотами, поскольку у Table нет цветовых и размерных осей вариантов.
- `USwitch`, `UCheckbox`, `UButton`, `UInput`, `UEmpty` и `UTooltip` получают параметры своих штатных вариантов; глобальных переопределений для них нет.

## Расширение темы

Перед изменением откройте [skill](../.agents/skills/nuxt-ui-theme/SKILL.md) и сгенерированный `frontend/.nuxt/ui/<component>.ts` (после `pnpm exec nuxt prepare`). Реальные слоты, значения вариантов и места, где тема уже задаёт свойство, важнее примеров в документации.

Кратко о приоритете (подробнее — [merge-priority.md](../.agents/skills/nuxt-ui-theme/references/merge-priority.md)):

1. дефолтные `slots` темы;
2. `app.config.ui.<component>.slots`;
3. подобранные `variants` (классы варианта идут после слотов — поэтому размер меняется в `variants.size.md`, а не в `slots.base`);
4. `compoundVariants` (цветовые классы Button/Badge/Alert лежат именно здесь — для пары `color × variant`);
5. `UTheme`;
6. `ui` prop;
7. `class` prop.

Правила для новой стилизации:
- общее для всех экземпляров — в `app.config`; локальная раскладка — Tailwind-классами;
- цвета и размеры — в реальных вариантах компонента, не в `slots.base`;
- только статические Tailwind-классы; никаких `bg-${tone}` и `!important`;
- `ui` / `class` — точечное исключение, а не второй способ задать тему;
- API называется `compoundVariants`; `composeVariants` в `@nuxt/ui 4.13.3` не существует.

## Tailwind вместо собственных стилей

Используются семантические токены (`bg-muted`, `bg-default`, `text-highlighted`, `text-muted`, `border-default`, `text-primary`, `text-warning`, …), штатные `sr-only`, `animate-spin`, `has-[:checked]:`, `motion-safe:` и `motion-reduce:`. Фон страницы — `bg-muted`, карточки — `UCard`, уведомления — `UAlert`, состояния — `UEmpty`, действия — `UButton`.

Scoped CSS остаётся только в двух презентационных SVG: `components/orders/SourcingStatusSvg.vue` и `components/orders/ShippedStatusSvg.vue` — для внутренних keyframes (сканирование, колёса, дорога). Это единственный allowlist в `tests/unit/style-guard.test.ts`. Новое исключение — только через явное изменение allowlist и объяснение причины.

## Проверки

- `pnpm typecheck` проверяет ключи `app.config` по сгенерированным типам Nuxt UI.
- `pnpm test` запускает доменные тесты и style guard: во Vue нет raw-цветов, нет `<style>` вне SVG-allowlist, нет старых `--text-*`/`.surface-card`/`.eyebrow` и т. п.
- E2E и скриншоты используют семантические роли, доступные имена и `data-testid` только для геометрии. Старые BEM-классы больше не являются контрактом тестов.
- После изменения внешнего вида: `pnpm test:e2e` и `pnpm screenshots`; проверить desktop 1440 и mobile 390, фокус, отсутствие горизонтального скролла.
