---
title: 'Buying Kubernetes setup: when to provision a cluster and when to audit one'
description: 'Scope Kubernetes deployment, migration and on-call support separately. Use a rollout, rollback and an agreed node-loss test to accept the project.'
outcome: 'Distinguish cluster provisioning from application migration and agree on a handover test before work starts.'
pubDate: 2026-12-11
cat: docker
tags: [Kubernetes, k3s, audit]
minutes: 4
---

A team can have a running Kubernetes cluster and still lack a reliable way to ship a release. Another team can deploy reliably but lose its website whenever one worker stops. Release engineering may solve the first problem. The second deserves an availability investigation. Reinstalling Kubernetes is not a useful default for either.

## Describe the workload or the incident

For a new cluster, list the components that serve users, the background jobs, where state lives and who releases changes. Describe what must happen during maintenance. “A customer can complete payment while we update a worker” is something an engineer can design and test.

For an existing installation, bring one incident you want explained. When did the rollout stall? Were the new pods ready? Was there capacity to place a replacement? A timeline and anonymised description are enough to start scoping an audit. The deliverable should be findings with priorities; a rebuild without a diagnosis can reproduce the fault.

## Split the estimate into decisions

<div class="article-table" role="region" aria-label="Project scope and questions for the supplier" tabindex="0">

| Work | Ask the supplier |
|---|---|
| Cluster and nodes | Who operates the control plane, upgrades the cluster and pays for hosts? |
| Application migration | Who supplies images, manifests, secrets and the route for user traffic? |
| Data | Where does the database live, who backs it up and who tests a restore? |
| Operations | Who receives an alert, and can that person restore the last working release? |

</div>

Our [Kubernetes service page](/en/services/kubernetes/) gives separate prices for setting up a cluster and auditing an existing one. Both cover engineering work. Obtain the recurring node and storage costs from the infrastructure provider. Quote application migration and GitOps after reviewing the repositories and environments.

## Two replicas do not prove availability

If both replicas run on the same worker, losing it affects both. Even with separate workers, does the Service have a ready endpoint? Is there room for the replacement? Is the database available? Pod readiness, a successful user request and a durable database write need different checks.

The [Kubernetes probe documentation](https://kubernetes.io/docs/concepts/configuration/liveness-readiness-startup-probes/) explains how a process can be alive without being ready for traffic. Agree with the developer on what “ready” means for this application. A responsive process might still be unable to accept an order.

## Rehearse the handover

Deploy a test application from a repository your team controls. Observe an external request during the rollout, then follow the instructions to restore the previous version. If node loss is in scope, rehearse it in an agreed test environment. Record the first failed external request, the first successful response and what happened to the data. The timestamp of a new pod is not a substitute for those observations.

For a single site with a modest downtime budget, compare a cluster with provisioning a replacement VPS. Our [website recovery case](/en/cases/vps-recovery/) explains exactly which step took under a minute and which recovery times that measurement does not cover.
