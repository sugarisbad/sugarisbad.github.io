import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// ────────────────────────────────────────────────────────────────────────────
// НАСТРОЙКА ПОД GITHUB PAGES:
//
//  • Проектная страница  username.github.io/<repo>:
//        site: 'https://username.github.io',  base: '/<repo>/'
//    ⚠️ base ДОЛЖЕН совпадать с именем репозитория, иначе не подгрузится CSS.
//
//  • Репозиторий  username.github.io  (личная страница) или свой домен:
//        site: 'https://username.github.io',  base: '/'
//
// ЯЗЫКИ: русский — на корне (/), английский — под /en/.
// Sitemap-интеграция сама проставляет hreflang-связи в sitemap.
// ────────────────────────────────────────────────────────────────────────────
export default defineConfig({
  site: 'https://opsmith.ru',
  base: '/',
  prefetch: { defaultStrategy:'hover' },
  // Let repeat visitors reuse the shared stylesheet across routes.
  build: { inlineStylesheets: 'auto' },
  // Подсветка кода в статьях блога: тема css-variables — цвета токенов задаются
  // в global.css через --astro-code-*, т.е. палитрой Monolith в обеих темах.
  markdown: { shikiConfig: { theme: 'css-variables' } },
  i18n: {
    defaultLocale: 'ru',
    locales: ['ru', 'en'],
    routing: { prefixDefaultLocale: false },
  },
  integrations: [
    sitemap({
      i18n: {
        defaultLocale: 'ru',
        locales: { ru: 'ru', en: 'en' },
      },
      filter: (page) => !page.includes('/404'),
    }),
  ],
});
