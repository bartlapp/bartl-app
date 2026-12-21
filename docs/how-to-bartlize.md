<!-- SPDX-License-Identifier: CC-BY-4.0 -->

# How to Bartlize an application

Start with one application, one supported configuration and a task a user must still be able to perform after recovery. Build and review that complete path before extending it or starting a second application.

The [application contract](application-contract.md) defines the behavior to deliver and the evidence needed to qualify it. This guide explains how to get there.

## Start a new implementation

### Choose one supported configuration

Identify the release, supported source data and backup versions, dependencies, target requirements and failures in scope. State the acceptable interruption and data loss. Explain product limits and justify any additional package restrictions.

Target Kubernetes unless the supported configuration explicitly says otherwise. [Base](https://github.com/bartlapp/base-k3s) supplies the reference clusters, not a mandatory dependency. Preserve [independent operation](application-contract.md#independent-operation).

Separate immutable software and target configuration from data the application changes. Identify what must survive, what can be rebuilt, what must be captured together and which external keys and services recovery needs.

### Exercise the native procedures

Start with upstream documentation and source. For startup, stop, backup, restore and the selected upgrade, establish:

- Which commands and inputs does the application already provide?
- Which processes must run, drain or stop? How does the application keep a backup consistent?
- What data and external systems can each step affect?
- How do you know the step succeeded? What remains after failure, and how can an administrator retry safely?

Exercise uncertain behavior rather than assuming it. Check the user's task, not just a successful process start.

### Close only the gaps

Apply the [operating standard](#operating-standard) and [responsibility boundaries](application-contract.md#responsibility-boundaries). Use native transactions, locking, supervision and readiness. Explain the chosen stop and failure behavior in the package design rather than copying another package's safeguards.

Use a documented command or a job that runs to completion for finite work. Introduce a persistent controller only when resources and events need ongoing application-specific coordination that neither the application nor the platform provides. Safe cutover alone does not require an irreversible withdrawal state, a distributed handover protocol or automatic reconciliation.

### Write the operator procedure

Organize the package README around operator tasks. Give starting conditions, shell, working directory, native commands in order and a useful result to check. Keep one procedure for each operation. Link to it with the entry point, inputs, outputs and where to resume.

Separate routine use from setup, migration, repair and qualification. Test accounts, synthetic fixtures and outage exercises are not startup prerequisites. Once the full procedure works, [qualify the artifacts you intend to ship](#package-delivery-and-qualification-method).

## Operating standard

Use as little Bartl-specific machinery as the complete operating procedure requires. Apply these questions in order to existing and proposed requirements, code, charts, scripts and linked instructions:

1. Does the supported use case require this outcome or obligation?
2. What do the application and platform already provide?
3. What work remains, including under the failures the package claims to handle?
4. Could native configuration, a native command, a job that runs to completion or a deliberate operator decision close the gap more simply?

Justify the remaining mechanisms in the package design. Test uncertain native behavior before removing a safeguard. Account for declared failures even if they haven't happened. Existing code, passing tests, hypothetical users or a general appeal to safety don't justify extra restrictions, privileges, dependencies, operator duties or changes in failure policy.

Judge the whole procedure. Moving complexity into configuration, another component or the administrator's instructions doesn't remove it. In particular, keep application-internal coordination in the package.

- Use upstream and package defaults unless operation or qualification requires a change. Explain each exception where you configure it.
- Prepare tools and identities once. Use native interfaces for daily work. Ask for each genuine choice once, derive the rest and reload recorded choices when resuming.
- Keep a sentence or command in a procedure only if it supplies an input, an action, a check or a condition that changes a decision.
- A shared script may automate repeated steps. Version and test it in its own repository. The documented native commands MUST remain sufficient to perform the task and check the result without the script.

New installations and replacements use one current [installation model](installation-contract.md). Follow the [record reference](installation-reference.md#service-configuration-and-connections) for chart settings and connection declarations. Supporting legacy deployment layouts, controllers or state requires an explicit decision. Resuming a current installation and migrating supported application data do not require a legacy installation model.

When this standard (the "Raised Bar") changes, review affected implementations, procedures and checks for consistency. Evidence applies only to the revisions, scope and standard assessed.

## Package delivery and qualification method

### Retain the candidate

Before starting a disposable builder, choose durable storage for images and chart archives. Keep the exact bytes, checksums and source identity in the draft release record. Verify independent retrieval. Keep drafts out of stable selection. Package instructions specify destinations, candidate tags and acquisition commands.

### Qualify the exact artifacts

Run every applicable [conformance case](application-contract.md#how-to-demonstrate-conformance) through the published operator interface using the retained bytes. Follow the instructions literally, including handoffs. Reuse checks where responsibilities match. No particular test runner is required.

Stop at a missing, contradictory or failing step and report the defect. Undocumented intervention cannot qualify a procedure. Changes to agreed behavior, scope, failure assumptions, authorization or limits require an explicit decision. Restore the starting conditions and repeat the affected path after a correction.

### Publish unchanged artifacts

Publish to the authorized stable destination only after all applicable cases pass. Add results and limits to the same record and publish the release. Never rebuild between qualification and publication, overwrite a version or infer permission to change access or visibility.

### Keep the evidence with the release

Keep repeatable checks in source, raw output outside Git and exact artifact identities, results and limits in release or integration records. Keep historical limits with their releases. Do not create per-session reports or duplicate evidence in README checklists.

Preserve delivery candidates until qualification and verified durable publication. Then dispose of superseded binaries, downloads, lab credentials and raw output within the agreed cleanup scope.

Renew affected evidence after package changes. Editorial and routing changes require document verification, not an unrelated deployment exercise.
