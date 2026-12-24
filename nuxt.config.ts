// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2026-12-09',

  components: [
    {
      path: '~/components',
      pathPrefix: false,
    },
  ],

  modules: ['@nuxtjs/tailwindcss', '@pinia/nuxt', '@vite-pwa/nuxt'],

  devtools: { enabled: true },

  css: [],

  typescript: {
    strict: true,
  },

  runtimeConfig: {
    mongodbUri: '',
    jwtSecret: '',
    imagekitPrivateKey: '',

    public: {
      storeName: 'PonFood',
      currency: 'ARS',
      storeId: '',
      imagekitPublicKey: '',
      imagekitUrlEndpoint: '',
    },
  },

  pwa: {
    registerType: 'prompt',

    manifest: {
      id: '/',
      name: 'PonFood',
      short_name: 'PonFood',
      description: 'Pedí tus comidas favoritas online.',
      lang: 'es-AR',
      start_url: '/',
      scope: '/',
      display: 'standalone',
      orientation: 'portrait',
      background_color: '#242321',
      theme_color: '#242321',

      icons: [
        {
          src: '/icons/icon-192.png',
          sizes: '192x192',
          type: 'image/png',
        },
        {
          src: '/icons/icon-512.png',
          sizes: '512x512',
          type: 'image/png',
        },
        {
          src: '/icons/icon-512-maskable.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'maskable',
        },
      ],
    },

    devOptions: {
      enabled: true,
      type: 'module',
    },
  },
});
