export default defineAppConfig({
  ui: {
    colors: {
      primary: "brand",
      secondary: "sky",
      neutral: "slate",
      success: "emerald",
      warning: "amber",
      error: "rose",
    },
    button: {
      slots: {
        base: "cursor-pointer rounded-xl font-semibold",
      },
      variants: {
        size: {
          sm: { base: "px-3 py-1.5 text-xs gap-1.5" },
          md: { base: "px-3.5 py-2 text-sm gap-1.5" },
          lg: { base: "px-4 py-2.5 text-sm gap-2" },
        },
      },
    },
    badge: {
      slots: {
        base: "font-semibold",
      },
      variants: {
        size: {
          xs: { base: "rounded-full" },
          sm: { base: "rounded-full" },
          md: { base: "rounded-full" },
          lg: { base: "rounded-full" },
          xl: { base: "rounded-full" },
        },
      },
    },
    alert: {
      slots: {
        root: "rounded-2xl",
      },
      defaultVariants: {
        variant: "subtle",
      },
    },
    card: {
      slots: {
        root: "rounded-3xl shadow-sm",
      },
      defaultVariants: {
        variant: "outline",
      },
    },
    modal: {
      slots: {
        footer: "flex-wrap justify-end gap-2",
      },
      variants: {
        fullscreen: {
          false: {
            content: "rounded-3xl",
          },
        },
      },
    },
    slideover: {
      slots: {
        footer: "flex-wrap justify-end gap-2",
      },
      variants: {
        side: {
          right: {
            content: "sm:max-w-[590px]",
          },
        },
      },
    },
    popover: {
      slots: {
        content: "rounded-2xl",
      },
    },
    table: {
      slots: {
        th: "text-xs font-semibold uppercase tracking-wide text-dimmed",
        td: "py-4 align-middle",
      },
    },
  },
});
