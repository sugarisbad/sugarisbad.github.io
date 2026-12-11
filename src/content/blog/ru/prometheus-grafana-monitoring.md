---
title: 'Настройка Prometheus и Grafana для мониторинга сервера'
description: 'Метрики, дашборд и алерты в Telegram — без SaaS-подписок и лишних агентов. Один compose-файл, три сервиса, и вы узнаёте о проблеме раньше клиентов.'
pubDate: 2026-06-28
updatedDate: 2026-12-11
cat: monitoring
tags: [мониторинг, prometheus]
minutes: 8
ctaTitle: 'Хотите мониторинг <em>под ключ</em>?'
ctaText: 'Настроим Prometheus и Grafana, отправим тестовый алерт в ваш Telegram и передадим дашборды и правила. Ориентир по прайсу: 2–4 дня.'
---

## Три сервиса, ноль подписок

Node Exporter читает метрики хоста, Prometheus опрашивает экспортёр, Grafana показывает значения и отправляет уведомления. В примере они работают на одном сервере. Если выключится весь VPS, вместе с ним замолчит и этот мониторинг. Для такого события нужна проверка с другой площадки.

```yaml
services:
  node-exporter:
    image: prom/node-exporter:v1.8.2
    pid: host
    volumes: ['/:/host:ro,rslave']
    command: ['--path.rootfs=/host']
    ports: ['127.0.0.1:9100:9100']
  prometheus:
    image: prom/prometheus:v2.53.0
    volumes:
      - ./prometheus.yml:/etc/prometheus/prometheus.yml:ro
      - prom-data:/prometheus
    ports: ['127.0.0.1:9090:9090']
  grafana:
    image: grafana/grafana:11.1.0
    volumes: ['graf-data:/var/lib/grafana']
    ports: ['127.0.0.1:3000:3000']
volumes: { prom-data: {}, graf-data: {} }
```

Все порты — только на 127.0.0.1: наружу мониторинг не смотрит, в Grafana ходим через SSH-туннель или reverse-proxy с авторизацией.

## Что собирать и что рисовать

В prometheus.yml достаточно одного job на node_exporter c интервалом 15 секунд. Для дашборда не собирайте свой — импортируйте готовый Node Exporter Full (ID `1860` в каталоге Grafana): диск, память, CPU, сеть и load уже разложены по панелям.

```yaml
# prometheus.yml
scrape_configs:
  - job_name: node
    scrape_interval: 15s
    static_configs:
      - targets: ['node-exporter:9100']
```

Для проверки откройте в Grafana источник Prometheus. В этой сети Compose его адрес `http://prometheus:9090`. Адрес `localhost` из контейнера Grafana ведёт обратно в Grafana. Сначала убедитесь, что `up{job="node"}` показывает 1, и только потом разбирайте пустой график.

## Алерты в Telegram

Чтобы дежурному не приходилось следить за дашбордом, отправляйте алерты в Telegram. В Grafana 9 и новее для этого есть встроенный контакт Telegram: укажите токен бота и chat_id. Отдельный Alertmanager для такой настройки не нужен.

Три правила, которые закрывают большинство инцидентов:

```text
диск: node_filesystem_avail_bytes{mountpoint="/"} 
      / node_filesystem_size_bytes < 0.15  (10 минут)
память: node_memory_MemAvailable_bytes 
      / node_memory_MemTotal_bytes < 0.10  (10 минут)
сервер молчит: up == 0                     (2 минуты)
```

Правило `up == 0` срабатывает, когда Prometheus не может получить метрики с цели. Проверьте и сам сервер, и доступность экспортера: по одному этому сигналу причину сбоя не определить.

## Чек-лист

Если алерты нужны команде, заранее определите, кому приходит сигнал и кто на него отвечает. На странице [настройки мониторинга](/services/monitoring/) разобраны цена внедрения и отличие от регулярного сопровождения.

<div class="checklist">
  <div>node_exporter, Prometheus и Grafana подняты из compose-файла в git</div>
  <div>Порты мониторинга закрыты снаружи, доступ — туннель или proxy с auth</div>
  <div>Дашборд Node Exporter Full импортирован и показывает живые данные</div>
  <div>Алерты на диск, память и up == 0 приходят в Telegram</div>
  <div>Тестовый алерт отправлен и получен (кнопка Test в контакт-поинте)</div>
  <div>Retention в Prometheus задан осознанно (15 дней хватает почти всем)</div>
</div>
