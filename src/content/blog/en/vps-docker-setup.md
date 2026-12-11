---
title: 'Setting up a VPS for Docker: from cloud-init to production'
titleHtml: 'Setting up a VPS for Docker: from cloud-init <em>to production</em>'
description: 'Step by step to a server you can be proud of: users and SSH keys via cloud-init, Docker with sane logging, firewall and unattended upgrades. All reproducible, as code.'
pubDate: 2026-07-12
updatedDate: 2026-12-11
cat: vps
tags: [vps, docker]
minutes: 9
ctaTitle: 'No time to do it <em>yourself</em>?'
ctaText: "We’ll set up a Docker-ready VPS and hand over the cloud-init configuration. The calculator below shows the current setup price."
---

## Why cloud-init when you have hands

To avoid repeating the same SSH setup on a second VPS, put the users, keys and package list in a cloud-init file. Major providers accept it in the “user data” field when you create the server. The VPS applies the file on first boot. Keep it for the next rebuild, even if that’s a year away.

The minimal config: a dedicated `deploy` user with a key instead of a password, root login disabled, fresh packages.

```yaml
#cloud-config
users:
  - name: deploy
    groups: [sudo, docker]
    ssh_authorized_keys:
      - ssh-ed25519 AAAA… you@laptop
    sudo: ALL=(ALL) NOPASSWD:ALL
ssh_pwauth: false
disable_root: true
package_update: true
package_upgrade: true
```

## Docker: the official repo and log limits

Install Docker from the official repository, not from distro packages — those lag six months behind. And cap the logs immediately: a container writing to stdout with no limit will eat the whole disk in a couple of months. It is the single most common cause of "the server suddenly died" we get called about.

```json
// /etc/docker/daemon.json
{
  "log-driver": "json-file",
  "log-opts": { "max-size": "10m", "max-file": "3" }
}
```

<div class="practice"><span>FROM PRACTICE</span>After rewriting daemon.json you need <code>systemctl restart docker</code> — already-running containers keep the old log driver until they are recreated.</div>

## Firewall: three ports, no more

Only 22, 80 and 443 face the internet. Everything else — databases, metrics, admin panels — is reached over an SSH tunnel or VPN. The important nuance: Docker writes rules straight into iptables bypassing ufw, so a port published with `-p 5432:5432` is open to the whole internet no matter what ufw says. Publish ports on 127.0.0.1 only.

```bash
$ ufw default deny incoming
$ ufw allow 22/tcp comment 'ssh'
$ ufw allow 80,443/tcp comment 'web'
$ ufw enable
# expose service ports on loopback only:
ports: ["127.0.0.1:5432:5432"]
```

## Pre-production checklist

The server is ready when you can answer "yes" to every item — and point to where it lives in code:

<div class="checklist">
  <div>SSH key login only, root login disabled</div>
  <div>Docker from the official repo, logs capped (10m × 3)</div>
  <div>ufw: only 22, 80, 443 exposed; service ports on 127.0.0.1</div>
  <div>unattended-upgrades enabled for security updates</div>
  <div>compose files and cloud-init live in a git repository</div>
  <div>Backups configured and restored at least once</div>
</div>

## Rehearse provisioning on a second VPS

Provision a temporary machine with the same OS and the same cloud-init file, using your own public key. Wait for first boot to finish, open a fresh SSH session, check the Docker version and start a test container. Leave production DNS alone. A clean run reveals manual steps that exist only in the original host’s shell history.

For a supplier handover, ask for the configuration and try this from the owner’s account. Agree on who restores the database and uploaded files: cloud-init reproduces the environment, not those records. See the [VPS handover guide](/en/blog/vps-setup-quote/).
