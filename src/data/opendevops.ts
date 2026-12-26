import { localeUrl, type Locale } from '../i18n';

const tools = {
  cli: { path: 'cli/', ru: 'CLI в браузере', en: 'Browser CLI' },
  builder: { path: '', ru: 'Конструктор Kubernetes и K3s', en: 'Kubernetes and K3s builder' },
  ci: { path: 'github-actions/', ru: 'Проверить сборку GitHub Actions', en: 'Check a GitHub Actions run' },
  cluster: { path: 'kubernetes-helm/', ru: 'Проверить деплой Kubernetes и Helm', en: 'Check a Kubernetes and Helm deployment' },
  plan: { path: 'terraform/', ru: 'Сравнить планы Terraform и OpenTofu', en: 'Compare Terraform and OpenTofu plans' },
};

const related: Record<string, keyof typeof tools> = {
  kubernetes: 'builder', 'kubernetes-migration': 'builder', 'cloud-costs': 'builder',
  'kubernetes-audit': 'cluster', gitops: 'cluster', 'ci-cd': 'ci', 'infrastructure-as-code': 'plan',
  'github-actions-cicd': 'ci', 'kubernetes-project-brief': 'builder',
};

export function appUrl(locale: Locale, tool: keyof typeof tools = 'builder') {
  return `https://app.opsmith.ru${localeUrl(locale, tools[tool].path)}`;
}

export function relatedTool(locale: Locale, slug: string) {
  const tool = related[slug];
  return tool && { href: appUrl(locale, tool), label: tools[tool][locale] };
}
