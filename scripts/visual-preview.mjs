// Capture the built site on a GitHub-hosted runner, without publishing it.
// The resulting gallery embeds screenshots and works without a web server.
import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

if (process.env.GITHUB_ACTIONS !== 'true') {
  throw new Error('Visual previews must run in GitHub Actions.');
}

const { chromium } = await import(pathToFileURL(join(
  process.env.RUNNER_TEMP,
  'opsmith-visual-preview/node_modules/playwright/index.mjs',
)).href);

const origin = 'http://127.0.0.1:4321';
const output = 'artifacts/visual-preview';
const runUrl = `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`;
const commit = process.env.GITHUB_SHA;
const escape = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));

await mkdir(output, { recursive: true });

const server = spawn(process.execPath, [
  'node_modules/astro/astro.js', 'preview', '--host', '127.0.0.1', '--port', '4321',
], { stdio: 'inherit' });
let serverError;
server.on('error', (error) => { serverError = error; });

async function waitForServer() {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    if (serverError) throw serverError;
    if (server.exitCode !== null) throw new Error(`Preview server exited: ${server.exitCode}`);
    try {
      const response = await fetch(origin, { signal: AbortSignal.timeout(1000) });
      await response.body?.cancel();
      if (response.ok) return;
    } catch {}
    await delay(250);
  }
  throw new Error('Preview server did not start on the GitHub runner.');
}

const variants = [];
const viewports = [
  { id: 'desktop', label: 'Компьютер', width: 1440, height: 1000 },
  { id: 'mobile', label: 'Телефон', width: 390, height: 844 },
];
const themes = [
  { id: 'dark', label: 'Тёмная тема' },
  { id: 'light', label: 'Светлая тема' },
];
let browser;

try {
  await waitForServer();
  browser = await chromium.launch();

  for (const viewport of viewports) {
    for (const theme of themes) {
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
        deviceScaleFactor: 1,
        isMobile: viewport.id === 'mobile',
        hasTouch: viewport.id === 'mobile',
        locale: 'ru-RU',
        timezoneId: 'UTC',
        reducedMotion: 'reduce',
        colorScheme: theme.id,
      });
      // Screenshots need only the built assets; do not send preview visits to analytics.
      await context.route('**/*', (route) =>
        new URL(route.request().url()).origin === origin ? route.continue() : route.abort()
      );
      const page = await context.newPage();

      const variant = {
        id: `${viewport.id}-${theme.id}`,
        label: `${viewport.label} · ${theme.label}`,
        width: viewport.width,
        height: viewport.height,
        shots: [],
      };

      async function visit(path) {
        const response = await page.goto(`${origin}${path}`, { waitUntil: 'load' });
        if (!response?.ok()) throw new Error(`Cannot render ${path}: ${response?.status()}`);
        await page.evaluate(() => document.fonts.ready);
      }

      async function capture(id, label, locator) {
        const filename = `${variant.id}-${id}.jpg`;
        await (locator ?? page).screenshot({
          path: join(output, filename),
          type: 'jpeg',
          quality: 88,
          animations: 'disabled',
          caret: 'hide',
          // A sticky header would otherwise cover content in tall section crops.
          style: locator ? 'header { visibility: hidden !important; }' : undefined,
        });
        variant.shots.push({ filename, label });
        console.log(`Captured ${filename}`);
      }

      await visit('/');
      const decline = page.locator('#analytics-choice [data-choice="no"]');
      if (await decline.isVisible()) await decline.click();
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      if (await page.locator('#service-prices .price-grid a').count() !== 11 ||
          await page.locator('#service-prices .sequence[aria-hidden]').count() !== 0 ||
          await page.locator('.project-grid article').count() !== 2) {
        throw new Error('Homepage service catalogue or selected work is incomplete');
      }
      await capture('home-hero', 'Главная — первый экран');
      await page.locator('.restore label').last().click();
      if (!await page.locator('#stage-2').isVisible()) throw new Error('Recovery diagram did not change stage');
      await capture('recovery-map', 'Главная — переключение трафика', page.locator('.restore'));
      if (await page.locator('.restore').evaluate(el => el.getAnimations({subtree:true}).length) !== 0) {
        throw new Error('Reduced motion must pause non-essential recovery animation');
      }
      await page.emulateMedia({reducedMotion:'no-preference'});
      await page.locator('.restore label').nth(1).click();
      const timings = await page.locator('.restore').evaluate(el =>
        el.getAnimations({subtree:true}).map(a => a.effect.getTiming()));
      if (!timings.length || timings.some(t => t.iterations !== 1 || Number(t.duration) > 600)) {
        throw new Error('Recovery animation must be brief and finite');
      }
      await page.emulateMedia({reducedMotion:'reduce'});
      await capture('home-services', 'Главная — направления DevOps', page.locator('.practice-list'));
      if (await page.locator('#selected-cases,.recovery-route').count()) throw new Error('Case walkthrough on homepage');
      await visit('/cases/');
      await capture('case-explorer', 'Кейсы — результаты проектов', page.locator('#selected-cases'));
      await page.locator('.switches label').nth(1).click();
      await page.locator('.cards label').last().click();
      if (await page.locator('.work').count() !== 10 || await page.locator('.idle').count() !== 2 ||
          await page.locator('[data-duration]').textContent() !== '3 ч') throw new Error('Incorrect GPU schedule');
      await capture('gpu-rental', 'Учёт GPU-часов', page.locator('#selected-cases'));
      await page.locator('.switches label').nth(2).click();
      await page.locator('[data-fault="2"]').click();
      if (await page.locator('[data-health]').textContent() !== '0 / 3') throw new Error('Wrong device alert');
      await capture('equipment-alert', 'Выбор устройства и уведомление', page.locator('#selected-cases'));
      await page.locator('[data-fault="3"]').click();
      if (await page.locator('[data-health]').textContent() !== '3 / 3') throw new Error('Failed to restore devices');

      await visit('/services/kubernetes/');
      await page.locator('.drawing label').nth(1).click();
      await capture('home-failover', 'Восстановление после сбоя', page.locator('.drawing'));
      await page.locator('.drawing label').nth(2).click();
      await capture('home-recovered', 'Новая реплика готова', page.locator('.drawing'));
      await visit('/cases/');
      await capture('case-details', 'Кейсы — задачи, решения и стек', page.locator('.case-list'));

      await visit('/services/');
      await capture('services-hero', 'Услуги — первый экран и переходы к заказу');
      await capture('services-details', 'Услуги — новые описания', page.locator('#directions'));
      await page.locator('[data-task="e"]').click();
      await page.locator('[data-task="f"]').click();
      if (!await page.locator('#price-migration input').isChecked() || !await page.locator('#price-backup input').isChecked() ||
          await page.locator('#calc-count').textContent() !== '2' ||
          !(await page.locator('.task-quote').innerText()).includes(await page.locator('#calc-total').innerText())) {
        throw new Error('Task selections did not reach the quote');
      }
      await capture('task-picker', 'Смета по задаче', page.locator('.task-picker'));
      await page.locator('[data-task="e"]').click();
      await page.locator('[data-task="f"]').click();
      await page.locator('.price-search input').fill('Telegram');
      await page.locator('#price-monitoring').click();
      const email = new URL(await page.locator('.quote-email').getAttribute('href'));
      if (email.pathname !== 'contact@opsmith.ru' || !email.searchParams.get('body')?.includes('Telegram')) {
        throw new Error('Email quote is missing the selected monitoring service');
      }
      if (!new URL(await page.locator('#calc-send').getAttribute('href')).searchParams.get('start')?.includes('calc-t')) {
        throw new Error('Monitoring selection missing from Telegram enquiry');
      }
      await capture('quote', 'Стоимость выбранной услуги', page.locator('#quote-summary'));

      await visit('/blog/');
      await capture('blog', 'Инженерный блог');
      for (const slug of ['backups-321-restic','vps-setup-quote']) {
        await visit(`/blog/${slug}/`);
        await capture(slug, 'Схема в статье', page.locator('.guide-diagram'));
      }

      await visit('/work/');
      await capture('work-faq', 'Процесс — вопросы перед заказом', page.locator('.faq-sec'));

      variants.push(variant);
      await context.close();
    }
  }

  const check = await browser.newPage({ viewport:{ width:320, height:800 } });
  await check.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  const sitemap = await readFile('dist/sitemap-0.xml','utf8');
  const overflow = [];
  for (const [, url] of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const path = new URL(url).pathname;
    await check.goto(origin + path);
    const contact = check.locator('header .nav-cta');
    const english = path.startsWith('/en/');
    if ((await contact.textContent()) !== (english ? 'Contact' : 'Связаться') ||
        (await contact.getAttribute('href')) !== (english ? '/en/#contact' : '/#contact')) {
      throw new Error(`Incorrect header contact on ${path}`);
    }
    const wide = await check.evaluate(async () => {
      await document.fonts.ready;
      return document.documentElement.scrollWidth > document.documentElement.clientWidth;
    });
    if (wide) overflow.push(path);
    for (const table of await check.locator('.article table').all()) {
      const readable = await table.evaluate(el => {
        const frame = el.closest('.article-table');
        return frame?.tabIndex === 0 && getComputedStyle(frame).overflowX === 'auto' &&
          Array.from(el.rows[0].cells).every(cell => cell.clientWidth >= 145);
      });
      if (!readable) throw new Error(`Table too narrow or unreachable on ${path}`);
    }
  }
  if (overflow.length) throw new Error(`Overflow at 320px: ${overflow.join(', ')}`);
  await check.goto(origin + '/services/#price-mail');
  if (!await check.locator('#price-mail').isVisible()) throw new Error('Deep-linked price group is closed');
  await check.setViewportSize({ width:1032, height:840 });
  await check.goto(origin);
  await check.evaluate(() => {
    addEventListener('pageswap', e => sessionStorage.setItem('transition-tested',String(!!e.viewTransition)), { once:true });
  });
  await check.locator('header a[href="/services/"]').first().click();
  await check.waitForURL('**/services/');
  if (await check.evaluate(() => sessionStorage.getItem('transition-tested')) !== 'true') throw new Error('Missing native page transition');
  const firstPaint = await check.evaluate(async () => {
    await document.fonts.ready;
    return document.fonts.check('16px "Manrope Variable"', 'Услуги') && document.querySelector('main h1')?.checkVisibility();
  });
  if (!firstPaint) throw new Error('Missing heading or body font after navigation');
  const theme = check.locator('#site-theme');
  await theme.focus();
  await theme.selectOption('dark');
  const focus = await theme.evaluate(el => [getComputedStyle(el).outlineOffset,document.documentElement.dataset.theme]);
  if (focus[0] !== '-2px' || focus[1] !== 'dark') throw new Error('Theme selection or focus border failed');
  await theme.selectOption('system');
  await check.goBack();
  const decline = check.locator('#analytics-choice [data-choice="no"]');
  if (await decline.isVisible()) await decline.click();
  for (const width of [320, 390, 1032]) {
    await check.setViewportSize({ width, height:840 });
    for (const colorScheme of ['dark', 'light']) {
      await check.emulateMedia({ colorScheme, reducedMotion:'no-preference' });
      await check.goto(origin);
      if (width <= 390) {
        await check.locator('.nav-burger').click();
        await check.locator('#mobile-menu a[href="/services/"]').waitFor({ state:'visible' });
        await check.keyboard.press('Escape');
      }
      await check.goto(origin + '/cases/vps-recovery/');
      if (await check.locator('.recovery-route :is(button,a)').count()) throw new Error('Unexpected recovery controls');
      await check.locator('.recovery-route .primary-pulse').evaluate(async node => {
        const animation = node.getAnimations()[0];
        if (animation?.effect.getTiming().iterations !== Infinity) throw new Error('Recovery signal must loop');
        await animation.ready;
        animation.currentTime = 500;
        const start = getComputedStyle(node).strokeDashoffset;
        animation.currentTime = 1400;
        if (getComputedStyle(node).strokeDashoffset === start) throw new Error('Recovery signal did not move');
      });
      await check.locator('.recovery-route').screenshot({ path:join(output,`recovery-${width}-${colorScheme}.jpg`), quality:88 });
      await check.emulateMedia({ reducedMotion:'reduce' });
      await check.waitForFunction(() => !document.querySelector('.recovery-route .signal').getAnimations().length);
    }
  }
  await check.close();

  const sections = [];
  for (const [index, variant] of variants.entries()) {
    const figures = [];
    for (const shot of variant.shots) {
      const image = await readFile(join(output, shot.filename));
      figures.push(`<figure>
        <figcaption>${escape(shot.label)}</figcaption>
        <img src="data:image/jpeg;base64,${image.toString('base64')}" alt="${escape(shot.label)}" />
      </figure>`);
    }
    sections.push(`<details class="${variant.id.startsWith('mobile') ? 'mobile' : ''}" ${index === 0 ? 'open' : ''}>
      <summary>${escape(variant.label)} <small>${variant.width} × ${variant.height}</small></summary>
      <div class="shots">${figures.join('\n')}</div>
    </details>`);
  }

  await writeFile(join(output, 'preview.html'), `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>OPSMITH — визуальное превью из GitHub Actions</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 32px 20px 64px; background: #111216; color: #ededee; font: 16px/1.6 system-ui, sans-serif; }
    main { max-width: 1440px; margin: auto; }
    h1 { font-size: clamp(24px, 4vw, 38px); line-height: 1.2; }
    p { color: #bfc1c9; }
    a { color: #b3e58d; }
    code { font-size: 0.9em; }
    details { margin-top: 20px; border: 1px solid #383a42; border-radius: 12px; overflow: hidden; }
    summary { padding: 18px 24px; cursor: pointer; font-size: 20px; font-weight: 600; background: #1c1e24; }
    summary small { display: inline-block; margin-left: 12px; font-size: 14px; color: #bfc1c9; }
    .shots { display: grid; gap: 24px; padding: 24px; }
    figure { margin: 0; min-width: 0; }
    figcaption { margin-bottom: 10px; font-weight: 600; }
    img { display: block; max-width: 100%; height: auto; border: 1px solid #383a42; border-radius: 8px; }
    .mobile img { width: 390px; }
    @media (max-width: 600px) { .shots { padding: 12px; } summary { padding: 14px; } }
  </style>
</head>
<body>
  <main>
    <h1>OPSMITH · визуальное превью</h1>
    <p>Скриншоты собраны в Chromium на GitHub Actions. Компьютер и телефон, светлая и тёмная темы.
      Раскройте нужный вариант ниже. В отдельных снимках блоков закреплённая шапка скрыта, чтобы не перекрывать текст.</p>
    <p>Коммит <code>${escape(commit.slice(0, 7))}</code> · <a href="${escape(runUrl)}">Сборка и исходные изображения</a>.
      Это галерея снимков, а не опубликованная версия сайта.</p>
    ${sections.join('\n')}
  </main>
</body>
</html>`);

  await writeFile(join(output, 'manifest.json'), JSON.stringify({
    commit, runUrl, capturedAt: new Date().toISOString(), variants,
  }, null, 2));
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
