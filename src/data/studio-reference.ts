import { getCollection } from 'astro:content';
import { locales, localeUrl, t } from '../i18n';
import { casePaths } from './case-paths';
import { PACKAGES, PRICING } from './pricing';
import { itemBySlug, priceLabel, rateFor } from './quotes';
import { servicePages } from './service-pages';
import { brand, contacts } from './site';
import { appUrl } from './opendevops';

// Keep both text endpoints in sync with the public pages at build time.
export async function studioReference(site: URL, full: boolean) {
  const posts = (await getCollection('blog')).sort((a, b) =>
    b.data.pubDate.valueOf() - a.data.pubDate.valueOf() || a.id.localeCompare(b.id));
  const lines = [
    `# ${brand}`,
    '',
    '> OPSMITH помогает командам разработки запускать и сопровождать приложения. Студия работает удалённо, настраивает серверы и автоматизирует релизы. До начала работ команда согласует с заказчиком объём, сроки, стоимость и способ проверки результата.',
    '',
    'OPSMITH is a remote DevOps studio. The team sets up servers, automates releases and maintains infrastructure. Each written quote specifies the scope, schedule, price and handover checks.',
    '',
    full
      ? `[Краткий указатель / Index](${new URL('llms.txt', site)})`
      : `[Полный справочник / Detailed reference](${new URL('llms-full.txt', site)}): прайс, состав работ, приёмка, примеры проектов и FAQ на русском и английском языках.`,
    '',
    '## Контакты / Contact',
    '',
    `- [Email](mailto:${contacts.email}): ${contacts.email}`,
    `- [Telegram](${contacts.botUrl}): описать задачу, приложить файлы и обсудить смету с инженером.`,
    `- [Бесплатный звонок / Free introductory call](${contacts.calendlyUrl}): 30 минут / 30 minutes.`,
  ];

  for (const locale of locales) {
    const ru = locale === 'ru';
    const { workPage, casesPage } = t(locale);
    const { rate, date } = await rateFor(locale);
    const link = (path: string, label: string) => `[${label}](${new URL(localeUrl(locale, path), site)})`;
    const section = (title: string) => lines.push('', `## ${title}`, '');
    const price = (slug: string) => priceLabel(itemBySlug.get(slug)!, locale, rate);
    const duration = (slug: string) => itemBySlug.get(slug)![`time_${locale}`];
    const priceLink = (slug: string) => link(`services/#price-${slug}`, itemBySlug.get(slug)![`name_${locale}`]);

    section(ru ? 'Как заказать работы и оценить бюджет' : 'English: scope, pricing and handover');
    lines.push(
      ru
        ? 'Для первой оценки укажите, где работает приложение, что нужно изменить и когда нужен результат. Для переезда уточните допустимый простой, для резервных копий — сколько данных допустимо потерять. Пароли и ключи в заявке не нужны.'
        : 'For an estimate, describe where the application runs, what needs to change and your deadline. For migrations, specify the acceptable downtime. For backups, specify how much data you can afford to lose. Omit passwords and private keys.',
      '',
      ru
        ? `Ставка инженера: ${price('hourly')}. Сопровождение: ${price('subscription')}. Для почасовых работ калькулятор включает в смету один час. Ежемесячные платежи он показывает отдельно. Скидки за совместный заказ услуг суммируются.`
        : `USD prices are estimates converted from RUB ${date ? `using the exchange rate for ${date}` : 'using the reference rate'} (1 USD = ${rate} RUB). The calculator includes one hour for hourly work, lists recurring costs separately and combines eligible discounts.`,
      '',
      `- ${link('', ru ? 'Студия OPSMITH' : 'About OPSMITH')}: ${ru ? 'направления работы и примеры проектов' : 'services and project examples'}.`,
      `- ${link('services/', ru ? 'Услуги и цены' : 'Services and pricing')}: ${ru ? 'состав работ, начальные цены и сроки' : 'scope, starting prices and typical timelines'}.`,
      `- [OpenDevOps](${appUrl(locale)}): ${ru ? 'бесплатный конструктор Kubernetes и проверка файлов в браузере' : 'free Kubernetes builder and local file checks'}.`,
      `- ${link('services/#calc', ru ? 'Калькулятор сметы' : 'Estimate calculator')}: ${PACKAGES.map(p => p[`name_${locale}`]).join(', ')}.`,
      `- ${link('work/', ru ? 'Как мы работаем' : 'How we work')}: ${ru ? 'доступы, оплата, гарантия и поддержка' : 'access, payment, warranty and support'}.`,
      `- ${link('reviews/', ru ? 'Отзывы компаний' : 'Client reviews')}: ${ru ? 'как оставить отзыв о проекте' : 'how to submit project feedback'}.`,
    );

    section(ru ? 'Услуги DevOps: цены, сроки и результат' : 'DevOps services: estimates and deliverables');
    for (const [slug, page] of Object.entries(servicePages)) {
      const copy = page[locale];
      const title = link(`services/${slug}/`, copy.title);
      const base = `${price(page.item)} · ${duration(page.item)}`;
      const facts = slug === 'docker'
        ? `${ru ? 'Один образ' : 'One image'}: ${base}. Docker Compose: ${price(page.extra)} · ${duration(page.extra)}`
        : base;
      if (!full) {
        lines.push(`- ${title}: ${facts}. ${copy.description}`);
        continue;
      }
      lines.push(
        `### ${title}`, '', `${facts}. ${copy.description}`, '',
        `**${ru ? 'Что указать в заявке' : 'What to include'}:** ${copy.scope}`, '',
        `**${ru ? 'Как проверить результат' : 'Handover checks'}:** ${copy.result}`, '',
        `**${copy.question}** ${copy.answer}`, '',
        `- ${link(`services/#price-${page.extra}`, copy.extraLabel)}: ${price(page.extra)}.`,
        `- ${link(page.guide, copy.guideLabel)}`,
        `- ${link(page.example, copy.caseLabel)}`, '',
      );
    }

    if (full) {
      section(ru ? 'Прайс по видам работ' : 'Itemized price list');
      for (const group of PRICING) {
        lines.push(`### ${group[`title_${locale}`]}`, '');
        for (const { slug } of group.items) {
          lines.push(`- ${priceLink(slug)}: ${price(slug)} · ${duration(slug)}.`);
        }
        lines.push('');
      }
      section(ru ? 'Готовые пакеты' : 'Service packages');
      for (const pkg of PACKAGES) {
        lines.push(`- ${link('services/#calc', pkg[`name_${locale}`])}: ${pkg.items.map(priceLink).join(', ')}.`);
      }
      section(ru ? 'Этапы работы и частые вопросы' : 'Project stages and frequently asked questions');
      for (const step of workPage.steps) lines.push(`${Number(step.num)}. **${step.title}.** ${step.text}`);
      for (const { q, a } of workPage.faq) {
        lines.push('', `### ${q}`, '', a.replace(/\{([\w-]+)\}/g, (_, slug) => price(slug)));
      }
    }

    section(ru ? 'Проекты OPSMITH и границы измерений' : 'Case studies and what the measurements cover');
    const summaries: Record<string, string> = {
      case_01: ru
        ? 'Платформа из 10 контейнерных сервисов регистрирует машины, распределяет задачи и считает GPU-часы для выставления счетов.'
        : 'Ten containerized services register machines, schedule jobs and meter GPU hours for billing.',
      case_02: ru
        ? 'От команды запуска до готовности нового VPS прошло меньше 60 секунд. В этот замер не входят обнаружение сбоя, запуск приложения и переключение трафика.'
        : 'Provisioning took under 60 seconds from the launch command to a ready VPS. Application startup and traffic cutover came later. This figure does not measure total downtime.',
      case_03: ru
        ? 'Система круглосуточно проверяет десятки устройств на разных площадках и отправляет в Telegram уведомления с уровнем критичности. Часы дежурства инженера и время реакции согласуются отдельно.'
        : 'Automated checks run around the clock for dozens of devices across sites. Telegram alerts include severity. Engineer availability and response times are agreed separately.',
    };
    lines.push(`- ${link('cases/', ru ? 'Все проекты' : 'All projects')}: ${ru ? 'интерактивные примеры расчёта GPU-часов и диагностики сбоев' : 'interactive GPU billing and outage examples'}.`);
    for (const project of casesPage.items) {
      lines.push(`- ${link(casePaths[project.num], project.title)}: ${summaries[project.num]}`);
      if (full) lines.push(`  - ${project.solution}`, `  - ${ru ? 'Технологии' : 'Stack'}: ${project.stack.join(', ')}.`);
    }

    section(ru ? 'Инженерные руководства' : 'Engineering guides');
    lines.push(`- ${link('blog/', ru ? 'Блог OPSMITH' : 'OPSMITH blog')}`, `- ${link('rss.xml', 'RSS')}`);
    for (const post of posts.filter(p => p.id.startsWith(`${locale}/`))) {
      const { title, description, outcome } = post.data;
      lines.push(`- ${link(`blog/${post.id.split('/')[1]}/`, title)}: ${description}`);
      if (full && outcome && outcome !== description) lines.push(`  - ${outcome}`);
    }
    section(ru ? 'Документы' : 'Policies and terms');
    lines.push(`- ${link('offer/', ru ? 'Цены и оферта' : 'Prices and quotation terms')}`,
      `- ${link('privacy/', ru ? 'Обработка персональных данных' : 'Privacy policy')}`,
      `- ${link('terms/', ru ? 'Правила сайта' : 'Website terms')}`);
  }
  lines.push('', '## Optional', '', `- [Sitemap](${new URL('sitemap-index.xml', site)})`, '');
  return new Response(lines.join('\n').replace(/\n{3,}/g, '\n\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
