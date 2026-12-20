export default defineNuxtConfig({
  compatibilityDate: "2026-12-20",
  devtools: { enabled: false },
  modules: ["@nuxt/ui", "@nuxt/image", "@nuxt/eslint"],
  components: [{ path: "~/components", pathPrefix: false }],
  css: ["~/assets/css/main.css"],
  ui: {
    colorMode: false,
  },
  icon: {
    localApiEndpoint: "/_icons",
  },
  typescript: {
    strict: true,
  },
  runtimeConfig: {
    apiInternalOrigin: process.env.NUXT_API_INTERNAL_ORIGIN || "http://localhost:8000",
    public: {
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || "http://localhost:3000",
    },
  },
  nitro: {
    devProxy: {
      "/api": {
        target: `${process.env.NUXT_API_INTERNAL_ORIGIN || "http://localhost:8000"}/api`,
        changeOrigin: true,
      },
    },
  },
  image: {
    quality: 86,
    format: ["webp"],
  },
  app: {
    head: {
      htmlAttrs: { lang: "ru" },
      title: "Заказы — Кабинет покупателя",
      meta: [
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        { name: "theme-color", content: "#1D7AFC" },
        { name: "robots", content: "noindex, nofollow" },
        {
          name: "description",
          content: "Учебный прототип кабинета покупателя: список заявок, статусы, предложения и счета.",
        },
      ],
      link: [{ rel: "icon", type: "image/svg+xml", href: "/favicon.svg" }],
    },
  },
});
