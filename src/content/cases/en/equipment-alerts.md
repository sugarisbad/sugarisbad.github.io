---
title: 'Equipment monitoring: getting a useful outage alert to the on-call engineer'
description: 'A distributed fleet of physical devices monitored with health checks, VictoriaMetrics and Grafana, with severity-based alerts delivered through Telegram.'
---
Dozens of physical devices operate at different locations. Checking each of them in turn takes time; waiting for users to complain means starting an investigation after someone has already been affected. The engineer needed a signal that identified the device and pointed to a useful first check.

## What reaches the engineer

Health checks, metrics and logs feed a shared monitoring system. The stack includes Python, systemd, VictoriaMetrics and Grafana. A Telegram notification carries a severity level. The responder can identify the affected device and follow its instructions without reading a stream of raw measurements on a phone.

A missed response raises two different questions: when did this device last answer, and is there evidence the device itself failed? For example, simultaneous alerts from one location are a reason to investigate its shared network connection before treating every device there as broken.

## What a dashboard cannot do alone

A graph helps once somebody opens it. An alert draws attention and helps the engineer decide which incident needs a response first. Measurements and logs preserve context from before the notification. Instructions connect those pieces by telling the responder what to check for the affected device.

## An acceptance exercise

Agree a time and a test device with the responder. Simulate a missed response for that target alone. Compare the event time, its appearance on the dashboard and delivery to the chat. Ask the recipient to identify the device and the first action in the instructions. Restore the test target and check that the old warning no longer counts as an active fault.

This installation checks dozens of devices around the clock. That describes monitoring coverage. It does not specify repair time or guarantee a staffed on-call shift under every support agreement. Coverage hours and escalation need their own terms. See [server monitoring setup and support](/en/services/monitoring/) for the distinction.
