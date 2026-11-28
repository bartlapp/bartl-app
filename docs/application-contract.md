<!-- SPDX-License-Identifier: CC-BY-4.0 -->

# Application contract

The [philosophy](https://github.com/bartlapp/bartl-app/blob/main/docs/philosophy.md) explains executable operator knowledge, independently usable procedures and shared native startup/migration. This contract defines the corresponding application duties and qualification. Its service-recovery sections define the integration obligations when a complete service is reconstructed or activated; the final section describes the additional goal of automated provider-independent execution. These layers do not prescribe the reference lab's topology or make installation-wide automation a prerequisite for a package. [How to bartlize](https://github.com/bartlapp/bartl-app/blob/main/docs/how-to-bartlize.md) explains implementation and operation. The website renders this document; application packages own their supported configuration, procedures and evidence.

People authorize the outcome and accepted risks. The application or its operating package automates the application-specific work a competent administrator would perform using upstream procedures, adding only missing automation and necessary coordination, not a parallel lifecycle. An installation administrator operates the complete customer installation by executing documented commands with its versioned configuration, checking results and controlling source withdrawal and production activation. They must not have to invent missing application machinery. Installation-wide automation is a separate, longer-term goal.

## Application contract and qualification

The contract applies to a logical application instance, not independently to each process or replica. It prescribes no Kubernetes dependency, shared runtime, controller or sidecar. Preserve native scaling, independent component restarts and supported native data upgrades. Packages MUST support reconstruction and replacement on an independent target. That requirement does not prohibit native migration of existing application data or require compatibility updates for old deployment resources, CRs or controller state. Declare product limitations and justify package restrictions.

These are governing requirements, not a claim that every released package already implements them. Package release evidence identifies the behavior actually available and any remaining gaps.

### Standalone operation

Each package MUST provide a complete standalone operating procedure through its README and explicitly linked public instructions. Given the documented target prerequisites and operator-supplied inputs, that procedure MUST support installation, operation, backup, reconstruction and replacement upgrades without company-specific onboarding or orchestration tooling, an installation repository, or other Bartl packages where compatible external services satisfy the declared dependencies. It MUST identify obtainable immutable release artifacts and how to supply a compatible external backup repository, credentials and keys where backup is supported. Application-internal initialization, restore and migration remain automatic.

### How the application starts

You install or start the application. It works out what needs doing:

- If its data is already there, it uses it.
- Otherwise, it restores the latest backup.
- If no backup store is configured, or there is no backup yet, it starts with the application's initial data.
- If the software is newer than the data, it performs the necessary supported update.

You do not have to choose or manually perform those internal steps. You supply the release and installation configuration, not an initialization permission, recovery mode or second command to release successful reconstruction.

For a replacement upgrade, the destination installation restores the backup, then runs the same native startup and data-upgrade procedure used when the data is already present. Reconstruction is not a separate upgrade mechanism. The operator selects the destination release, not migration hops. The package MUST declare supported source backup/data versions, automatically run any necessary intermediate native versions, and make their immutable artifacts independently available. During replacement, failed intermediate work remains isolated from the source and cannot expose an incomplete destination. Choosing the destination and switching the service remain operating decisions governed by the activation requirements below.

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

`observe_local_state()` distinguishes existing owned state from confirmed absence. A failed observation blocks the dependent startup or transition; it never authorizes initialization. Observation supplies the facts needed to select the procedure, not a full-schema certificate.

Only absent local state requires `observe_backup()`. It returns the latest complete, verified backup for this customer/application, or absence when no store is configured or a successful lookup finds no backup. Lookup and integrity errors stop execution. Existing state needs no backup access.

`restore()` uses the supported native procedure; incomplete reconstruction cannot become the usable target. `native_start()` performs native initialization or supported migration as needed for the selected release, identically whether data was already present or just restored. Unsupported transitions and downgrades must not destructively change state. Use native safeguards and supplement only demonstrated gaps.

`await_native_success()` checks the native transition result and normal readiness. The application may run internally while ordinary access is withheld; `serving()` opens its application access after success. This internal completion neither changes production routing nor transfers production authority; the operator activates the destination through the service procedure, without a second technical restore-release command. An ordinary component restart remains native startup, not a recovery workflow or privileged acceptance ceremony.

Failed initialization, reconstruction or migration remains visibly stopped across restarts. Replacing the failed target and retrying ordinary installation is acceptable only when independently preserved inputs recover the required state within the accepted data-loss boundary. Automatic repair, replay or reconstruction of ambiguous progress is not required.

### Application responsibilities

Inventory all owned mutable data and metadata, their consistency relationships and the external dependencies required for operation and recovery. Consuming a shared service does not authorize resetting it. A stateless application declares an empty persistence inventory rather than inventing backup work.

The application or its maintained operating package owns consistent capture, reconstruction, migration and application-level verification. Automate the native procedures a competent administrator would perform. Every custom mechanism must name the administrator action it automates or the demonstrated native gap it closes.

Assign each state-changing step one owner and exclude conflicting execution. Additional replicas join through native state-sharing or replication; they do not independently initialize or restore shared state. Components may cooperate through an entrypoint or explicit protocol, but completion signals must identify the current installation and operation. Restart, queued work and completion cannot override intentional stop or reopen access through stale results.

Runtime intent has one durable owner, separate from release and static configuration. Defaults initialize a new instance only; same-installation configuration changes and coordinator or component restarts MUST NOT reset an intentional stop or a selected replica count. Restarting one component MUST remain native and MUST NOT require restarting its companion components or awaken a stopped application. Replacement creates new target runtime intent as specified below; no in-place package-compatibility promise follows.

Ordinary stop, start, status and supported component restart operations MUST NOT require reacquiring the package or reconstructing installation inputs. A whole-application stop preserves persistent data and configuration; lifecycle management remains available to accept a subsequent start.

A whole-application stop MUST safely drain or end owned background work and stop all dedicated components, including its owned database. External or shared databases remain outside that stop boundary. Whole-application stop takes precedence over every component's replica count. Conversely, reducing only the application-serving component to zero while the whole application remains enabled MUST leave its dedicated database available. A requested stop is complete only after the owned work and components have actually stopped.

Admission, continued operation and withdrawal of authority are distinct decisions. Loss of observation alone does not revoke an already-running application's authority. Each package declares its continued-operation and stop behavior during unavailable observation, including availability and safety limits. An unconfirmed stop request is not proof that execution ended. Continuous schema policing is not required.

Report failure at the affected operation's boundary. A failed capture is not a usable recovery point. If only publication of a complete consistent capture fails, report a failed backup and protect the capture for retry. Neither failure alone establishes that the source application state is damaged. Resume an otherwise healthy application only when its state and current running authority permit it; never override an intentional stop.

Distinguish backup or control-operation failure from an incomplete application-data transition. A lost acknowledgement alone does not invalidate intact application data or require reconstruction. Use available native state and unambiguously bound completion evidence to determine the outcome; a later explicit operator action may use that established result without reopening an intentional stop automatically. Uncertain application state, unresolved execution or authority still blocks the dependent resumption. This does not require automatic repair or replay of ambiguous initialization, reconstruction or migration.

### Portable recovery artifact and storage boundary

A recovery point is one explicitly identified, complete, consistent and verifiable set. It contains the required mutable state, inventory, state-format and release-compatibility information, and integrity information. Database and file exports are ingredients, not separate points an administrator must match later. Preserve required application identity and declare every recovery dependency.

The compatible immutable release remains separately identified and independently available; target configuration is supplied separately. Decryption keys must be independently usable, not available only inside the encrypted artifact. Reconstruction must work without the original installation or provider.

Use native formats. Neither a full-state blob, object store nor universal archive format is prescribed. A required backup client may be part of the package. Only complete, verified publication makes a point eligible; interrupted uploads and missing members must not appear usable. Integrity checks alone do not establish capture consistency, freshness, interruption safety or exclusive write authority.

The backup system stores, protects, retains and retrieves captured data. It need not understand application schema or migration logic. It must provide:

- durable, integrity-verifiable storage and multiple unambiguously selectable points;
- reliable retention, controlled deletion and protection against deletion or overwrite by compromised production credentials;
- independence from production's relevant failure and administrative domain;
- encryption, independent keys and recovery without the source installation;
- automatable interfaces, detectable incomplete backups and failures, and complete handover to a successor provider.

Desired capabilities are changed-data transfer/storage, deduplication and useful compression, fast restore without manual chain assembly, low operating effort, predictable cost and storage-provider changes that preserve required history.

An external path or object store can meet this boundary if it satisfies the required independence, access, encryption, retention and regulatory conditions. Versioning is insufficient when production credentials can erase every version. A storage label does not establish compliance. No application-aware backup server or workflow platform follows from these requirements.

### Supported configuration and catalogue evidence

Start with one justified configuration. Record supported releases and transitions, persistence, target requirements, covered failures and operating limits. Qualify the delivered package with exact artifacts, observed outcomes and limitations:

| Case | Required evidence |
| --- | --- |
| Standalone procedure | Qualification MUST exercise the README procedure for installation, operation, backup, reconstruction and replacement upgrades using the exact released artifacts, with company-specific repositories and tooling unavailable. For a package supporting external backup, the exercise MUST use an operator-supplied compatible repository and independently retained credentials and keys. |
| First initialization | Usable vanilla installation on empty owned state, both without a configured store and with a store containing no backup. |
| Normal restart | Existing state and identity survive without backup access, reinitialization or unnecessary restore. |
| Durable runtime intent | An intentional whole-application stop and selected replica counts survive same-installation configuration changes and coordinator restarts. Whole-application stop dominates component counts, stops the dedicated database and owned background work safely, and does not stop external/shared services. Scaling only the serving component to zero leaves its dedicated database available while the application remains enabled. Independent native component restarts neither require tandem restarts nor awaken a stopped application. Replacement uses explicitly selected target intent rather than copying source runtime state. |
| Source-independent restore | Create a point through the package, restore it on an empty target without the source or a second technical release command, verify data, identity and useful behavior, perform new work, then produce another usable recovery point. |
| Supported release transition | Each declared supported source data version completes the same native startup and data upgrade whether state is already present or restored. Replacement exercises source-independent reconstruction, including automatic intermediate versions where required. Their exact artifacts are available; failed replacement hops cannot affect the source or expose an incomplete target. Unsupported transitions and downgrades are refused without destructive fallback. |
| Failed transition and retry | Failed initialization, reconstruction or migration stays visible and stopped across restarts; ordinary retry on an independent target succeeds within the accepted data-loss boundary. Conflicting execution, stale completion and work overriding stop are excluded. |
| Observation and operation failures | Failed observation, configured-store lookup, damaged backups and native failures do not fall through to initialization. Backup and control-operation failures are distinguished from damaged application state; a lost acknowledgement with an unambiguously established outcome does not force reconstruction of an intact source. Intentional stop and unresolved state/authority remain respected. Established operation follows the declared observation-loss policy. |
| Foreign state boundary | Application failure does not reset shared or externally owned state. |
| Application acceptance | Agreed useful behavior is checked after every supported transition; process or native-operation success alone is insufficient. |

These cases prescribe no universal test runner. Reuse implementations where responsibilities actually coincide. An isolated passing case does not qualify the whole contract; evidence states which service-recovery conditions below were exercised.

## Service recovery and activation

Application reconstruction needs a usable environment, access paths and enforced production authority. The complete installation must supply them whether a human or automation executes the procedure. Safe activation is a present obligation, not work deferred until an installation controller exists.

### Inputs and authorization

Identify the installation, exact releases and effective configuration, a complete verified recovery point or authorized selection policy, protected credentials and keys, and the target profile. Record permitted interruption, data loss and treatment of the old installation's write authority. A changed target or risk outside that authorization requires a new decision. Decision time counts towards end-to-end interruption.

A replacement target receives explicitly selected new runtime intent; it does not blindly inherit the source's stop or replica settings. Its installation and reconstruction MUST work without discovering, contacting or retiring a predecessor. The operator owns source withdrawal, production activation and retirement through separately documented interfaces; preparing or starting the target does not perform or authorize those steps.

### Target and provider boundary

The target contract declares runtime and versions, compute and temporary reconstruction capacity, persistence semantics, connectivity, service endpoints and dependencies. Provider-specific provisioning establishes these capabilities without changing application recovery. The environment may be new or existing, but access, authorization and capacity must actually be usable within the recovery objective.

### Execution and result

Recovery procedures and any coordinator, bootstrap, artifacts, state, credentials and keys must survive the source failure or administrative domain being excluded. The executor cannot exist only inside the environment it must reconstruct. Normal service must not depend on its continuous availability.

For planned replacement, the operator checks inputs and target capabilities, closes production access, and has the package quiesce application work and create and verify a final consistent backup. Keep source writers closed throughout capture and the source ordinarily stopped afterward; capture must not briefly resume writers before that stop takes effect. The operator installs the independent destination, checks useful behavior, activates production access and only then removes the old installation under the retention decision. Capture requires the database and any other native backup prerequisites to remain available until capture is complete. New work and a subsequent usable backup confirm continuing operation on the destination.

Ordinary durable stop and explicit start are the preferred controls, not an irreversible source-withdrawal state or a separate cancellation protocol. If the switch is abandoned before the target has accepted production work or caused production effects, the operator may confirm the target is stopped and explicitly restart the intact source. A claimed need for additional lifecycle machinery must identify a concrete native gap and its operating consequences before implementation; do not infer it from safe-cutover requirements alone.

For source-loss recovery, the operator uses independently preserved inputs and the selected verified point, establishes the environment, restores and migrates in dependency order, validates applications, enforces write-authority transfer without relying on the unavailable source and activates access. Success means users can perform the agreed service with the required data and dependencies within authorized limits. Record actual recovery time, selected point, acceptance results and active resource identities. Human execution does not weaken any authority or evidence requirement below.

### Service authority and promotion

Promotion establishes one authoritative production generation. The predecessor must no longer accept production work or cause unauthorized effects through live dependencies. It may remain running with isolated state only if it cannot affect production or rejoin authoritative state without explicit reconciliation. Powering off the old machine is one possible enforcement mechanism, not a universal requirement.

For the declared failure model, the integration identifies:

- every write path, including direct access, existing connections, workers, schedulers and mirrors;
- external effects, systems and credentials, and how old authority is withdrawn at each boundary;
- enforcement for a reachable source and, where source loss is covered, without source-provider cooperation;
- how a returning predecessor is prevented from reclaiming authority;
- how interrupted promotion or a lost activation acknowledgement establishes the active generation before further action.

The application supplies knowledge of writers, effects and controls; infrastructure and dependency integrations enforce what it cannot enforce alone. DNS changes, workflow locks, authority records and expired leases are insufficient unless relevant access paths and resources enforce the decision.

Planned replacement may use confirmed source stop/drain and prevention of unintended restart. Provider-loss recovery needs independently prepared enforcement. Unreachability is not retirement; if authority cannot be withdrawn without the source, stop activation and report the missing capability. Safe refusal is not successful provider-loss recovery.

An isolated candidate may be prepared while the source runs. Before production activation, account for subsequent writes through final capture and reconstruction with renewed checks, or a supported catch-up path, within the authorized data-loss boundary. Selecting an older point accepts only the permitted loss of intervening work, not split-brain or silent merging of abandoned state. If the replacement may have accepted writes or produced effects, do not automatically reactivate the predecessor.

Evidence covers stale access, background effects, interrupted activation and return of the old generation within the claimed failure model. It identifies the active generation and observed enforcement. No universal lease protocol, watchdog or fencing product is prescribed.

## Provider-independent recovery execution contract

The additional, long-term automation goal is to execute the complete authorized service-recovery sequence without manual technical intervention. The current human-operated model need not automate that sequence; its application and service obligations above remain unchanged.

A provider adapter supplies and verifies the target through supported machine interfaces, returning resource identities, endpoints and protected access references. Establish that mapping during provider onboarding before promising hands-free recovery.

Execution retains enough durable intent and observed progress to resume safely or stop without ambiguous ownership or destructive repetition. Missing or inconsistent inputs fail closed. Routine technical steps must not require manual reconstruction; exceptions return the observed state and an explicit decision. Activation remains subject to the service-authority requirements above.

Exercise the complete claim with source access withheld, including provisioning, dependencies and user access. Independent backups alone are insufficient. Automatic incident detection and autonomous failover decisions remain separate service choices, not prerequisites for automatic execution after authorization.
