<!-- SPDX-License-Identifier: CC-BY-4.0 -->

# What makes an application Bartlized?

A Bartlized application comes with the capability to operate it throughout its lifetime.

This contract defines what that means and how to demonstrate it.

The contract covers one application, including its dedicated databases and workers. A Bartl **package** combines the software, configuration, automation and public instructions. Check the release record for the [evidence of conformance](#how-to-demonstrate-conformance) and the limits of the tested configuration.

## What the operator provides

The operator chooses the release, destination, configuration and timing. They decide whether the application should run, how many replicas to use and what interruption, data loss and risk are acceptable.

The operator supplies the environment, external services, access and credentials. The package must specify the required runtime and versions, compute capacity, storage behavior, temporary recovery space, connectivity, endpoints and dependencies.

For recovery, the operator supplies the saved data and independently held keys. They do not have to match database dumps to file exports or choose intermediate migration steps.

## What the application provides

### Independent operation

A new administrator must be able to take over an existing installation without help from the person who set it up. The package README, its public links and the documented inputs must suffice for installation, operation, backup, recovery and upgrades.

The instructions must identify the immutable release artifacts, how to obtain them, the prerequisites for each task and how to verify the result. Where backup is supported, they must explain how to supply a compatible external repository, credentials and keys.

The package must work without private tools, an installation repository or a company orchestration system. Where a compatible external service meets a dependency, the operator need not install another Bartl package.

### Installation and initialization

On an empty target, the application restores the latest complete, verified backup for this customer and application. It initializes from scratch only if no backup store is configured or a successful lookup finds no backup. The operator does not have to select a recovery mode, approve initialization separately or issue a second command to complete a restore.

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

If local data exists, the application starts without needing access to the backup store. Existing and restored data follow the same native startup and migration procedure.

The application may run internally while it prepares the data. It opens access only after the native operation succeeds and the application is ready. `serving()` does not switch production traffic or grant [production authority](#service-authority-and-promotion).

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

The package identifies all mutable data and metadata it owns, which items must be consistent together and what can be rebuilt. A stateless application declares an empty inventory and needs no backup of its own.

Where backup is supported, the package must produce complete, verified recovery points on an unattended schedule. It retains schedule changes, including suspension and resumption. It must document and demonstrate how it keeps data consistent: a transaction, waiting for work to finish or pausing only the necessary work within the declared limits.

A pause for backup is not an operator stop. After a routine capture, the package makes two independent decisions:

- **Resume paused work** whenever the current run setting permits it, even if access was withdrawn. Never override a stop requested during capture.
- **Reopen access** only if capture itself closed it and it remains authorized. Never reinstate access withdrawn during capture.

The final capture of a planned replacement requires exclusive write authority. Stop writers first, but keep the database and other backup prerequisites available until capture finishes. The package must not resume writes between capture and the source's durable stop. A routine backup does not require this shutdown.

### Recovery

The package must reconstruct the application on an independent target from a verified recovery point, a compatible release and the documented inputs. It restores the application's data and identity using native formats and procedures. It must work without the original installation or provider.

The package declares all recovery dependencies. The release, target configuration and decryption keys must be available separately from the backup and independently of the lost installation. The replacement starts with explicitly selected run and replica settings, not a copy of the source's stopped state.

### Upgrade

The operator selects the destination release. The package declares which source data and backup versions it supports. If migration requires intermediate releases, the package must run them automatically and make their immutable artifacts independently available.

The package must support an upgrade by replacement on independent storage. A failed step must neither damage the source nor expose an incomplete target. Support for migrating existing data does not imply support for updating deployment resources in place.

## What happens when things go wrong

**Failure to observe data is not evidence that it is absent.** Establishing that local data exists does not require checking the entire schema.

| Situation                                                                                | Required behavior                                                                                                                                                                                       |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Local state cannot be determined, a required lookup fails or a backup fails verification | Block startup and report the error. Never initialize an empty application as a fallback.                                                                                                                |
| The requested transition is unsupported or would downgrade the application               | Refuse the change without damaging existing data.                                                                                                                                                       |
| Initialization, restore or migration fails                                               | Keep the failure visible and the application stopped across restarts. Do not serve partial results.                                                                                                     |
| Capture fails                                                                            | Report failure. Do not offer an incomplete set as a recovery point.                                                                                                                                     |
| Capture succeeds but publication fails                                                   | Report backup failure and protect the consistent capture for retry. A failed capture or upload alone does not mean the source is damaged.                                                               |
| A command fails or its acknowledgement is lost                                           | Check native state and evidence tied to that operation. Do not discard intact data merely because a reply is missing. Do not resume while the outcome, data or authority is uncertain.                  |
| Visibility is lost during operation                                                      | The package must declare when it can keep running and how to stop it safely. Loss of visibility alone neither revokes permission to run nor confirms a stop. Continuous schema checks are not required. |

Each state change has one owner. Exclude conflicting execution and match completion signals to the current installation and operation. Queued work, stale results and restarts must never undo an intentional stop or reopen access without authority.

An explicit operator action may use a confirmed result. Replace a failed target and repeat installation only if independently preserved inputs can recover the required state within the agreed data-loss limit. Automatic repair or replay of uncertain work is not required.

## Where responsibility ends

A backup can be consistent but inaccessible. A replacement can be ready but unsafe to activate.

### Responsibility boundaries

| Who                      | Responsible for                                                                                                                                        |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Operator                 | Supply the environment, coordinate applications and dependencies, isolate the source, activate production and handle a returning source.               |
| Bartl package            | Coordinate the application's own steps, check useful behavior and report failures. Never stop, reset or take ownership of shared or external services. |
| Application and platform | Perform the work their native initialization, migration, backup, restore, locking and process controls already support.                                |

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

**Reconstruction prepares a target. Activation gives it production authority.** An isolated target may be prepared while the source runs. The package does not discover, contact or retire the source. It must not require proof of source isolation to install or reconstruct the application.

The package identifies its writers, external effects, stop boundaries and status commands. It neither isolates the source nor certifies its exclusion. Recovery tools must survive the failure they address. Normal service must not depend on those tools remaining available.

#### Service authority and promotion

Only the operator can authorize the switch. Before activation, the old installation must be unable to continue or resume production work, including background effects. Neither a DNS change nor an unreachable source proves exclusion. If exclusion is uncertain, withhold activation.

If the replacement may have accepted writes or caused production effects, never reactivate the source automatically. The [operator manual](https://github.com/bartlapp/bartl-app/blob/main/docs/operator-manual.md#service-recovery-and-activation) covers planned replacement, loss of the source and interrupted cutover.

## How to demonstrate conformance

A release qualifies only for the exact artifacts and configuration tested. Record the observed results and consequential limits for every applicable case. Verify useful work after each successful transition. A running process or successful command alone is insufficient.

| Case                       | What to demonstrate                                                                                                                                                                                                                                                                                                                     |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Public procedure           | Follow the package README through installation, operation, backup, recovery and replacement upgrade without private tools or company-specific repositories. For external backup use an operator-supplied repository and independently held credentials and keys.                                                                        |
| Handover                   | Give another administrator the release, configuration and authorized access to infrastructure, credentials, backups and keys. They demonstrate [independent operation](#independent-operation) by checking the service, running it, recovering it and upgrading it using only the public instructions, without help from the installer. |
| First installation         | Start with empty local state, both without a configured store and with an empty store.                                                                                                                                                                                                                                                  |
| Normal restart             | Retain data and identity without backup access, reinitialization or restore.                                                                                                                                                                                                                                                            |
| Runtime control            | Exercise every [stop, restart and scale case](#stop-restart-and-scale). Verify that replacement uses explicitly selected settings.                                                                                                                                                                                                      |
| Scheduled backup           | Verify a complete, consistent point within the declared interruption limits. If capture pauses work, test normal resumption, a concurrent stop and withdrawal of access alone. Check runtime and access separately. Observe the schedule firing after resumption or replacement.                                                        |
| Independent restore        | Create a point, restore on an empty target without the source or a second command to complete recovery, verify data and identity, do new work and produce another usable point.                                                                                                                                                         |
| Upgrade                    | Exercise every supported source version with existing and restored data. Verify intermediate releases are obtainable and run automatically, failed steps stay isolated and unsupported transitions leave data intact.                                                                                                                   |
| Interrupted transitions    | Verify visible failure across restarts, exclusion of conflicting work and stale completion, respect for stops and safe retry on an independent target within the loss limit.                                                                                                                                                            |
| Failed checks and commands | Exercise the [failure cases](#what-happens-when-things-go-wrong), including corrupt backups, lost replies and loss of visibility. Verify that only complete points are usable and that publication can be retried.                                                                                                                      |
| Shared state               | Show that an application failure leaves external and shared resources intact.                                                                                                                                                                                                                                                           |

Test the failure you claim to tolerate. Another namespace does not simulate host or provider loss. Planned replacement does not prove recovery after source loss.

In a [planned integration exercise](https://github.com/bartlapp/bartl-app/blob/main/tests/integration/README.md#run-the-integration-checks), verify actual source retirement and activation. Neither that exercise nor package qualification requires simulating an interrupted production cutover or a returning source. Neither establishes automatic failover or protection against a returning source. A service guarantee needs its own scope and evidence.

See the [qualification and release procedure](https://github.com/bartlapp/bartl-app/blob/main/docs/how-to-bartlize.md#package-delivery-and-qualification-method) for testing and publishing the same artifacts.
