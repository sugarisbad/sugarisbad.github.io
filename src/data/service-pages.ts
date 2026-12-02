export const servicePages = {
  'ci-cd': {
    item: 'cicd', extra: 'dockerize',
    guide: 'blog/github-actions-cicd/', example: 'cases/vps-recovery/',
    ru: {
      title: 'Настройка CI/CD в GitLab CI или GitHub Actions',
      description: 'Настроим сборку, тесты и доставку приложения из вашего репозитория. До начала работ согласуем, какая проверка блокирует релиз и как вернуть предыдущую версию.',
      scope: 'Покажите, как команда выпускает обновление сегодня: где лежит код, какой командой его собирают и куда выкладывают. Этого достаточно для первой оценки. Перед внедрением согласуем доступ к репозиторию и среде деплоя.',
      result: 'Конфигурация пайплайна остаётся в вашем репозитории. При приёмке запускаем релиз вместе с командой: проверяем, что ошибка теста останавливает доставку и что инженер может повторить согласованный порядок отката.',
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
      result: 'The pipeline configuration stays in your repository. At handover we run a release with your team, check that a failing test blocks deployment and walk an engineer through the agreed rollback procedure.',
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
      answer: 'Проверки могут работать непрерывно. Разовая настройка доставляет сигнал назначенному получателю. Если реагировать должна наша команда, отдельно согласуем часы покрытия, порядок эскалации и время реакции.',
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
      answer: 'Checks can run continuously. A one-off setup delivers alerts to your nominated recipient. If you need our team to respond, we agree separately on coverage hours, escalation and response times.',
      extraLabel: 'Retainer administration',
      guideLabel: 'How to monitor a server with Prometheus and Grafana',
      caseLabel: 'Case: alerting the on-call engineer to hardware failures',
    },
  },
};

export type ServiceSlug = keyof typeof servicePages;
export const servicePaths = () => Object.keys(servicePages).map(slug => ({ params: { slug } }));
