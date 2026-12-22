<!-- SPDX-License-Identifier: CC-BY-4.0 -->

# What makes an application Bartlized?

A Bartlized application comes with the capability to operate it throughout its lifetime.

This contract defines what that means and how to demonstrate it.

The contract covers one application, including its dedicated databases and workers. A Bartl **package** combines the software, configuration, automation and public instructions. Check the release record for the [evidence of conformance](#how-to-demonstrate-conformance) and the limits of the tested configuration.

## What the operator provides

The operator chooses the release, destination, configuration, replica count and timing. They decide what interruption, data loss and risk are acceptable.

Three decisions are independent:

| Question                          | Choices                    |
| --------------------------------- | -------------------------- |
| Should the deployment run?        | **Stopped** or **Running** |
| Which state should it recover?    | **Latest** or **Selected** |
| May it participate in production? | **Isolated** or **Live**   |

**Live** means authorized to do production work, not necessarily running. An [isolated](#isolation) deployment can run without that authority. Starting or stopping a deployment never changes its authority.

Run settings and isolation belong to the deployment. [Recovery-point selection](#recovery-point-selection) applies to one reconstruction. None of these decisions comes from the backup.

The operator supplies a compatible [operating environment](#operating-environment), external services, access and credentials.

For recovery, the operator supplies the saved data and independently held keys. They do not have to match database dumps to file exports or choose intermediate migration steps.

## What the application provides

### Independent operation

A new administrator must be able to take over the application without help from the person who set it up. The package README, its public links and the documented inputs must suffice for installation, operation, backup, recovery and upgrades.

The instructions must identify the immutable release artifacts, how to obtain them, the prerequisites for each task and how to verify the result. When [backup is required](#backup), they must explain how to supply a compatible external repository, credentials and keys.

The package must work without private tools, an installation repository or a company orchestration system. Where a compatible external service meets a dependency, the operator need not install another Bartl package.

### Operating environment

**An application should specify what it requires from its environment, not how that environment was built.**

Before installation, the operator must be able to determine whether a target meets the selected release's requirements.

| What to assess | What the package must declare                                                                                                         |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Runtime        | Supported architectures, runtime and API versions, compute capacity and workload restrictions.                                        |
| Storage        | Capacity, persistence and filesystem behavior, including temporary space for backup, recovery and migration.                          |
| Connectivity   | Which clients and components must be able to reach which endpoints, internally and externally, and which connections must be blocked. |
| Interfaces     | What the application offers and consumes, including protocols, authentication and trust requirements.                                 |

Separate requirements from the reference implementation. A need for persistent storage doesn't by itself justify a particular storage provider. State and justify any such restriction on the supported configuration.

Give each prerequisite a check and an expected result. If another administrator must prepare or verify something, specify what to request and what evidence they must supply. Distinguish what the provider confirms from what the operator verifies directly.

### Least privilege

**Operating an application must not require administrative control over unrelated infrastructure or services.**

For platform preparation, installation, daily operation, backup, recovery, upgrade and removal, state who needs permission to do what, on which resources and why. Cover the operator, the application and any controllers or workers separately.

Require only the privileges needed for each task. Permissions needed only to prepare the platform or install the application must not be a condition of daily operation.

### Installation and initialization

On empty storage, ordinary startup restores the latest recovery point if one exists. The application initializes from scratch only if no store is configured or a successful lookup establishes that no backup exists for this instance.

An explicit recovery request rules out initialization. On empty storage, the application must restore the requested point or fail.

The operator does not have to select a recovery mode, approve initialization separately or issue a second command to complete a restore.

### Recovery-point selection

When [backup is required](#backup), the operator must be able to list recovery points, see when each was captured and select any compatible one by identifier. Both listing and selection are limited to this customer and application instance in the chosen recovery source.

- **Latest**: among the points published by the time of lookup, use the one captured most recently. A delayed upload doesn't make an older capture newer.
- **Selected**: use exactly the requested point, even if a newer one has appeared.

An interrupted upload isn't a published point. Select the point first, then verify its identity, completeness, integrity and compatibility. If verification fails, stop and report the failure. Never fall back to another point, even if the latest point was damaged after publication.

After recovery, report which point the target actually restored.

### Startup decision

```text
local = observe_local_state()
if not local.exists:
    backup = observe_backup(selection)
    if backup.exists:
        restore(backup)
native_start()
await_native_success()
serving()
```

`selection` is optional. Without a recovery request, `observe_backup` looks for the latest point. It may report absence only when [initialization is permitted](#installation-and-initialization).

If local data exists, the application starts with it even without backup access. Selecting a point never authorizes overwriting local data. If the operator requested recovery, report the outcome explicitly: the application started with local data and did not restore the requested point.

Existing and restored data follow the same native startup and migration procedure.

The application may run internally while it prepares the data. Once native startup succeeds and the application is ready, it opens only the authorized access paths. `serving()` does not switch production traffic or grant [production authority](#service-authority-and-promotion).

### Stop, restart and scale

Start, stop, status and supported component restarts must work without fetching the package again or reconstructing installation inputs. The package reports what actually happened, not just what was requested.

| Operator action                               | Required result                                                                                                                                                                                         |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Stop the application                          | Drain or safely end background work and stop every dedicated component, including the database. Report success only when all have stopped. Preserve data, configuration and the ability to start again. |
| Scale the serving component to zero           | While the application remains enabled, keep its dedicated database available. A whole-application stop overrides all replica counts.                                                                    |
| Restart one component                         | Use its native restart without restarting companions or waking a stopped application.                                                                                                                   |
| Change configuration or restart a coordinator | Preserve the operator's stop decision and replica counts. Defaults apply only at creation.                                                                                                              |

Keep one durable source for the desired running state and replica counts, separate from static configuration and release selection. Preserve native scaling. Replicas join through native sharing or replication; they never initialize or restore shared state independently.

### Backup

The package identifies all mutable data and metadata it owns, which items must be consistent together and what can be rebuilt.

**If the application owns state that cannot be reconstructed from independently preserved inputs, the package must provide backup and recovery.**

A stateless application declares an empty inventory. A cache that the application can rebuild from preserved data needs no backup of its own.

For state that requires backup, the package must produce complete, verified recovery points on an unattended schedule. It retains schedule changes, including suspension and resumption. It must document and demonstrate how it keeps data consistent: a transaction, waiting for work to finish or pausing only the necessary work within the declared limits.

A pause for backup is not an operator stop. After a routine capture, the package makes two independent decisions:

- **Resume paused work** whenever the current run setting permits it, even if access was withdrawn. Never override a stop requested during capture.
- **Reopen access** only if capture itself closed it and it remains authorized. Never reinstate access withdrawn during capture.

The final capture of a planned replacement requires exclusive write authority. Stop writers first, but keep the database and other backup prerequisites available until capture finishes. The package must not resume writes between capture and the source's durable stop. A routine backup does not require this shutdown.

### Recovery

The package must reconstruct the application on an independent target from a compatible release, the documented inputs and, where [backup is required](#backup), a verified recovery point. It restores the application's data and identity using native formats and procedures. It must work without the original installation or provider.

The package declares all recovery dependencies. The release, target configuration and decryption keys must be available separately from the backup and independently of the lost installation. The operator explicitly chooses the target's running state, replica count and production authority.

### Upgrade

The operator selects the destination release. The package declares which source data and backup versions it supports. If migration requires intermediate releases, the package must run them automatically and make their immutable artifacts independently available.

The package must support an upgrade by replacement on independent storage. A failed step must neither damage the source nor expose an incomplete target. Support for migrating existing data does not imply support for updating deployment resources in place.

### Isolation

**An isolated application is fully operational within its isolation boundary.**

Every deployment must support isolation, whether newly installed, recovered or upgraded. Authorized users can inspect data and do new work on independent storage while production continues unchanged. For example, an administrator can recover yesterday's document archive and export a deleted invoice without rolling back today's work.

The operator defines the boundary. Several isolated applications can work together: users might sign in through an isolated identity provider, file a document and recover it from an isolated backup. The operator may also permit specific inputs from outside the boundary, such as reading a production backup.

The package must identify and control four kinds of interaction:

| Interaction | What isolation requires                                                                                                                |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Access      | Restrict every access path, including Git over SSH, to users and clients authorized for this copy. Leave production routes unchanged.  |
| Intake      | Accept only work intended for this copy. Don't collect mail from production inboxes or consume files from production directories.      |
| Effects     | Prevent effects outside the boundary, even indirect ones. An isolated identity provider must not issue tokens that production accepts. |
| Publication | Keep test results and backups out of production history. Permission to read a production backup does not authorize publication.        |

The operator chooses isolation. They must not have to discover which jobs, channels or credentials to disable. The package must provide a tested procedure for establishing and verifying isolation and specify any controls the operator must supply.

Establish isolation before any component can produce effects, including during restore and migration. Preserve it across restarts, upgrades and configuration changes. Neither restored settings nor queued work may bypass it.

The operator can keep the deployment isolated indefinitely or dispose of it without affecting the original installation or its backups.

## What happens when things go wrong

**Failure to observe data is not evidence that it is absent.** Establishing that local data exists does not require checking the entire schema.

| Situation                                                                                 | Required behavior                                                                                                                                                                                       |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Local state cannot be determined, a required lookup fails or a backup fails verification  | Block startup and report the error. Never initialize an empty application as a fallback.                                                                                                                |
| The requested point is missing, incomplete, corrupt, incompatible or for another instance | Fail recovery visibly. Do not select another point or initialize from scratch.                                                                                                                          |
| Isolation cannot be established or maintained                                             | Prevent affected components from starting or continuing unsafe work. Report the missing control. Never relax isolation to achieve readiness.                                                            |
| Activation is interrupted                                                                 | Report what took effect and what remains unknown. Do not resume the switch while production authority is uncertain.                                                                                     |
| The requested transition is unsupported or would downgrade the application                | Refuse the change without damaging existing data.                                                                                                                                                       |
| Initialization, restore or migration fails                                                | Keep the failure visible and the application stopped across restarts. Do not serve partial results.                                                                                                     |
| Capture fails                                                                             | Report failure. Do not offer an incomplete set as a recovery point.                                                                                                                                     |
| Capture succeeds but publication fails                                                    | Report backup failure and protect the consistent capture for retry. A failed capture or upload alone does not mean the source is damaged.                                                               |
| A command fails or its acknowledgement is lost                                            | Check native state and evidence tied to that operation. Do not discard intact data merely because a reply is missing. Do not resume while the outcome, data or authority is uncertain.                  |
| Visibility is lost during operation                                                       | The package must declare when it can keep running and how to stop it safely. Loss of visibility alone neither revokes permission to run nor confirms a stop. Continuous schema checks are not required. |

Each state change has one owner. Exclude conflicting execution and match completion signals to the current installation and operation. Queued work, stale results and restarts must never undo an intentional stop or reopen access without authority.

An explicit operator action may use a confirmed result. Replace a failed target and repeat installation only if independently preserved inputs can recover the required state within the agreed data-loss limit. Automatic repair or replay of uncertain work is not required.

## Where responsibility ends

A backup can be consistent but inaccessible. A replacement can be ready but unsafe to activate.

### Responsibility boundaries

| Who                      | Responsible for                                                                                                                                                                                |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Operator                 | Supply the environment and external controls, define the boundary, coordinate applications and dependencies, exclude the source before activation and handle its return.                       |
| Bartl package            | Coordinate the application's own steps, enforce application-specific isolation, check useful behavior and report failures. Never stop, reset or take ownership of shared or external services. |
| Application and platform | Perform the work their native initialization, migration, backup, restore, locking and process controls already support.                                                                        |

The contract requires no particular runtime, Kubernetes cluster, controller or sidecar. [How to Bartlize an application](https://github.com/bartlapp/bartl-app/blob/main/docs/how-to-bartlize.md#operating-standard) explains when additional coordination is justified.

### Portable recovery artifact and storage boundary

The package produces **one identifiable, complete, consistent and verifiable recovery point** per successful backup. Each point includes the required state and identity, an inventory, format and release compatibility information, and integrity checks.

Only complete, verified publication makes a point usable. Reject interrupted uploads and missing members. Integrity alone does not establish consistency, freshness, interruption safety or exclusive write authority.

The backup system must provide:

- durable, integrity-verifiable storage with multiple individually selectable points;
- reliable retention, controlled deletion and protection against deletion or overwrite by compromised production credentials;
- independence from the relevant production failure and administrative domains;
- encryption, independent keys and recovery without the source;
- automatable storage and retrieval, detectable failures and incomplete backups, and complete handover to a successor provider.

Any storage meeting these access, protection and regulatory requirements can qualify. Versioning is insufficient if production credentials can erase every copy. The package may include a backup client; no universal archive format, application-aware server or workflow platform is required.

### Service recovery and activation

**Reconstruction prepares a target. Activation gives it production authority.** The package does not discover, contact or retire the source. It must not require proof of source exclusion to install or reconstruct an isolated deployment.

The package identifies its writers, external effects, stop boundaries and status commands. It neither isolates the source nor certifies its exclusion. Recovery tools must survive the failure they address. Normal service must not depend on those tools remaining available.

#### Service authority and promotion

Only the operator can authorize the switch from isolated to live. Before activating a replacement, the old deployment must be unable to continue or resume production work, including background effects. Neither a DNS change nor an unreachable source proves exclusion. If exclusion is uncertain, withhold activation.

For a planned replacement, select the verified point from the [final capture](#backup) by its exact identifier. A rehearsal copy omits later source writes. Reconstruct from the final point or use a supported procedure to bring the target up to date before switching.

The package must explain which targets can safely go live, how to activate them and how to verify the result. Account for test data, restored credentials and pending work. For example, activating a ticket system must not send messages queued during training. If the target cannot be activated safely, keep it isolated.

If the replacement may have accepted production writes or caused production effects, never reactivate the source automatically. The [operator manual](https://github.com/bartlapp/bartl-app/blob/main/docs/operator-manual.md#service-recovery-and-activation) covers planned replacement, loss of the source and interrupted cutover.

## How to demonstrate conformance

A release qualifies only for the exact artifacts and configuration tested. Record the observed results and consequential limits for every applicable case. Verify useful work after each successful transition. A running process or successful command alone is insufficient.

| Case                       | What to demonstrate                                                                                                                                                                                                                                                                                                                           |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Public procedure           | Follow the package README through installation, operation, backup, recovery and replacement upgrade without private tools or company-specific repositories. For external backup use an operator-supplied repository and independently held credentials and keys.                                                                              |
| Supplied environment       | Have a platform administrator supply a target missing a prerequisite. A second administrator identifies the gap before installation. On the corrected target, they verify compatibility, install, operate, back up, recover, upgrade and remove the application with only the declared privileges. Check that shared resources remain intact. |
| Handover                   | Give another administrator the release, configuration and authorized access to infrastructure, credentials, backups and keys. They demonstrate [independent operation](#independent-operation) by checking the service, running it, recovering it and upgrading it using only the public instructions, without help from the installer.       |
| First installation         | Initialize in isolation on empty storage, both without a configured store and with an empty store. Check external interactions from the first step, including one-time setup. In each case, verify that requesting Latest instead blocks initialization.                                                                                      |
| Normal restart             | Retain data and identity without backup access, reinitialization or restore. Request a point whose data differs from local data. Verify that the application uses local data and reports that recovery did not take place.                                                                                                                    |
| Runtime control            | Exercise every [stop, restart and scale case](#stop-restart-and-scale). Verify that replacement uses explicitly selected settings.                                                                                                                                                                                                            |
| Scheduled backup           | Verify a complete, consistent point within the declared interruption limits. If capture pauses work, test normal resumption, a concurrent stop and withdrawal of access alone. Check runtime and access separately. Observe the schedule firing after resumption or replacement.                                                              |
| Independent restore        | Create a point, restore on an empty target without the original deployment or a second command to complete recovery, verify data and identity, do new work and produce another usable point.                                                                                                                                                  |
| Recovery-point selection   | Capture a first state and select it by identifier. Publish a second, distinguishable state before reconstruction. On separate empty targets, recover the first by selection and the second by default. Check each reported point against the recovered data.                                                                                  |
| Recovery source and order  | Capture A and interrupt its upload. Capture and publish B, then finish publishing A. Publish a later capture C in a different history of the same instance. In the first history, verify that only A and B appear, Latest restores B and selecting A restores A.                                                                              |
| Invalid recovery points    | Keep a valid alternative available. Request missing, incomplete, corrupt, incompatible and foreign points. Damage the newest published point and try both Latest and its exact identifier. Verify visible failure without substitution, initialization or damage to existing data.                                                            |
| Isolated operation         | Reconstruct an isolated copy while production continues. Do useful work on both deployments. Verify independent storage, unchanged production routes and controls on access, intake, effects and publication. Repeat after restart, configuration change and upgrade. Dispose of the copy without disturbing production or its backups.       |
| Isolation failure          | Withhold a required control. Verify that no unsafe work starts, including during reconstruction. Remove a control during operation and verify that the affected work stops safely.                                                                                                                                                            |
| Activation                 | Verify that readiness alone grants no production authority. Activate an eligible target and check that test work causes no production effects. Verify that unsafe targets remain isolated.                                                                                                                                                    |
| Upgrade                    | Exercise every supported source version with existing and restored data. Verify intermediate releases are obtainable and run automatically, failed steps stay isolated and unsupported transitions leave data intact.                                                                                                                         |
| Interrupted transitions    | Verify visible failure across restarts, exclusion of conflicting work and stale completion, respect for stops and safe retry on an independent target within the loss limit.                                                                                                                                                                  |
| Failed checks and commands | Exercise the [failure cases](#what-happens-when-things-go-wrong), including corrupt backups, lost replies and loss of visibility. Verify that only complete points are usable and that publication can be retried.                                                                                                                            |
| Shared state               | Show that an application failure leaves external and shared resources intact.                                                                                                                                                                                                                                                                 |

Test the failure you claim to tolerate. Another namespace does not simulate host or provider loss. Planned replacement does not prove recovery after source loss.

In a [planned integration exercise](https://github.com/bartlapp/bartl-app/blob/main/tests/integration/README.md#run-the-integration-checks), verify actual source retirement and activation. Neither that exercise nor package qualification requires simulating an interrupted production cutover or a returning source. Neither establishes automatic failover or protection against a returning source. A service guarantee needs its own scope and evidence.

See the [qualification and release procedure](https://github.com/bartlapp/bartl-app/blob/main/docs/how-to-bartlize.md#package-delivery-and-qualification-method) for testing and publishing the same artifacts.
