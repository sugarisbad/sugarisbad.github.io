---
title: 'Backups that actually restore: 3-2-1 in practice'
titleHtml: 'Backups that actually <em>restore</em>: 3-2-1 in practice'
description: "restic + S3-compatible storage, restore checks on cron, and an alert if a backup goes silent. A backup nobody has tested is a lottery ticket."
pubDate: 2026-05-11
updatedDate: 2026-12-11
cat: vps
tags: [vps, backups]
minutes: 7
ctaTitle: 'Backups <em>under watch</em>?'
ctaText: "We'll set up restic with encryption, restore rehearsals and alerts and measure recovery time on a test restore."
---

## The 3-2-1 rule without pedantry

The 3-2-1 rule calls for three copies of your data on two types of media, with at least one copy off-site. For a VPS, we’ll cover the off-site copy: an encrypted backup in S3-compatible storage at another provider. If the server and all its backups sit in one account, losing access to that account cuts you off from every copy.

## restic: encryption and deduplication out of the box

restic encrypts everything client-side, stores snapshots incrementally and speaks any S3. A single binary, no daemons.

```bash
$ export RESTIC_REPOSITORY=s3:s3.storage.example.com/backup-bucket
$ export RESTIC_PASSWORD_FILE=/root/.restic-pass
$ restic init                        # once
$ restic backup /srv/app/data /etc \
    --exclude='*.tmp'
$ restic forget --keep-daily 7 --keep-weekly 4 \
    --keep-monthly 6 --prune
```

Don't copy live database files — dump first, back up the dump:

```bash
$ docker exec db pg_dump -U app -Fc app > /srv/backup/app.dump
$ restic backup /srv/backup
```

## A backup doesn't exist until it's been restored

Once a week, check the repository with `restic check --read-data-subset`. Then restore the dump into a temporary database and make sure it opens. The second check exercises the procedure you’ll need during an outage.

```bash
# in cron, weekly:
restic check --read-data-subset=10%
restic restore latest --target /tmp/restore-test \
    --include /srv/backup/app.dump
pg_restore --list /tmp/restore-test/srv/backup/app.dump
```

<div class="practice"><span>FROM PRACTICE</span>A silently dead backup is worse than none — it buys false calm. Monitor not "the backup failed" but "the backup hasn't succeeded in a while": a healthcheck ping after every successful run, an alert if there's no ping for 26 hours.</div>

## How to verify the restored data

<figure class="guide-diagram restore-clock">
<figcaption>A sample restore rehearsal</figcaption>
<ol>
<li><b>09:00</b>Latest record in the backup</li>
<li><b>10:00</b>Restore started</li>
<li><b>10:15</b>Application read the record</li>
</ol>
<p>The data was an hour old when the test began. Restoring it and verifying the application took 15 minutes.</p>
</figure>

`pg_restore --list` reads the dump catalogue. It does not prove the application will work. Restore into a separate empty database of a compatible version, then run the application with mail and payments disabled. Find a known test record and open its attachment. If the record exists but the file is missing, the database and uploads may have been captured at different times.

Record the age of the newest recovered record and the elapsed time to a successful request. Those two measurements tell you whether a daily backup suffices or a more frequent log archive is needed. Include them in the [support agreement](/en/blog/server-administration-scope/).

## Checklist

<div class="checklist">
  <div>The backup lives at a different provider, not on the same server</div>
  <div>The repository is encrypted; the password exists outside this server</div>
  <div>Databases are backed up as dumps, not live file copies</div>
  <div>forget/prune configured: old snapshots don't eat the budget</div>
  <div>Restores rehearsed on cron, not by hand once a year</div>
  <div>An alert fires when the backup has been silent for a day</div>
</div>
