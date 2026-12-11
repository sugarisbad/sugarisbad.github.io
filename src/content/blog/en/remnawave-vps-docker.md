---
title: 'Install Remnawave on a VPS with Docker Compose, HTTPS and a separate node'
description: 'Set up Remnawave Panel on Ubuntu, configure PostgreSQL and HTTPS with Caddy, then connect a Remnawave Node and check the connection between the two servers.'
pubDate: 2026-12-06
updatedDate: 2026-12-11
outcome: 'The panel opens over HTTPS and connects to the node on a second VPS. Only the panel server can reach the node’s management port.'
cat: docker
tags: [Remnawave, Docker Compose, VPS]
minutes: 7
---

Use one VPS for Remnawave Panel and another for Remnawave Node. On the first server, Caddy accepts HTTPS requests and forwards them to the panel at `127.0.0.1:3000`. PostgreSQL holds the configuration, and the panel reaches Valkey over a Unix socket. The panel initiates connections to the management port on the second server. That last detail determines which IP address belongs in the node’s firewall rule.

## Prepare the servers and DNS

For the panel, the [project recommends](https://github.com/remnawave/panel/blob/main/docs/install/requirements.md) four CPU cores, 4 GB of RAM and 20 GB of disk. The node starts at one core and 1 GB of RAM; size it for the workload once you have measurements. This guide uses Ubuntu 24.04 with Docker Engine and the Compose plugin on both machines. If you have fresh servers, follow the [Docker installation instructions for Ubuntu](https://docs.docker.com/engine/install/ubuntu/). On the panel host you’ll also need `curl`, `openssl` and [Caddy installed as a system service](https://caddyserver.com/docs/install#debian-ubuntu-raspbian).

Point the panel domain’s `A` record at the first VPS. If you publish an `AAAA` record, make sure its IPv6 address reaches the same machine. Replace `panel.example.com` throughout with your domain.

<div class="article-table" role="region" aria-label="Panel and node port access" tabindex="0">

| Destination | Allow inbound TCP from |
| --- | --- |
| Panel host, ports 80 and 443 | The internet, so Caddy can obtain a certificate and serve HTTPS |
| SSH port on either host | Your administration IP |
| Node management port chosen in the panel | The panel server’s outbound IP only |

</div>

Leave ports 3000, 3001 and 6767 closed in the provider firewall. On each VPS, run `docker info` to check the daemon is reachable and `docker compose version` to check the plugin is installed.

## Install Remnawave Panel with Docker Compose

Open a root shell (`sudo -i`) on the panel host. For a new installation, use the [Compose file and environment template from release 3.4.11](https://github.com/remnawave/backend/tree/3.4.11). Start in a new directory. An existing panel’s `.env` contains its application secret and database credentials; keep that file if you’re updating a running system.

```bash
umask 077
mkdir -m 700 /opt/remnawave && cd /opt/remnawave || exit 1
base=https://raw.githubusercontent.com/remnawave/backend/3.4.11
curl -fsSLo docker-compose.yml "$base/docker-compose-prod.yml"
curl -fsSLo .env "$base/.env.sample"
sed -i 's|image: remnawave/backend:3$|image: remnawave/backend:3.4.11|' docker-compose.yml
```

The release’s Compose file uses the `:3` image tag. Pinning it to `:3.4.11` means a later pull won’t silently install a different 3.x release. Keep the published ports bound to `127.0.0.1`.

In `.env`, set `PANEL_DOMAIN=panel.example.com`, `FRONT_END_DOMAIN=panel.example.com` and `SUB_PUBLIC_DOMAIN=panel.example.com/api/sub`. Omit `https://` in all three values. Generate credentials once, **before starting PostgreSQL for the first time**:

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

All three services should show `healthy` in `docker compose ps`. If the panel fails to start, run `docker compose logs --tail=80 remnawave`. For a PostgreSQL authentication error, check **both** password fields in `.env`. PostgreSQL reads `POSTGRES_PASSWORD` when it initializes the database. Editing the file later won’t change the role’s password in an existing volume.

## Serve the panel over HTTPS with Caddy

Add this block to `/etc/caddy/Caddyfile` on the panel host. Replace `203.0.113.10` with your workstation’s public IP. This hostname is for administration: requests from other addresses receive a `403`, including requests for the first-run registration screen.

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

From the allowed address, open `https://panel.example.com` and create the first administrator. This setup assumes the browser connects directly to Caddy. A `403` means you should check the source address, including IPv6. A `502` means the request reached Caddy: check the panel container and its port 3000 binding. For certificate errors, read `journalctl -u caddy -n 80`.

## Connect Remnawave Node on the second VPS

1. In the panel, open **Nodes → Management → +**. Enter an address the panel can reach on the second VPS and choose an unused **Node Port**. Allow connections to that port only from the panel’s IP.
2. Select **Copy docker-compose.yml**. In a root shell on the second VPS, run `install -d -m 700 /opt/remnanode`. Save the copied file as `/opt/remnanode/docker-compose.yml` with mode `600`. It contains the key the panel generated for this node.
3. Start the node:

   ```bash
   cd /opt/remnanode
   docker compose config --quiet && docker compose up -d
   docker compose ps
   docker compose logs --tail=50
   ```

4. Back in the node dialog, select **Next**, choose the **Config Profile** for this node and click **Create**. Check that the panel shows a connection. If the container is running but the node stays offline, compare the address and port in the panel with the configuration on the second VPS. For a timeout, check the firewall allows the first server’s actual outbound IP.

## Back up the panel before an upgrade

Run the dump on the panel host. The database name and role below match the installation above:

```bash
cd /opt/remnawave
umask 077
docker compose exec -T remnawave-db pg_dump -U postgres -d postgres -Fc \
  > "remnawave-$(date -u +%Y%m%dT%H%M%SZ).dump"
```

Check that `pg_dump` exited successfully. Keep the dump, `.env`, both Compose files and the Caddyfile in an encrypted backup off the VPS. Before changing versions, [test the restore](/en/blog/backups-321-restic/) in a separate database. The PostgreSQL volume survives a container replacement, but it won’t survive losing the host’s disk.

## Distinguish a panel outage from a node outage

A working login page confirms DNS, TLS and the web interface from your address. It says nothing about connectivity between the two servers. After signing in, check the node status and last contact time in the panel. Compare that time with the node log for the same interval. Avoid sharing complete logs: they can contain internal names and service values.

At handover record who controls the panel domain, where the database backup lives and how to restore the node configuration on a replacement host. Repeat both the login check and the connection check after a restore as well as after installation.
