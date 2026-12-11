---
title: 'Установка Remnawave на VPS: Docker Compose, HTTPS и подключение ноды'
description: 'Как установить Remnawave Panel на Ubuntu, настроить PostgreSQL и HTTPS через Caddy, подключить Remnawave Node и проверить связь между серверами.'
pubDate: 2026-12-06
updatedDate: 2026-12-11
outcome: 'Панель открывается по HTTPS и видит ноду на втором VPS. Порт управления ноды доступен только с сервера панели.'
cat: docker
tags: [Remnawave, Docker Compose, VPS]
minutes: 7
---

Панель и ноду разместим на разных VPS. На первом сервере Caddy принимает HTTPS и передаёт запросы панели на `127.0.0.1:3000`. PostgreSQL хранит настройки, а Valkey доступен контейнеру панели через Unix-сокет. На втором сервере работает Remnawave Node. Панель сама подключается к порту управления ноды. Это направление соединения важно, когда дойдёт до настройки сетевого экрана.

## Подготовьте VPS и домен

Для панели [разработчики рекомендуют](https://github.com/remnawave/panel/blob/main/docs/install/requirements.md) 4 ядра, 4 ГБ памяти и 20 ГБ диска. Для ноды минимум — 1 ядро и 1 ГБ памяти; дальнейший размер зависит от нагрузки. Ниже используется Ubuntu 24.04 с Docker Engine и плагином Compose на обоих VPS. Если серверы пока пустые, начните с [установки Docker для Ubuntu](https://docs.docker.com/engine/install/ubuntu/). На сервере панели также нужны `curl`, `openssl` и [Caddy как системный сервис](https://caddyserver.com/docs/install#debian-ubuntu-raspbian).

Создайте запись `A` для домена панели с адресом первого VPS. Если у домена есть `AAAA`, проверьте, что она ведёт на тот же сервер по IPv6. В примерах замените `panel.example.com` своим именем.

<div class="article-table" role="region" aria-label="Доступ к портам панели и ноды" tabindex="0">

| Куда | Кому разрешить входящие TCP-соединения |
| --- | --- |
| Сервер панели, 80 и 443 | Из интернета, чтобы Caddy мог получить сертификат и обслуживать HTTPS |
| Оба сервера, порт SSH | С административного IP |
| Нода, порт управления из мастера панели | Только с исходящего IP сервера панели |

</div>

Порты 3000, 3001 и 6767 открывать в сетевом экране провайдера не нужно. На обоих VPS выполните `docker info` и `docker compose version`: первая команда должна получить ответ демона, вторая — показать версию плагина.

## Установите Remnawave Panel через Docker Compose

На сервере панели откройте административную оболочку (`sudo -i`). Для новой установки возьмите [Compose-файл и шаблон окружения из релиза 3.4.11](https://github.com/remnawave/backend/tree/3.4.11). Команды ниже рассчитаны на пустой каталог. На работающей панели не перезаписывайте `.env`: в нём ключ приложения и пароль от существующей базы.

```bash
umask 077
mkdir -m 700 /opt/remnawave && cd /opt/remnawave || exit 1
base=https://raw.githubusercontent.com/remnawave/backend/3.4.11
curl -fsSLo docker-compose.yml "$base/docker-compose-prod.yml"
curl -fsSLo .env "$base/.env.sample"
sed -i 's|image: remnawave/backend:3$|image: remnawave/backend:3.4.11|' docker-compose.yml
```

В исходном Compose-файле указан тег `:3`. Замена на `:3.4.11` фиксирует и образ приложения: повторная загрузка не подтянет другую версию ветки 3.x. Оставьте привязки портов к `127.0.0.1` без изменений.

В `.env` задайте `PANEL_DOMAIN=panel.example.com`, `FRONT_END_DOMAIN=panel.example.com` и `SUB_PUBLIC_DOMAIN=panel.example.com/api/sub`. Во всех трёх строках имя указывается без `https://`. Один раз, **до первого запуска PostgreSQL**, сгенерируйте секреты:

```bash
pw=$(openssl rand -hex 24)
sed -i \
  -e "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=$pw/" \
  -e "s|^DATABASE_URL=.*|DATABASE_URL=\"postgresql://postgres:$pw@remnawave-db:5432/postgres\"|" \
  -e "s/^APP_SECRET=.*/APP_SECRET=$(openssl rand -hex 64)/" \
  -e "s/^METRICS_PASS=.*/METRICS_PASS=$(openssl rand -hex 32)/" \
  -e "s/^WEBHOOK_SECRET_HEADER=.*/WEBHOOK_SECRET_HEADER=$(openssl rand -hex 32)/" .env
unset pw
docker compose config --quiet && docker compose up -d --wait
docker compose ps
curl -fsS http://127.0.0.1:3001/health
```

У трёх сервисов в `docker compose ps` должен появиться статус `healthy`. Если панель не стартует, посмотрите `docker compose logs --tail=80 remnawave`. При ошибке входа в PostgreSQL проверьте пароль в **обоих** полях `.env`. Переменная `POSTGRES_PASSWORD` задаёт пароль при создании базы; редактирование файла не меняет пароль роли в уже заполненном томе.

## Настройте HTTPS через Caddy

Добавьте блок в `/etc/caddy/Caddyfile` на сервере панели. Вместо `203.0.113.10` подставьте внешний IP своего рабочего места. Здесь весь домен предназначен для администратора: с других адресов Caddy вернёт `403`, в том числе при попытке открыть форму первого входа.

```text
panel.example.com {
    @admin remote_ip 203.0.113.10
    handle @admin {
        reverse_proxy 127.0.0.1:3000
    }
    handle {
        respond 403
    }
}
```

```bash
caddy validate --config /etc/caddy/Caddyfile && systemctl reload caddy
```

С разрешённого адреса откройте `https://panel.example.com` и создайте первого администратора. Этот пример предполагает, что браузер подключается прямо к Caddy. Если вместо формы видите `403`, проверьте, с какого адреса пришло соединение, в том числе по IPv6. Если видите `502`, запрос до Caddy дошёл: проверьте состояние контейнера панели и привязку порта 3000. Проблемы с выпуском сертификата видны в `journalctl -u caddy -n 80`.

## Подключите Remnawave Node на втором VPS

1. В панели откройте **Nodes → Management → +**. Введите адрес второго VPS, доступный с первого, и выберите свободный **Node Port**. Разрешите вход на этот порт только с адреса панели.
2. Нажмите **Copy docker-compose.yml**. На втором VPS из административной оболочки создайте каталог `install -d -m 700 /opt/remnanode`. Сохраните скопированный файл как `/opt/remnanode/docker-compose.yml` с правами `600`: панель включила в него ключ ноды.
3. Запустите ноду:

   ```bash
   cd /opt/remnanode
   docker compose config --quiet && docker compose up -d
   docker compose ps
   docker compose logs --tail=50
   ```

4. Вернитесь к карточке ноды: **Next → Config Profile → Create**. Выберите профиль для этой ноды и убедитесь, что панель показывает соединение с ней. Если контейнер запущен, а связи нет, сверьте адрес и порт в карточке с конфигурацией на втором VPS. При тайм-ауте проверьте, пропускает ли сетевой экран фактический исходящий IP первого сервера.

## Как отличить отказ панели от потери связи с нодой

Открытая форма входа подтверждает работу DNS, TLS и веб-интерфейса с вашего адреса. Она ничего не говорит о связи между серверами. После входа проверьте состояние ноды в панели и время последнего обмена. Сопоставьте его с журналом ноды за тот же интервал. Не публикуйте журналы целиком: в них могут оказаться имена узлов и служебные значения.

При передаче стенда запишите отдельно, кто управляет доменом панели, где лежит резервная копия базы и как восстановить конфигурацию ноды на новой машине. Проверка входа и проверка связи должны повторяться после восстановления, а не только после первой установки.

## Что сохранить перед обновлением

На сервере панели сделайте дамп PostgreSQL. Пользователь и имя базы в этой команде соответствуют настройке выше:

```bash
cd /opt/remnawave
umask 077
docker compose exec -T remnawave-db pg_dump -U postgres -d postgres -Fc \
  > "remnawave-$(date -u +%Y%m%dT%H%M%SZ).dump"
```

Проверьте код завершения `pg_dump`. Вместе с дампом сохраните `.env`, оба Compose-файла и Caddyfile в зашифрованной копии за пределами VPS. Перед сменой версии [проверьте восстановление](/blog/backups-321-restic/) в отдельной базе. Том PostgreSQL переживёт пересоздание контейнера, но исчезнет вместе с диском сервера.
