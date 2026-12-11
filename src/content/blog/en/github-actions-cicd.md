---
title: 'CI/CD for a small team: GitHub Actions without the pain'
titleHtml: 'CI/CD for a small team: GitHub Actions <em>without the pain</em>'
description: 'Deploy on push to main, secrets, rollbacks. One workflow file you can copy — no Jenkins, no dedicated CI server.'
pubDate: 2026-05-30
updatedDate: 2026-12-11
cat: cicd
tags: [ci/cd, github actions]
minutes: 6
ctaTitle: 'Want CI/CD <em>set up for you</em>?'
ctaText: "We'll build a pipeline for your stack: tests, builds, deploy on push, staging and rollbacks — with workflow files in your repository."
---

## One file instead of a CI server

This workflow runs on pushes to main. It runs the test environment first and only opens the deployment SSH session if tests pass. Supply your own compose.test.yml and prepare the application directory on the server beforehand.

```yaml
# .github/workflows/deploy.yml
name: Deploy
on:
  push:
    branches: [main]
concurrency: production   # deploys don't overlap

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

## Secrets: a dedicated key with minimal rights

In Settings → Secrets you put three things: the server address, a private SSH key and, if needed, a registry token. The key is a dedicated one generated only for deploys, for a user without sudo. A user with Docker socket access still has extensive host privileges even without sudo. Keep the key separate and verify how to revoke it.

```bash
$ ssh-keygen -t ed25519 -f deploy_key -C "gh-actions"
# public key goes to the server, private into secrets.SSH_KEY
$ ssh-copy-id -i deploy_key.pub deploy@server
```

<div class="practice"><span>FROM PRACTICE</span>The <code>concurrency: production</code> line is mandatory. Without it two quick pushes start two deploys in parallel, and they interleave on the server in unpredictable order.</div>

## A rollback is a git revert

To roll back, run `git revert` and push the commit. The same pipeline deploys the previous version. For this to work, you need to be able to rebuild the image from source, reverse the migrations and recover the configuration from the repository.

For a team that wants help implementing this, our [CI/CD setup service](/en/services/ci-cd/) lists the scope, estimated price and handover checks.

<div class="checklist">
  <div>Deploy the same commit SHA that passed the tests</div>
  <div>Tests gate the deploy: if they fail, nothing ships</div>
  <div>The deploy SSH key is dedicated; its user has no sudo</div>
  <div>concurrency keeps deploys from overlapping</div>
  <div>Rollback rehearsed: git revert + push brings back the previous version</div>
</div>
