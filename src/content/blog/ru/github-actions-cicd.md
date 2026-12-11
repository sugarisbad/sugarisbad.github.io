---
title: 'Как настроить CI/CD в GitHub Actions: деплой и откат'
description: 'Деплой по пушу в main, секреты, откаты. Один workflow-файл, который можно скопировать — без Jenkins и выделенного CI-сервера.'
pubDate: 2026-05-30
updatedDate: 2026-12-11
cat: cicd
tags: [ci/cd, github actions]
minutes: 6
ctaTitle: 'Настроить CI/CD <em>за вас</em>?'
ctaText: 'Соберём пайплайн под ваш стек: тесты, сборка, деплой по пушу, стейджинг и откаты — с workflow-файлами в вашем репозитории.'
---

## Один файл вместо CI-сервера

Этот workflow запускается при пуше в main. Сначала он собирает тестовое окружение, затем открывает SSH-сессию для выкладки. Если тесты вернули ошибку, шаг деплоя не выполняется. Для примера нужны собственный compose.test.yml и уже подготовленный каталог приложения на сервере.

```yaml
# .github/workflows/deploy.yml
name: Deploy
on:
  push:
    branches: [main]
concurrency: production   # деплои не наслаиваются

permissions:
  contents: read

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Tests
        run: docker compose -f compose.test.yml run --rm tests
      - name: Deploy over SSH
        uses: appleboy/ssh-action@v1
        with:
          host: ${{ secrets.HOST }}
          username: deploy
          key: ${{ secrets.SSH_KEY }}
          script: |
            set -eu
            cd /srv/app
            git fetch origin main
            git checkout --detach "${{ github.sha }}"
            docker compose up -d --build
```

## Секреты: отдельный ключ, минимум прав

В Settings → Secrets кладём три вещи: адрес сервера, приватный SSH-ключ и, если нужно, токен реестра. Ключ — отдельный, сгенерированный только для деплоя, для пользователя без sudo. Отсутствие sudo не ограничивает пользователя с доступом к Docker socket: его права на машине остаются широкими. Храните ключ отдельно и заранее проверьте процедуру отзыва.

```bash
$ ssh-keygen -t ed25519 -f deploy_key -C "gh-actions"
# публичный — на сервер, приватный — в secrets.SSH_KEY
$ ssh-copy-id -i deploy_key.pub deploy@server
```

<div class="practice"><span>ИЗ ПРАКТИКИ</span>Строка <code>concurrency: production</code> — обязательна. Без неё два быстрых пуша подряд запускают два деплоя параллельно, и на сервере они переплетаются в непредсказуемом порядке.</div>

## Откат — это git revert

Для отката сделайте `git revert` и отправьте коммит в репозиторий. Тот же пайплайн развернёт предыдущую версию. Такой откат работает, если сборку образа можно повторить из кода, миграции обратимы, а конфигурация хранится в репозитории.

Если команда хочет передать внедрение, на странице [настройки CI/CD](/services/ci-cd/) указаны цена, сроки и критерии приёмки пайплайна.

<div class="checklist">
  <div>Деплой использует тот же commit SHA, на котором прошли тесты</div>
  <div>Тесты блокируют деплой: упали — выкатки нет</div>
  <div>SSH-ключ деплоя отдельный, у пользователя нет sudo</div>
  <div>concurrency не даёт деплоям наслаиваться</div>
  <div>Откат отрепетирован: git revert + push возвращает прошлую версию</div>
</div>
