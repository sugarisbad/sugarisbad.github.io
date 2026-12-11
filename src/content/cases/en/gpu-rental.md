---
title: 'Accounting for GPU hours on a rental platform'
description: 'How a GPU rental platform connects machine registration, job scheduling, usage measurements and billing, and how to reconcile an invoice against a sample job.'
---
A machine owner wants to know whether a GPU node can take work. A renter wants to know which job they were charged for. An inventory answers neither question on its own: the platform needs to follow a job from assignment to invoice.

## From a registered machine to a charge

The platform registers nodes, assigns jobs across connected machines and collects usage measurements. Billing uses those measurements to charge for GPU hours. The control panel brings the parts of that process together that an operator would otherwise have to reconcile by hand.

The unit matters. For example, under a reserved-time tariff, two cards allocated for one hour amount to two GPU hours. An average utilisation of 40% does not turn that into 0.8 billable hours. That is an illustration of the arithmetic; the tariff has to specify what happens to idle time and interrupted jobs.

## Why monitor jobs separately from nodes?

A reachable machine does not prove a renter’s job is progressing. A gap in the metrics does not establish the exact instant a job stopped either. The platform monitors both jobs and nodes around the clock. A chart can flag a discrepancy, but a charge needs an accounting rule.

The stack spans ten containerised services and uses Docker Compose, Python, FastAPI, PostgreSQL, Grafana and nginx. Registration, orchestration, metering and billing have distinct jobs. When an invoice is disputed, those boundaries give the operator more to go on than a final total.

## An acceptance check for a similar system

Run a short job with a known number of cards. Record the start and end of the allocation and reconcile the expected GPU hours with the panel and invoice. Then consider an interrupted job: when should the charge stop, and how would the operator explain that point to the renter? An invoice can be generated successfully while its amount is wrong.

On this platform, registration, job assignment and billing operate together. Usage no longer needs to be totalled by hand before an invoice can be issued. Ten services describes the architecture, not the number of customers or the speed of their jobs. For ongoing operations, see [what to include in a server administration agreement](/en/blog/server-administration-scope/).
