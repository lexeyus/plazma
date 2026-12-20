# Portable audit checklist

Use from the project root after locating its package manager.

## Discover

- [ ] Read `package.json` (manager, `@nuxt/ui` version) and the Nuxt/Vite config for modules, CSS entry and `ui` options.
- [ ] Run the package manager's Nuxt prepare. Open generated `.nuxt/ui/<component>.ts` (or `node_modules/.nuxt-ui/ui/…` for Vue) for every component you will touch.
- [ ] Locate the real app config: `app/app.config.ts`, root `app.config.ts`, or the `ui` key in `vite.config.ts`, including layers in use.
- [ ] Inventory: `rg -n "<style|:ui=|#[0-9a-fA-F]{3,8}|rgba?\(|var\(--" app` (adjust the source root). Note where each class, token or inline override is used.

## Decide

- [ ] Is it a design token, an invariant slot rule, a prop-selected variant, a compound rule, or local layout?
- [ ] Does every instance need it? If no, keep it in the template or pass props; do not add it to global config.
- [ ] Does the generated theme already set the property in a slot/compound/size branch? Mirror that layer.
- [ ] Are the variant names and slot names real for the installed version? Do not add invented axes/values.

## Edit and verify

- [ ] Shared theme changes are in `app.config.ui.<component>`; no page-specific widths/padding are in the global theme unless they are genuinely a shared component default.
- [ ] Colors are semantic and placed in the real color/compound layer; sizes in the real size axis (or left to Tailwind if none exists).
- [ ] `slots.base` has no conflict-prone size/colour rules.
- [ ] Tailwind class lists are complete literals; no dynamic `bg-${…}` style construction.
- [ ] No new scoped style block except justified SVG/keyframes; no new helper classes standing in for utilities; no raw palette colors outside a token definition.
- [ ] Run typecheck, lint, unit tests, E2E tests and build. Check desktop and mobile screenshots for overflow, hierarchy, focus-visible, hover, disabled, loading, reduced motion.
- [ ] Check at least one non-default `color`, `variant` and `size` — base changes routinely break those combinations.
- [ ] Add project-specific decisions and exception allowlists to the project's own styling note, never to this portable skill.

## Fast failure smells

- `bg-primary` or `text-sm` in `slots.base` when the component has matching `color` / `size` variants.
- `:ui="{ ... }"` repeated on every page or every usage — that is a missing global theme decision.
- changing colours via `class` on individual buttons while colours already come from the `color` prop.
- copying a whole theme file into app config; copy only the minimal delta and check how arrays are merged in that version.
- a new stylesheet/`@apply` wrapper after replacing one custom class with another.
