---
title: 'Ordering VPS setup for a website: scope, price and handover checks'
description: 'What to put in a VPS setup brief, how to distinguish provisioning from migration, and how to test a domain, application and restart before handover.'
outcome: 'Prepare a supplier brief and test the result using your own account and an actual user journey.'
pubDate: 2026-12-11
cat: vps
tags: [VPS, Linux, handover]
minutes: 4
---

“Set up our VPS” might mean handing a developer an empty Linux server tomorrow. It might also mean moving a live shop, including orders and uploaded files, overnight. In the second job, being able to log in over SSH tells you little about whether the move is complete.

## Describe what needs to run

Include the operating system, application, runtime version and domain. A brief for a new service could read: “We need Debian for a Docker API. Our team supplies the image. The API must be available over HTTPS and come back after a reboot.” There is no reason to include passwords in an estimate request.

For a migration, include file and database sizes, the acceptable cutover window and who controls DNS. List everything that writes data, including background workers and payment callbacks. A storefront can show a maintenance page while a worker is still changing the old database. That detail affects the migration plan.

## Read the price by deliverable

The [VPS setup page](/en/services/vps/) lists the starting engineering price and typical duration. For base setup, check that the owner can sign in with their key, only the agreed network ports are exposed, and the update settings match the brief.

Ask for separate lines for domain and HTTPS configuration, data migration, application deployment and automatic backups. For instance, a certificate copied from the old server can work today while renewal is still configured on the machine you plan to retire. Find out where the next renewal will run. Compare deliverables rather than installed package counts.

## Plan the write cutoff

<figure class="guide-diagram cutover-map">
<figcaption>Example: DNS is changing, but there is only one writable database</figcaption>
<dl>
<div><dt>Old address still cached</dt><dd>The old VPS forwards the request to the new one</dd></div>
<div><dt>Updated DNS record</dt><dd>The request goes straight to the new VPS</dd></div>
</dl>
<p><b>New VPS → production database</b>Workers on the old host are stopped. Both traffic routes write orders through the new application.</p>
</figure>

Test the new instance before pointing public DNS at it. Use the intended hostname for HTTPS: a request to a bare IP may reach the wrong virtual host. Agree when the old side stops accepting writes, when the last copy runs and who changes the record.

Lowering DNS TTL only helps once previously cached records expire. During the transition, both addresses can receive requests. Decide which database can accept writes during that interval. Changing DNS back is easy compared with merging two independently updated order histories.

## Accept the work independently

1. Start a fresh SSH session using your own key. Verify that the owner can also reach the provider’s console.
2. Complete an application journey: open the domain, submit a test form and find the resulting record. HTTP 200 alone does not test a write.
3. Reboot during an agreed window and repeat the journey. This catches processes that an engineer launched manually but never configured to start.
4. If backups were ordered, restore a file or database outside the live directory. Record where to find the key and instructions after losing the original VPS.

A new server with no migration does not need a write cutoff. If your own team is doing the provisioning, use the [Docker VPS setup guide](/en/blog/vps-docker-setup/) for the implementation and keep the above checks for handover.
