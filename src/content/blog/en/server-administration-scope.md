---
title: 'Buying server administration: how to compare quotes and accept the work'
description: 'Define Linux maintenance, on-call coverage and restore tests before signing a support agreement. Includes a sample month for comparing quotes.'
outcome: 'Compare support offers against the same incident, update and restore exercise.'
pubDate: 2026-12-11
cat: vps
tags: [Linux, maintenance, pricing]
minutes: 4
---

It is Friday evening and the database disk is almost full. Monitoring posts an alert. Who reads it at that hour? Can the engineer buy more storage without approval? Who checks that the shop is accepting orders again? The answers tell you more about a server administration contract than a line item called “technical support”.

## Separate setup from recurring work

Provisioning a VPS has a finish line. You can sign in with your key, the application responds, and your team has the configuration. Maintenance keeps coming back: packages change, certificates expire and yesterday’s disk allocation may no longer be sufficient. Someone needs to notice, schedule the change and check the application afterwards.

Give the supplier a short inventory. Two machines might serve one application, with a stateless frontend on one and the only copy of the orders database on the other. A frontend restart might require little more than a notice. The database may need a maintenance window and a tested restore procedure. Counting hosts alone hides that difference.

## Put acceptance criteria in the quote

<div class="article-table" role="region" aria-label="Work scope and acceptance checks" tabindex="0">

| Item | Agree before purchase | Evidence to ask for |
|---|---|---|
| Linux updates | Who approves reboots and incompatible packages? | Change record and an application check after the update |
| Monitoring | Which signals are urgent and who receives them after hours? | A test alert reaches someone who can explain the next action |
| Backups | What is copied, who holds the key and who pays for storage? | A database opened in an isolated environment after a restore |
| Incident response | Coverage hours, acknowledgement target and included effort | Incident opened, actions taken and outcome recorded |

</div>

An hour to acknowledge an incident is different from an hour to restore service. An engineer might respond immediately and still have to wait for the hosting provider to replace a failed disk. Agree on who contacts the provider and who updates the application owner.

## Price the same month twice

Ask both suppliers to price one illustrative month: a planned update, a restore exercise and a two-hour incident on a Sunday. One may include those hours, another may charge a weekend rate, and a third may cover weekdays only. The lowest monthly fee does not tell you which of those services you are buying. [Our administration rate](/en/services/#price-subscription) is a starting point; agree on coverage and extra hours in the written quote.

## Review the first month

Choose an entry in the change log and ask what prompted it and how the application was checked afterwards. Compare the most recent successful backup with the most recent successful restore. Those dates answer different questions. The [restic guide](/en/blog/backups-321-restic/) describes a rehearsal.

Finally, try the handover from your side. Your organisation should own the domain and hosting account. The supplier should have separate access. You should be able to find the instructions without signing into a contractor’s personal account. At that point you know both who takes the next incident and how to verify the work.
