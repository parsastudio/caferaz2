// https://nuxt.com/docs/api/configuration/nuxt-config
import tailwindcss from '@tailwindcss/vite';

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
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
    },
  },
  runtimeConfig: {
    databaseUrl: process.env.DATABASE_URL || '',
    sessionSecret: process.env.SESSION_SECRET || 'razcoffee_default_dev_fallback_secret_key_32_chars',
    smsApiKey: process.env.SMS_API_KEY || '',
    smsSender: process.env.SMS_SENDER || '',
    smsPatternCode: process.env.SMS_PATTERN_CODE || '',
    smsProvider: process.env.SMS_PROVIDER || 'kavenegar',
    public: {
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || 'https://caferaz.ir',
    },
  },
  typescript: {
    strict: true,
    typeCheck: false,
  },
});
