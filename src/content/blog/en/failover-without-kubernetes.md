---
title: 'Failover without Kubernetes: when k8s is overkill'
titleHtml: 'Failover without Kubernetes: when k8s is <em>overkill</em>'
description: 'What Compose can recover on one VPS, when a standby helps and how to check that data survives a switchover.'
pubDate: 2026-04-19
updatedDate: 2026-12-11
cat: docker
tags: [docker, failover]
minutes: 6
ctaTitle: 'Want to survive <em>a dead server</em>?'
ctaText: "We'll design failover for your budget: from healthcheck-driven restarts to automatic switchover to a standby server."
---

## Set a downtime budget

A 99.9% target allows about 43 minutes of downtime in 30 days. Detection, restoring data, starting the application and switching traffic all count. Time these stages on a test copy before choosing between one machine and a standby. Provisioning can dominate for a static site; reading a large database backup can take longer than provisioning the host.

## Level 1: containers heal themselves

If the process exits, `restart: always` starts the container again. A hung process is harder to spot because the container is still running. The healthcheck detects the hang and autoheal restarts the container once its status changes to unhealthy.

```yaml
services:
  app:
    image: registry.example.com/app:latest
    restart: always
    healthcheck:
      test: ['CMD', 'curl', '-sf', 'http://localhost:8000/health']
      interval: 15s
      retries: 3
      start_period: 30s
  autoheal:
    image: willfarrell/autoheal:latest
    restart: always
    environment: { AUTOHEAL_CONTAINER_LABEL: all }
    volumes: ['/var/run/docker.sock:/var/run/docker.sock']
```

Use the process’s own health to decide when to restart it. Restarting every application will not fix a shared database outage. A separate external check tells you whether a user request succeeds. A controller with Docker socket access has extensive host privileges; account for that when choosing how to restart containers.

## Level 2: a standby server and switchover

To shorten switchover time, prepare a second host in advance: a small standby VPS receiving data every few minutes (restic or rsync), with the stack described by the same compose file. Switchover is an A-record change with a low TTL (60 s) or the provider's floating IP if there is one.

```text
monitor (external) ── catches down ──▶ standby
  1. restore data from the latest backup
  2. docker compose up -d
  3. switch floating IP / DNS (TTL 60)
  4. verify the application and a data write from outside
```

Our [VPS recovery case study](/en/cases/vps-recovery/) covers a different approach: order the replacement after detection. Provisioning takes under a minute from command to ready server; that figure does not measure total downtime.

## Checklist

<div class="checklist">
  <div>Process health and external user requests are checked separately</div>
  <div>restart: always + autoheal: hung things restart themselves</div>
  <div>The stack comes up with one command from git on a clean server</div>
  <div>Data leaves the server every N minutes; restore rehearsed</div>
  <div>DNS TTL is 60 s; switchover documented in a runbook</div>
  <div>Monitoring does not live on the server it watches</div>
</div>
