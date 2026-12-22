// https://nuxt.com/docs/api/configuration/nuxt-config
import tailwindcss from '@tailwindcss/vite';

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  modules: ['@nuxt/eslint'],
  components: [
    {
      path: '~/components',
      pathPrefix: false,
    },
  ],
  imports: {
    dirs: ['core', 'domain'],
  },
  nitro: {
    imports: {
      dirs: ['./server/db', './app/core', './app/domain'],
    },
  },
  css: ['~/assets/css/main.css'],
  vite: {
    plugins: [tailwindcss()],
  },
  app: {
    head: {
      htmlAttrs: {
        lang: 'fa',
        dir: 'rtl',
      },
      title: 'کافه راز | خرید قهوه فله اسپرسو',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        {
          name: 'description',
          content: 'رست تخصصی و فروش مستقیم قهوه میکس ویژه اسپرسو با امکان شخصی‌سازی درصد عربیکا و روبوستا',
        },
      ],
      link: [
        {
          rel: 'preload',
          href: '/Vazirmatn.woff2',
          as: 'font',
          type: 'font/woff2',
          crossorigin: 'anonymous',
        },
      ],
    },
  },
  runtimeConfig: {
    databaseUrl: '',
    sessionSecret: '',
    trustProxy: false,
    smsApiKey: '',
    smsSender: '',
    smsPatternCode: '',
    smsProvider: 'kavenegar',
    uploadDir: '',
    maxUploadMb: 5,
    public: {
      siteUrl: 'https://caferaz.ir',
    },
  },
  typescript: {
    strict: true,
    typeCheck: false,
  },
});
