# How Nuxt UI theme classes resolve

This reference describes the ordering verified in `@nuxt/ui` 4.13.3 with `tailwind-variants` 3.2.2. Re-check it after a major upgrade; the installed runtime and generated types always win.

For a component such as Button the runtime builds its theme with the equivalent of:

```ts
tv({ extend: defaultTheme, ...appConfig.ui.button })
```

For one slot, Nuxt UI then concatenates (and tailwind-merges) classes from lower to higher priority:

1. the default theme's `slots`;
2. the `app.config.ui.<component>.slots` string for that slot;
3. every matching normal variant (for example selected `color`, `variant`, `size`, `block` entries). Variant classes come after all slot classes. App-config variant strings are appended to the theme's variant string;
4. every matching `compoundVariants` entry, theme entries first and app-config entries appended;
5. `UTheme` overrides;
6. the component's `ui` prop;
7. the component's `class` prop.

`defaultVariants` (both in the generated theme and in app config) only choose the value of a variant axis when its prop is not provided. App-config defaults override theme defaults; an explicit prop still overrides both. Setting `defaultVariants` in app config is not a substitute for a variant rule.

Ordinary strings are merged with tailwind-merge, so a later conflicting class wins. This is not CSS specificity. A slot function or a function in the `ui` prop has replacement semantics: an app-config slot function replaces the base classes of that slot while variants still apply; a `ui` function receives the already-resolved classes and replaces them. A `class` prop is still merged on top of the `ui` result.

## The two traps to check first

### A size or colour rule in `slots.base`

Suppose the generated Button theme has `variants.size.md.base` containing `text-sm`, and you add `text-base` in `app.config.ui.button.slots.base`. The slot class is applied first and the matched size variant is applied later, so the resolved class list still uses `text-sm`. The correct fix is inside the size variant:

```ts
button: {
  variants: {
    size: {
      md: { base: "text-base" },
    },
  },
}
```

The same applies to `<Badge>` radius, which the generated theme repeats inside each size variant. If a component has no size axis, do not invent one merely to hide a slot override.

### A colour rule in the wrong variant layer

Generated Button, Badge, and Alert themes often keep their real colour classes in `compoundVariants` entries for `color × variant`, not in `variants.color`. Put a colour change where the installed theme already puts that property:

```ts
// In generated Button/Alert-style themes, colour × style lives here:
compoundVariants: [
  {
    color: "primary",
    variant: "outline",
    class: "…",
  },
]
```

A class added to `variants.color.primary.base` applies to solid, outline, ghost, link, etc. This can fight the real colour classes and produce low-contrast combinations. Check the generated `<component>.ts` and mirror its structure.

## Verifying the rule in a new project

Run the package manager's `nuxt prepare`, open `.nuxt/ui/<component>.ts`, and search for the property you want to change. If it appears in a slot, a variant, and/or a compound entry, change the most specific layer that is reached for the desired prop combination. Use a calculated-style or screenshot check for one default and one non-default variant. Do not use `!important` to silence the priority rules.

## API naming

The public composition API in these versions is `compoundVariants`. No `composeVariants` export exists in `@nuxt/ui` 4.13.3 or `tailwind-variants` 3.2.2. Do not add an invented config key; if a newer version exposes another helper, first verify it in installed types and use that version's documentation.
