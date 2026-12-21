<!-- SPDX-License-Identifier: CC-BY-4.0 -->

# Application contract

A Bartl package must let an administrator operate, recover and upgrade an application using the published instructions and release artifacts. This contract sets the standard. Check the package's release record for the configurations, operations and limits actually verified.

For the reasoning, see the [operating philosophy](https://github.com/bartlapp/bartl-app/blob/main/docs/philosophy.md). To build a package, [start with one configuration](#start-a-new-implementation). To replace a running service, see [service recovery and activation](#service-recovery-and-activation).

## Application contract and qualification

The unit of operation is one logical application, including dedicated databases and workers. A package MUST support reconstruction and replacement on an independent target. Preserve native scaling, component restarts and supported data migrations. The contract does not require Kubernetes, a shared runtime, a controller or a sidecar.

Check each release against the [qualification cases](#supported-configuration-and-catalogue-evidence). A working installation alone does not qualify a package.

### Standalone operation

The package README and its public links MUST cover installation, operation, backup, reconstruction and replacement upgrades. Name the prerequisites, operator inputs and immutable artifacts, and show how to obtain them. Where backup is supported, show how to supply a compatible external repository, credentials and keys.

An administrator with those inputs MUST be able to follow the procedure without private onboarding tools, an installation repository or a company orchestration system. Where a compatible external service meets a dependency, no other Bartl package is required.

## Application responsibilities

### Responsibility boundaries

**Operator.** Choose the destination, release, configuration, timing, running state, replica counts and acceptable risk. Supply the environment and external services. Coordinate applications, isolate the old installation, decide when to activate production and deal with a returning source. This applies to planned replacement and disaster recovery.

**Package.** Coordinate native tools, configuration and operator procedures. Stop the application reliably, capture consistent data and automate initialization, restore and supported migration. Verify useful behavior and report actual results. The package does not discover, contact or retire a predecessor, certify its isolation or control shared services.

**Application and platform.** Retain their native initialization, migration, backup, restore, locking and process control. Add only the coordination justified by the [operating standard](#operating-standard).

**Controller, if needed.** Use a persistent controller only for application-specific coordination across resources and events that the application and platform cannot perform. A finite job or a documented native command can do work that ends with the task.

### State and execution

List the data and metadata the application owns, which items must be consistent together, and which dependencies operation and recovery need. A stateless application lists no persistent state and needs no artificial backup step.

Give each state change one owner. Prevent conflicting work. Replicas join through native sharing or replication; they never initialize or restore shared state independently. Bind completion signals to the current installation and operation. Stale results, queued work and restarts must not reopen access or override a stop.

Keep one durable source for desired running state and replica counts, separate from static configuration and release selection. Defaults apply only at creation. Reconfiguration and restarts MUST NOT reset either choice. Select the replacement's settings explicitly rather than copying the source's stop or replica counts.

Ordinary start, stop, status and supported component restarts MUST NOT require reacquiring the package or reconstructing installation inputs.

| Action                                                                  | Required result                                                                                                                                                                                                         |
| ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Stop the application                                                    | Safely drain or end background work and stop every dedicated component, including the database, regardless of replica counts. Preserve data, configuration and the ability to start again. Leave shared services alone. |
| Scale the serving component to zero while the application stays enabled | Keep its dedicated database available.                                                                                                                                                                                  |
| Restart one component                                                   | Use its native restart without restarting companions or waking a stopped application.                                                                                                                                   |

A stop completes only when the work and components have stopped. Losing visibility alone neither confirms a stop nor revokes permission for an already running application to continue. Document when operation may continue and how to stop under loss of visibility, including safety and availability limits. Continuous schema checks are not required.

## How the application starts

The operator supplies the release and configuration. The package decides whether to initialize, restore or use existing data. The operator does not select a recovery mode, approve initialization separately or issue a second command to complete a successful restore.

### Startup decision

```text
local = observe_local_state()
if not local.exists:
    backup = observe_backup()
    if backup.exists:
        restore(backup)
native_start()
await_native_success()
serving()
```

1. **Check local state.** Determine whether the application's own data exists. A full schema check isn't necessary. If the check fails, stop. Existing data needs no backup access.
2. **Only if local data is absent, check for a backup.** Restore the latest complete, verified point for this customer and application using the native procedure. Initialize only if no store is configured or a successful lookup finds no backup. A lookup or integrity failure stops startup.
3. **Run native startup.** Initialize or migrate as the selected release requires. Existing and restored data follow the same path. Reject unsupported transitions and downgrades without destructive changes.
4. **Check completion and readiness.** The application may run internally during preparation. Open application access only after success. This neither switches production routes nor transfers [production authority](#service-authority-and-promotion). An ordinary component restart remains a native restart.

For upgrades the operator selects the destination release. The package MUST declare supported source data and backup versions, make the immutable artifacts for intermediate versions independently available and run those versions automatically when needed. During replacement, a failed step cannot affect the source or expose an incomplete target.

### Interrupted operations

Failed initialization, reconstruction or migration must remain visibly stopped across restarts. An administrator may replace the failed target and repeat ordinary installation only if independently preserved inputs recover the required state within the accepted data loss. Automatic repair or replay of uncertain work is not required.

A lost acknowledgement or failed control command does not invalidate intact data. Check native state and completion evidence tied to the exact operation. An explicit operator action may use a confirmed result without reconstructing the application. Do not resume while the data, execution outcome or authority remains uncertain, or override an intentional stop.

## Portable recovery artifact and storage boundary

A recovery point is **one identifiable, complete, consistent and verifiable set**. Include the required mutable state, identity, inventory, format, release compatibility and integrity information. The administrator must not have to match file and database exports by hand.

Use native formats. Declare all recovery dependencies. Keep the compatible immutable release, target configuration and independently usable decryption keys available separately. Reconstruction must work without the original installation or provider.

### Routine and final capture

Where backup is supported, the package MUST produce complete, verified points on an unattended schedule. Document and qualify the application's own consistency mechanism: a transaction, waiting for work to finish under native controls, or a temporary pause. Pause only the work the application requires, within the declared limits.

A temporary pause is not an operator stop. After capture, make two separate decisions:

- **Runtime:** resume paused work whenever current run intent permits it, even if access was withdrawn. Never undo a stop requested during the pause.
- **Access:** reopen only access that capture itself closed and that remains authorized. Never reinstate access withdrawn during capture.

Retain schedule changes, including suspension and resumption, through the package interface. A routine point represents a particular time. Using it may lose later work within the authorized limit. Only [final capture for planned replacement](#execution-and-result) requires exclusive write authority and stopping writers first.

### Publication and storage

Only complete, verified publication makes a point usable. Reject incomplete uploads and missing members. Distinguish a failed capture from a failed upload: if publication alone fails, report backup failure and protect the consistent capture for retry. Neither failure proves the source is damaged. Integrity alone does not establish consistency, freshness, interruption safety or exclusive write authority.

The backup system must provide:

- durable, integrity-verifiable storage with multiple individually selectable points;
- reliable retention, controlled deletion and protection against deletion or overwrite by compromised production credentials;
- independence from the relevant production failure and administrative domains;
- encryption, independent keys and recovery without the source;
- automatable storage and retrieval, detectable failures and incomplete backups, and complete handover to a successor provider.

Any storage that meets these access, protection and regulatory requirements can qualify. Versioning is insufficient if production credentials can overwrite or delete every copy. The package may include a backup client; no universal archive format, application-aware server or workflow platform is required.

## Service recovery and activation

**Reconstruction prepares a target. Activation gives it production authority.** Installation and reconstruction MUST work without discovering, contacting or retiring the source, or requiring proof that it is isolated. The operator may prepare an isolated target while the source runs.

### Inputs and authorization

Identify the installation, exact releases, effective configuration, verified recovery point or authorized selection policy, credentials, keys and target profile. Record permitted interruption, data loss and how to withdraw the source's write authority. Count decision time in the interruption. Obtain a new decision for a target or risk outside the authorization.

### Target and provider boundary

Specify runtime versions, compute, temporary reconstruction space, storage semantics, connectivity, endpoints and dependencies. Verify that access, authorization and capacity on the new or existing target are usable within the recovery objective. Provisioning depends on the provider; application recovery does not.

The recovery procedure, executor, bootstrap tools, artifacts, state and protected inputs must survive the failure or loss of administrative access in scope. The executor cannot exist only inside the environment it must rebuild. Normal service must not depend on its continuous availability.

### Execution and result

**Planned replacement**

1. Check the inputs and target. Close production access and stop writers. Keep exclusive write authority and keep the database and other native backup prerequisites available.
2. Have the package create and verify a final consistent point. Keep writers closed until the ordinary durable stop takes effect. Do not briefly resume writes after capture.
3. Install the independent target, restore and check useful behavior. For a target prepared earlier, account for later writes by repeating reconstruction and checks with the final point or using a supported catch-up procedure.
4. [Activate the target](#service-authority-and-promotion). Confirm new work and a subsequent usable backup. Remove the old installation only after activation and according to the retention decision.

**Loss of the source**

Use independently preserved inputs and the selected verified point. Prepare the environment, restore and migrate in dependency order, then check each application before activation. An older point permits only the agreed loss of intervening work, never concurrent production writers or silent merging of abandoned state.

**Success** means users can perform the agreed work with the required data and dependencies within authorized limits. Keep reconstruction inputs and resource and access references in the [installation record](https://github.com/bartlapp/bartl-app/blob/main/docs/installation-contract.md#deployment-and-recovery-point-semantics). Keep required recovery timings and results in the exercise or service assessment.

### Service authority and promotion

The operator must prevent the old installation from continuing or resuming production work, including background effects. Use a confirmed durable stop, power-off or effective isolation. Neither DNS changes nor an unreachable source proves exclusion. The package must identify its writers, external effects, stop boundaries and status commands.

Withhold activation if exclusion is uncertain. Account for a returning source. After an interrupted cutover or lost acknowledgement, check actual service state through native status commands and access controls before continuing.

If the target has neither accepted production work nor caused production effects, the operator may confirm it is stopped and explicitly restart the intact source. If it may have done either, never reactivate the source automatically. Prefer ordinary stop and start; safe cutover alone does not require an irreversible withdrawal state, a distributed handover protocol or automatic reconciliation.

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

New installations and replacements use one current [installation model](https://github.com/bartlapp/bartl-app/blob/main/docs/installation-contract.md). Supporting legacy deployment layouts, controllers or state requires an explicit decision. Resuming a current installation and migrating supported application data do not require a legacy installation model.

When this standard (the "Raised Bar") changes, review affected implementations, procedures and checks. Evidence applies only to the revisions, scope and standard assessed.

## Start a new implementation

Review one complete path before extending it or starting a second application.

1. **Choose one supported configuration.** Declare the release and source versions, persistence, capture method, dependencies, target, covered failures, useful behavior and acceptable interruption and data loss. Distinguish mutable data from disposable derivatives, immutable software and configuration. Identify the keys recovery needs. Explain product limits and justify package restrictions. Target Kubernetes unless explicitly stated otherwise. Base clusters are the reference, not a dependency.
2. **Exercise the native procedures.** Check upstream documentation and source for startup, capture, restore and upgrade. Identify commands, prerequisites, processes that must run or stop, data changes, external effects and success signals. Test uncertain behavior, what remains after failure and how to retry safely.
3. **Close only demonstrated gaps.** Apply the [operating standard](#operating-standard) and [responsibility boundaries](#responsibility-boundaries). Use native transactions, locking, supervision and readiness. Explain the chosen stop and failure behavior rather than copying another package's safeguards.
4. **Deliver and qualify** the exact artifacts using the method and cases below.

### Package delivery and qualification method

Write the package README around operator tasks. Give starting conditions, shell, working directory, native commands in order and a useful result to check. Keep one procedure for each operation. Link to it with the entry point, inputs, outputs and where to resume. Separate routine use from setup, migration, repair and qualification. Test accounts, synthetic fixtures and outage exercises are not startup prerequisites.

1. **Retain the candidate.** Before starting a disposable builder, choose durable storage for images and chart archives. Keep the exact bytes, checksums and source identity in the draft release record. Verify independent retrieval. Keep drafts out of stable selection. Package instructions specify destinations, candidate tags and acquisition commands.
2. **Follow the instructions literally.** Test those bytes through the operator interface, including handoffs. Stop at a missing, contradictory or failing step and report the defect. Undocumented intervention cannot qualify a procedure. Changes to agreed behavior, scope, failure assumptions, authorization or limits require an explicit decision. Restore the starting conditions and repeat the affected path after a correction.
3. **Publish unchanged artifacts** to the authorized stable destination only after all applicable cases pass. Add results and limits to the same record and publish the release. Never rebuild between qualification and publication, overwrite a version or infer permission to change access or visibility.
4. **Keep the evidence with the release.** Keep repeatable checks in source, raw output outside Git and exact artifact identities, results and limits in release or integration records. Keep historical limits with their releases. Do not create per-session reports or duplicate evidence in README checklists. Preserve delivery candidates until qualification and verified durable publication. Then dispose of superseded binaries, downloads, lab credentials and raw output within the agreed cleanup scope.

### Supported configuration and catalogue evidence

A release qualifies only for the exact artifacts and profile tested, with observed results and consequential limits recorded for every applicable case. Check useful application behavior after each transition, not just process or command success.

| Case                             | What to demonstrate                                                                                                                                                                                                                                                                          |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Standalone procedure             | Follow the README through installation, operation, backup, reconstruction and replacement upgrade without company repositories or tools. For external backup use an operator-supplied repository and independently held credentials and keys.                                                |
| First initialization             | Start on empty state both without a configured store and with an empty store.                                                                                                                                                                                                                |
| Normal restart                   | Preserve data and identity without backup access, reinitialization or restore.                                                                                                                                                                                                               |
| Runtime control                  | Exercise all [stop, scale and restart cases](#state-and-execution). Preserve stop and replica settings through reconfiguration and coordinator restart. Select fresh target settings for replacement.                                                                                        |
| Independent restore              | Create a point, restore on an empty target without the source or a second release command, verify data and identity, do new work and make another usable point.                                                                                                                              |
| Release transitions              | Exercise every supported source version with existing and restored data, including automatic intermediate releases and their availability. Isolate failed steps. Reject unsupported transitions and downgrades without data damage.                                                          |
| Interrupted transitions          | Verify visible failure across restarts, exclusion of conflicting work and stale completion, respect for stops and safe retry on an independent target within the loss limit.                                                                                                                 |
| Observation and command failures | Exercise failed state and backup checks, corrupt backups, native errors and lost acknowledgements. Verify no accidental initialization, needless reconstruction or unauthorized resumption. Test the declared policy for loss of visibility during operation.                                |
| Scheduled capture                | Verify an unattended consistent point within the declared limits. For a pause, exercise normal resumption, a concurrent stop and withdrawal of access alone. Check [runtime and access separately](#routine-and-final-capture). Observe the schedule firing after resumption or replacement. |
| Shared state                     | Show that application failure does not reset external or shared resources.                                                                                                                                                                                                                   |

Test the claimed failure boundary. A different namespace does not simulate host or provider loss. Planned replacement does not prove recovery after source loss. The reference exercise records actual retirement and activation; it need not inject a returning source or interrupted cutover. Neither exercise guarantees automatic failover or enforced protection against a returning source. A service guarantee needs its own scope and evidence.

Reuse checks where responsibilities match. No particular test runner is required. Renew affected evidence after package changes. Editorial and routing changes require document verification, not an unrelated deployment exercise.
