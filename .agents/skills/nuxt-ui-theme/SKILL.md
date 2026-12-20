---
name: nuxt-ui-theme
description: "Design, review, and refactor a Nuxt UI application's styling with semantic design tokens, Tailwind, and global component themes in app.config. Use when adding or restyling Nuxt UI components, defining shared variants, or removing ad-hoc scoped CSS from a Nuxt UI v4 project."
---

# Nuxt UI theme from the design system

Use this skill for any styling change in a Nuxt UI project: a new component, a page restyle, global theming, a variant addition, or a visual review. The goal is one predictable system: tokens in CSS, common component rules in `app.config`, layout in Tailwind, and no component-specific CSS unless there is no reasonable utility equivalent.

This skill is intentionally project-agnostic. Use it unchanged in any Nuxt UI v4 project: discover paths and versions instead of assuming them. Keep project-specific decisions (palette values, chosen widths, exception allowlists) in that project's own documentation.

## 1. Inspect before writing anything

1. Read `package.json` to find the package manager and the installed `@nuxt/ui` version. Run the package manager's Nuxt prepare command (for example `pnpm exec nuxt prepare`, `npx nuxt prepare`, `yarn nuxt prepare`, or `bunx nuxt prepare`). Preparing generates the real `theme` files.
2. Find the actual locations from config, not memory: `nuxt.config.ts` (`modules`, `css`, `ui`), then `app/app.config.ts` or a root `app.config.ts` (Nuxt 4 uses `app/` by default). Consider layers. For Vue/Vite, the shell is `vite.config.ts` with the `ui({ ... })` option.
3. The installed theme file is the source of truth: `.nuxt/ui/<kebab-component>.ts` in Nuxt, or `node_modules/.nuxt-ui/ui/<component>.ts` for Vue. Read it for slot names, variant axes and values, default variants, and where each conflict is defined. Also read the component's generated props when in doubt. Docs examples can be abbreviated; generated files reflect the installed version.
4. Confirm the API in that version. In `@nuxt/ui` 4.13.3 / `tailwind-variants` 3.2.2 the API is `variants` + **`compoundVariants`**. There is no `composeVariants`. If a future version adds something, follow its installed types rather than this note.
5. Inventory the styling surface before editing: custom `<style>` blocks, raw colors and old CSS variables, repeated classes, and inline `:ui` / `class` props. Classify each use as global default, variant-dependent, or one-off layout.

Relevant official pages: [Design System](https://ui.nuxt.com/docs/getting-started/theme/design-system), [Customize components](https://ui.nuxt.com/docs/getting-started/theme/components), [CSS variables](https://ui.nuxt.com/docs/getting-started/theme/css-variables).

## 2. Choose the right layer

| Need | Put it in |
| --- | --- |
| Fonts, brand ramp, spacing/radius/motion base values | `@theme` in the CSS file imported with Tailwind and Nuxt UI, or Nuxt UI CSS variables in `:root` — only real design tokens |
| Invariant styling of one Nuxt UI component across every prop combination | `ui.<component>.slots.<slot>` in `app.config` |
| Styling selected by a component prop (`color`, `variant`, `size`, `orientation`, …) | the matching `variants.<axis>.<value>` in `app.config` |
| Styling that only applies when two props meet (e.g. `color` + `variant`) | `compoundVariants` in the same shape as the installed theme |
| Default prop value for a component everywhere | that component's `defaultVariants` in `app.config` (not a style hack) |
| Layout, responsive positioning, spacing between components | Tailwind utilities directly in the template |
| One-slot local exception (width, alignment, rare padding) | component `ui` prop, preferably with a short reason in the diff |
| Root layout of one instance | its `class` prop |
| Complex SVG internals or multi-keyframe artwork that utilities cannot express | small scoped CSS block with a comment; record the exception in project docs |

Prefer existing components and their real props over recreating their styling on a native element. Prefer semantic Nuxt UI utilities (`text-muted`, `bg-elevated`, `border-default`, `text-primary`, `bg-success/10`, …) over hex values and raw palette colors. Put app-wide color aliases under `ui.colors`; define all shades 50–950 when adding a new palette color.

## 3. Put properties in the actual variant, not in a slot

- **Colors**: if the component exposes `color`, style color-dependent utilities in its color axis or, when the installed theme does so, in `compoundVariants` for `color × variant`. Never paint a button red in `slots.base`: it breaks outline, ghost, link, and other variants. For example, Button and Badge colours live in `compoundVariants` in the generated v4 theme.
- **Sizes**: change padding, text size, and icon size in the actual `size` variant (for example `button.variants.size.md.base`). A size variant is applied after slot classes. A `text-base` put in `slots.base` will still lose to a `text-sm` from the matched `size.md` variant. If a component has no size axis (Card, Alert, Table often do not), do not invent one just to hide a slot override — use the component's normal scale and Tailwind typography, or a deliberate local `ui`/`class` exception.
- **Combinations**: use `compoundVariants` for real prop pairs, mirroring the installed theme's shape: `class: '…'` for a single/base slot or `class: { slot: '…' }` when one condition styles several slots.
- **Defaults**: app-config `defaultVariants` are only defaults; an explicit prop overrides them. Do not rewrite default variants to make one page look right.
- Only use variant keys that exist in the installed theme. Adding your own naming convention (a custom `tone` axis, an unsupported `size`) is not a theme override.

## 4. Respect class-merge priority

For Nuxt UI v4, from lower to higher priority:

1. default component theme slots;
2. `app.config.ui.<component>.slots` (appended to defaults);
3. matched `variants` — their classes are applied after slot classes, so a variant can override a slot; app-config variant classes are appended after the theme variant class and win conflicts;
4. `compoundVariants` — theme entries first, app-config entries after;
5. `UTheme` overrides;
6. the component's `ui` prop;
7. the component's `class` prop (on the root/base slot).

`defaultVariants` choose a variant value only; explicit props win. A slot or `ui` value can be a function: in `app.config` it replaces the slot's base classes (variants still apply); in `ui` it replaces already-resolved classes. Ordinary strings merge via tailwind-merge. This is class-list merging, not CSS specificity — do not use `!important` or rely on stylesheet order.

See `references/merge-priority.md` for a source-checked explanation and the common `slots` vs `size` trap.

## 5. Tailwind first; CSS is the exception

- Build layout with flex/grid, spacing, breakpoints, `min-w-0`, `wrap-anywhere`, `tabular-nums`, `whitespace-nowrap`, `sticky`, and state utilities such as `data-[state=…]:`, `aria-[…]`, `has-[:checked]:`, `focus-visible:`, `motion-safe:`, `motion-reduce:`.
- Use Tailwind's `sr-only` for screen-reader text; do not recreate a `.visually-hidden` class. Use `animate-spin` rather than adding a custom spin keyframe. Replace blanket `!important` motion resets with `motion-safe:` / `motion-reduce:` (keep scoped media rules only for bespoke SVG animation).
- Avoid global helper classes such as `.surface-card`, `.eyebrow`, `.money`, `.mono`. Express them in utilities at the point of use, or in a semantic component's props/theme if the pattern truly belongs to a Nuxt UI component.
- Never construct utility names dynamically (`bg-${color}`). Tailwind scans literal source; use a static object map, component variant prop, or `compoundVariants`.
- Custom CSS is justified for design tokens/base styles and genuinely bespoke artwork. Do not move it into `@apply` helper classes just to rename it. Keep exceptions explicit and small; if a project has a style guard, its allowlist belongs in project docs, not in this skill.

## 6. Working loop

1. **Map**: list used components and whether a style repeats in every instance (global) or is local.
2. **Check the real theme**: open the generated file for those components; note exact slots, axes, values, and where the conflicting property already lives.
3. **Write the minimal rule**: a base slot only for invariants; a variant/compound for context; Tailwind for layout; `class`/`ui` only for a known exception.
4. **Verify**: run the project's prepare, typecheck, lint, unit/E2E tests; inspect desktop and mobile screenshots, overflow, focus, hover, disabled/loading states; if practical check computed styles of a representative element. Verify both a default and a non-default `color`, `variant`, and `size`.
5. **Record**: note a new global decision or exception in the project's styling docs so the next change does not recreate ad-hoc CSS.

## 7. Review checklist and anti-patterns

- [ ] Every class in `app.config` exists in the component's real theme; slot names and variant values were read from generated types/files.
- [ ] No color or size rule sits in `slots.base` when a matching variant controls that property.
- [ ] Added `compoundVariants` match the generated object shape and do not replace the array wholesale with an incomplete copy unless intentional (check how the project/version merges arrays).
- [ ] Variant props are used instead of per-instance `class="bg-…"` overrides; `class`/`ui` occurrences have a concrete local-layout reason.
- [ ] No raw hex/rgb palette, no legacy CSS-variable aliases, no new scoped style blocks, no dynamic Tailwind class names, no `!important`.
- [ ] Existing content, semantics, ARIA, focus order, sticky behaviour and mobile overflow are unchanged or intentionally improved; `prefers-reduced-motion` still works.

Anti-patterns: colour rules in a slot; size rules in a slot when a size variant exists; a base colour copied from an inline `ui` prop; one giant `app.config` containing every page's padding; using `class` to undo the theme; treating docs snippets as the installed API without opening `.nuxt/ui`; assuming `composeVariants` exists.

Reuse: copy this folder unchanged into another project's skills directory (or a user-level Agent Skills directory). It has no repository-specific paths or terminology.
