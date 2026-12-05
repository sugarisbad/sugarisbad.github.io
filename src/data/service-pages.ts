export const servicePages = {
  'ci-cd': {
    item: 'cicd', extra: 'dockerize',
    guide: 'blog/github-actions-cicd/', example: 'cases/vps-recovery/',
    ru: {
      title: 'Настройка CI/CD в GitLab CI или GitHub Actions',
      description: 'Настроим сборку, тесты и доставку приложения из вашего репозитория. До начала работ согласуем, какая проверка блокирует релиз и как вернуть предыдущую версию.',
      scope: 'Покажите, как команда выпускает обновление сегодня: где лежит код, какой командой его собирают и куда выкладывают. Этого достаточно для первой оценки. Перед внедрением согласуем доступ к репозиторию и среде деплоя.',
      result: 'Конфигурация пайплайна остаётся в вашем репозитории. На сдаче запускаем релиз вместе с вашей командой. Проверяем две вещи: при упавшем тесте версия не попадает в продакшен, а инженер может вернуть предыдущую версию по инструкции.',
      question: 'Входит ли Docker в цену CI/CD?',
      answer: 'Если приложение уже собирается в образ, пайплайн может использовать готовую сборку. Подготовка Dockerfile — отдельная позиция в прайсе. Стейджинг и число окружений согласуем до оценки.',
      extraLabel: 'Контейнеризация приложения',
      guideLabel: 'Как устроен пайплайн GitHub Actions',
      caseLabel: 'Смежный кейс: развёртывание сайта на новом VPS',
    },
    en: {
      title: 'CI/CD setup with GitLab CI or GitHub Actions',
      description: 'Build, test and deploy your application from your repository. We agree on release checks and a rollback procedure before configuring the pipeline.',
      scope: 'Show us how you ship one release today: the repository, build command and deployment target. That is enough for a first estimate. We agree on repository and environment access before implementation.',
      result: 'You keep the pipeline configuration in your repository. At handover we run a release together. We check that a failed test stops the release, then walk one of your engineers through restoring the previous version.',
      question: 'Does the CI/CD price include Docker?',
      answer: 'If the application already builds a container image, the pipeline can use that build. Writing a Dockerfile is a separate line item. We agree on staging and the number of target environments before quoting.',
      extraLabel: 'Application containerization',
      guideLabel: 'How a GitHub Actions pipeline works',
      caseLabel: 'Related case: provisioning a replacement VPS',
    },
  },
  monitoring: {
    item: 'monitoring', extra: 'subscription',
    guide: 'blog/prometheus-grafana-monitoring/', example: 'cases/#case_03',
    ru: {
      title: 'Настройка мониторинга серверов и алертов в Telegram',
      description: 'Настроим сбор метрик и дашборды Grafana для вашей команды. Когда проверка выявит сбой, дежурный увидит в Telegram, какой сервис затронут и что проверить первым.',
      scope: 'Начинаем со списка серверов, сервисов и ответственных. Выбираем сигналы, которые требуют действия: например, недоступность API для клиента или нехватку дискового пространства. Для каждого согласуем порог и получателя.',
      result: 'При приёмке вызываем тестовое событие и проверяем путь от метрики до сообщения. Пример уведомления: «API недоступен · production · проверить состояние приложения». Команде передаём дашборд, правила оповещений и порядок проверки.',
      question: 'Означает ли мониторинг 24/7 круглосуточное дежурство инженера?',
      answer: 'Проверки работают по расписанию и могут идти круглосуточно. При разовой настройке мы направляем уведомления вашему дежурному. Если на сбои должны отвечать наши инженеры, отдельно согласуем часы дежурства, время ответа и кого подключать, если проблему не удаётся решить.',
      extraLabel: 'Абонентское администрирование',
      guideLabel: 'Как собрать мониторинг на Prometheus и Grafana',
      caseLabel: 'Кейс: как дежурный узнаёт о сбое оборудования',
    },
    en: {
      title: 'Server monitoring setup with Grafana and Telegram alerts',
      description: 'Give your team server metrics and Grafana dashboards. When a check fails, the on-call engineer sees which service is affected and what to check first.',
      scope: 'Start with an inventory of servers, services and owners. Pick signals that need someone to act, such as a customer-facing API going offline or a disk filling up. Agree on a threshold and recipient for each alert.',
      result: 'At handover we trigger a test event and follow it from the metric to the message. Example alert: “API unavailable · production · check application health.” Your team gets the dashboard, alert rules and instructions for the first check.',
      question: 'Does 24/7 monitoring include an engineer on call?',
      answer: 'The checks can run around the clock. With a one-off setup, alerts go to the person you choose. If you want our engineers on call, we agree separately on hours, response times and who takes over when an incident needs more help.',
      extraLabel: 'Retainer administration',
      guideLabel: 'How to monitor a server with Prometheus and Grafana',
      caseLabel: 'Case: alerting the on-call engineer to hardware failures',
    },
  },
};

export type ServiceSlug = keyof typeof servicePages;
export const servicePaths = () => Object.keys(servicePages).map(slug => ({ params: { slug } }));
