---
title: 'OpenDevOps: investigating failures without production access'
description: 'Why OPSMITH built OpenDevOps, how to try CI and Terraform checks in your browser, and where offline mode stops.'
pubDate: 2026-12-26
cat: cicd
tags: [opendevops, ci/cd, kubernetes, terraform]
minutes: 5
ctaTitle: 'Need help with your infrastructure?'
ctaText: 'Tell us about the problem and we can propose a sequence of checks.'
---

**Release update:** [v2.9.0](https://github.com/sugarisbad/OpenDevOps/releases/tag/v2.9.0) is now published. Local diagnostics and the bilingual WASM CLI are available in the release. Hosted-cloud integrations and external runner operations remain previews; live-account tests were deferred. The original publication context follows.

## Why we built OpenDevOps

After a failed release, an engineer might open the CI history, then Kubernetes events, pod status and Helm release history. Finding the cause can take time because those details live in different places. Comparing them helps connect the failure to a symptom and choose the next check.

We built OpenDevOps to collect and analyze this evidence in one tool. It is an open-source project written in Go. The source is on [GitHub](https://github.com/sugarisbad/OpenDevOps), and some features run directly in a browser. The aim is to collect evidence before changing the configuration.

## What you can check in a browser

Open the [OpenDevOps terminal](https://app.opsmith.ru/en/cli/) and type:

```text
help
demo ci
demo terraform
```

The `demo ci` command reads sample GitHub Actions data and shows the failing job and its `helm upgrade` step. The step name alone does not establish a cause, so the next check would involve logs, events or release information.

The `demo terraform` command uses a sample plan. It shows which resources are planned for creation, modification or replacement. You can spot the risk before applying the plan. The demo changes no resources.

## Files and offline limits

The web tool runs Go WebAssembly in your browser tab. It lets you attach prepared local files and run supported analysis commands. It does not give the browser a remote shell, access to your cloud accounts or Kubernetes cluster, and it does not deploy applications.

Do not attach tokens, passwords or unsanitized configuration files containing secrets. A report from a local analysis may still contain sensitive information. For live systems, use the separately installed command-line tool and review the target environment, permissions and commands before running them. Available modes and limitations are documented in the [repository](https://github.com/sugarisbad/OpenDevOps).

## Current release and ongoing development

As of December 26, 2026, the latest published native release is [v2.8.1](https://github.com/sugarisbad/OpenDevOps/releases/tag/v2.8.1). The browser terminal is available separately. New commands from the development branch may be absent from both downloadable binaries and the web build.

We continue development on [develop/agent](https://github.com/sugarisbad/OpenDevOps/tree/develop/agent). The plan includes project context, investigation history, additional diagnostic tools and Russian cloud integrations. Not every integration has been verified: live cloud operations and infrastructure scenarios require separate verification before use.

The [project page](/en/opendevops/) has links to the terminal, source and releases. For application delivery, see our [GitHub Actions guide](/en/blog/github-actions-cicd/).
