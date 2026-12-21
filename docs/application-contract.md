<!-- SPDX-License-Identifier: CC-BY-4.0 -->

# Application contract

This contract defines application behavior, independently usable procedures and their qualification. [Service recovery and activation](#service-recovery-and-activation) defines the technical handoff between the package and the operator when replacing an installation. The [philosophy](https://github.com/bartlapp/bartl-app/blob/main/docs/philosophy.md) explains the purpose. The [installation contract](https://github.com/bartlapp/bartl-app/blob/main/docs/installation-contract.md) owns installation-record semantics. Packages own their supported configurations, procedures and release evidence.

## Operating standard

This section is the authoritative definition of Bartl's operating standard ("Raised Bar"). Other documents link here rather than maintain separate definitions or summaries.

**Minimum necessary Bartl involvement across the complete operating path.** Apply this standard to existing requirements and mechanisms as well as proposed ones, in this order:

1. Does the supported operating scope require this outcome or obligation at all?
2. What do upstream and the existing platform already provide?
3. What concrete gap remains?
4. Can native configuration, native commands, a finite worker or a deliberate operator action close that gap more simply? Retain or add custom machinery only where necessary.

Apply this scrutiny recursively through implementation, charts, scripts and linked operator procedures. Existing code, passing tests, hypothetical future use, additional restriction and generic "safety" do not establish necessity or authorize new dependencies, privileges, operator obligations or failure policy. Challenge unnecessary requirements before implementing them. Failures within the declared supported failure model remain valid design inputs even if they have not occurred; speculation outside it does not.

Judge the complete path, not one component or its line count. Moving complexity between components, configuration, documentation and operator obligations is not simplification; neither is shifting necessary application-internal coordination onto the administrator. Preserve required protection and useful behavior, resolve uncertain native behavior before removing safeguards, and justify the remaining mechanism in the package design.

Use the selected package's defaults unless the supported operating or qualification scope requires a concrete deviation. Explain necessary deviations at the owning configuration or procedure; package-owned overrides of upstream defaults require the same justification.

Prepare required workstation tools and identities once; ordinary operation uses the prepared environment and native interfaces. Select genuine operator choices once, derive the remaining values and read retained choices when resuming.

Every sentence and command in technical documentation must supply a required input, a necessary action, a verifiable expectation or a decision-relevant condition.

The guidance corpus stays within a stated budget: philosophy, this contract, the installation contract and the operator manual together must not exceed 16,000 words, command blocks included; records and schemas are excluded. A rule that does not fit requires consolidation of existing guidance rather than corpus growth. Raising the budget is an explicit decision, not an accretion default.

A shared helper script is versioned and tested with its owning repository and may remove genuinely repeated commodity steps from procedures. A helper MUST NOT become necessary for a documented procedure: the procedure remains authoritative and executable without it, and a helper's result stays checkable through the same visible native commands.

**Greenfield scope.** Bartl has no existing customer installations requiring backward compatibility. Every new installation and replacement uses one current installation model. Do not introduce legacy layouts, compatibility branches, migration or adoption of earlier installation/controller state for hypothetical users. Supporting a different scope requires an explicit decision; existing code or documentation does not establish that requirement. Resuming the current model and reconstructing supported application data from backup do not require a second installation model.

When this standard changes, review the affected implementations, procedures and checks for consistency. Qualification evidence remains bound to the assessed revisions, scope and standard; it does not certify later changes.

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

#### Responsibility boundaries

The operator, the Bartl package and upstream have distinct responsibilities. This is not a mandatory call chain through a controller.

**Operator and package.** People choose the destination, release, configuration, timing, runtime intent and accepted risk. The human operator supplies the declared environment and external dependencies and owns cross-application coordination, source isolation or STONITH, production activation and handling a returning source, for both planned replacement and disaster recovery. The package supplies reliable ordinary stop, consistent capture, automatic reconstruction and supported native migration, and truthful status of its own work. It does not discover, contact or retire a predecessor, or prove that predecessor's exclusion. Its logical application includes dedicated databases and workers; consuming a shared or external service does not give it authority over that service. The [service procedure](#service-authority-and-promotion) applies this boundary without turning operator responsibility into a package prerequisite.

**Package and upstream.** The application and platform retain the work their native initialization, migration, capture, restore, exclusion and process-control mechanisms already provide. The package connects them only where justified by the [operating standard](#operating-standard).

**Package and controller.** A Bartl package is the complete delivered operating capability: native integrations, configuration, executable components and operator procedures. A controller is optional and is only one possible component. Assign it application-specific coordination across resources and events that requires a durable coordinator and is not already provided by the application or platform. Finite work may run in a worker using native tools; supported operator procedures may invoke native tools directly. Neither automation nor membership in the package alone justifies routing work through a controller.

#### State and execution

Inventory all owned mutable data and metadata, their consistency relationships and the external dependencies required for operation and recovery. Consuming a shared service does not authorize resetting it. A stateless application declares an empty persistence inventory rather than inventing backup work.

The application or its maintained operating package owns consistent capture, reconstruction, migration and application-level verification within these responsibility boundaries.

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

Distinguish routine capture from final capture. When backup is supported, the package MUST also support scheduled, unattended routine capture producing complete, verified points without operator presence. Routine consistency comes from the application's upstream consistency model, declared and qualified as the package's capture profile: a native transactional export, a settled-work boundary established through native controls, or temporary quiescence that the upstream model requires for a consistent point. Such quiescence is part of the capture procedure, declared in the supported profile, temporary and within declared operating limits, and limited to what upstream consistency requires; it is not a deliberate operator stop. Afterwards, two independent gates govern. The paused runtime resumes whenever current run intent permits, even when access was withdrawn during capture, since internal operation with access withheld remains allowed. Access restoration is separate: only access the capture itself closed is restored, and only while still authorized — never undoing an operator's intentional stop, including one arriving during quiescence, and never restoring access that was withdrawn during capture. Exclusive write authority and stopping writers first are final-capture requirements of planned replacement, not conditions of routine capture. A routine point is an ordered snapshot; selecting it accepts only the intervening work the authorized data-loss boundary permits. Suspending and restoring the routine schedule is retained configuration through the package's documented interface.

The backup system stores, protects, retains and retrieves captured data. It need not understand application schema or migration logic. It must provide:

- durable, integrity-verifiable storage and multiple unambiguously selectable points;
- reliable retention, controlled deletion and protection against deletion or overwrite by compromised production credentials;
- independence from production's relevant failure and administrative domain;
- encryption, independent keys and recovery without the source installation;
- automatable interfaces, detectable incomplete backups and failures, and complete handover to a successor provider.

An external path or object store can meet this boundary if it satisfies the required independence, access, encryption, retention and regulatory conditions. Versioning is insufficient when production credentials can erase every version. A storage label does not establish compliance. No application-aware backup server or workflow platform follows from these requirements.

### Supported configuration and catalogue evidence

Start with one justified configuration. Record supported releases and transitions, persistence, the routine-capture profile, target requirements, covered failures and operating limits. Qualify the delivered package with exact artifacts, observed outcomes and limitations:

| Case                               | Required evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Standalone procedure               | Qualification MUST exercise the README procedure for installation, operation, backup, reconstruction and replacement upgrades using the exact released artifacts, with company-specific repositories and tooling unavailable. For a package supporting external backup, the exercise MUST use an operator-supplied compatible repository and independently retained credentials and keys.                                                                                                                                                                                                                                                |
| First initialization               | Usable vanilla installation on empty owned state, both without a configured store and with a store containing no backup.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Normal restart                     | Existing state and identity survive without backup access, reinitialization or unnecessary restore.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Durable runtime intent             | An intentional whole-application stop and selected replica counts survive same-installation configuration changes and coordinator restarts. Whole-application stop dominates component counts, stops the dedicated database and owned background work safely, and does not stop external/shared services. Scaling only the serving component to zero leaves its dedicated database available while the application remains enabled. Independent native component restarts neither require tandem restarts nor awaken a stopped application. Replacement uses explicitly selected target intent rather than copying source runtime state. |
| Source-independent restore         | Create a point through the package, restore it on an empty target without the source or a second technical release command, verify data, identity and useful behavior, perform new work, then produce another usable recovery point.                                                                                                                                                                                                                                                                                                                                                                                                     |
| Supported release transition       | Each declared supported source data version completes the same native startup and data upgrade whether state is already present or restored. Replacement exercises source-independent reconstruction, including automatic intermediate versions where required. Their exact artifacts are available; failed replacement hops cannot affect the source or expose an incomplete target. Unsupported transitions and downgrades are refused without destructive fallback.                                                                                                                                                                   |
| Failed transition and retry        | Failed initialization, reconstruction or migration stays visible and stopped across restarts; ordinary retry on an independent target succeeds within the accepted data-loss boundary. Conflicting execution, stale completion and work overriding stop are excluded.                                                                                                                                                                                                                                                                                                                                                                    |
| Observation and operation failures | Failed observation, configured-store lookup, damaged backups and native failures do not fall through to initialization. Backup and control-operation failures are distinguished from damaged application state; a lost acknowledgement with an unambiguously established outcome does not force reconstruction of an intact source. Intentional stop and unresolved state/authority remain respected. Established operation follows the declared observation-loss policy.                                                                                                                                                                |
| Scheduled routine capture          | A scheduled, unattended capture produces a complete, verified point consistent by the application's upstream model, without operator presence; any quiescence that model requires is declared in the package's capture profile, temporary and within declared operating limits. Qualification observes normal resume, a stop arriving during quiescence, and an access-only withdrawal during quiescence: the paused runtime resumes whenever current run intent permits, even with access withdrawn, while only capture-owned access is restored and only while still authorized; scheduled work never undoes an operator's intentional stop nor restores access the capture did not itself close or that was withdrawn during capture. A schedule restored after suspension or planned replacement actually fires.                                                                                                                                                                                                                                                                                                                                                        |
| Foreign state boundary             | Application failure does not reset shared or externally owned state.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Application acceptance             | Agreed useful behavior is checked after every supported transition; process or native-operation success alone is insufficient.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |

These cases prescribe no universal test runner. Reuse implementations where responsibilities actually coincide. An isolated passing case does not qualify the whole contract. Evidence identifies the package behavior and operator actions actually exercised; package-internal interruption safety is distinct from interrupted production cutover or a returning predecessor. Those cross-installation scenarios are not general package-qualification requirements; see the [service boundary](#service-authority-and-promotion).

### Start a new implementation

Work through these steps in order for one selected application, and review the first complete path before extending it or starting a second.

1. **Select the supported configuration.** Choose one release, persistence, routine-capture profile, dependencies and target requirements, and declare the supported source backup/data versions as [Supported configuration and catalogue evidence](#supported-configuration-and-catalogue-evidence) requires. The target is Kubernetes unless the supported configuration explicitly states otherwise; Base clusters are the reference target, not an implicit additional dependency, and [standalone operation](#standalone-operation) remains required. Separate owned mutable state, derived or disposable state, immutable software and target configuration, and identify the external keys and dependencies recovery needs. Establish the useful behavior that must survive reconstruction, the covered failures, and the permitted interruption and data loss.

2. **Establish the native procedure.** For startup, capture, restore and the selected upgrade, identify from upstream documentation and source the native commands and prerequisites, the processes that must run, drain or stop, the state and external effects they may change, and their success signals; exercise uncertain behavior instead of assuming it. Establish what failure leaves behind and how an administrator retries safely. A successful container start does not establish a usable procedure: native initialization or migration may have to complete before ordinary access is permitted. The operator selects the destination release; the package declares compatible source versions and runs any required intermediate native versions itself, whether data is already present or restored.

3. **Add only the missing coordination.** Where the native procedure leaves a necessary gap or operator action under the [operating standard](#operating-standard), assign its implementation through the [responsibility boundaries](#responsibility-boundaries): one owner per state-changing step, using native transactions, exclusion, supervision and readiness, and adding only what connects them into the procedure. Apply the [application responsibilities](#application-responsibilities) to the actual procedure, and explain the chosen failure and stop behavior rather than copying another package's guard. Neither an automatic repair engine nor a supervisor with authority to stop a healthy application follows from the need to coordinate native work.

4. **Deliver and qualify.** Follow [Package delivery and qualification method](#package-delivery-and-qualification-method).

**Done gate.** The implementation is done for the exact release and profile when every applicable [contract evidence case](#supported-configuration-and-catalogue-evidence) is implemented and qualified with the exact released artifacts, and the observed results and consequential limits are recorded in the package's records. Anything less is not done. Evidence and limits belong to the records, not to a compliance list in the package README.

### Package delivery and qualification method

The package README owns the operator walkthrough. Organize each procedure around one operator task and its starting conditions, with visible native commands in execution order and the useful result to check. Keep ordinary operation separate from first-time preparation, migration, repair and qualification-only actions. Name the shell and working directory. Each operation has one owning procedure; link shared prerequisites rather than duplicating them. A handoff names its entry point, required inputs, expected outputs and continuation.

Qualification exercises the actual package and administrator interface against every applicable contract evidence case, using the exact immutable artifacts operators obtain. Source-tested code does not qualify a published package. Follow the documented procedure literally, including its handoffs. If a step is missing, fails or contradicts another procedure, stop the affected path and expose the defect before improvising a workaround; a successful installation achieved through undocumented intervention does not qualify the recipe. Changes to agreed behavior, scope, failure assumptions, authorization or operating limits require an explicit decision. Approval to change a prerequisite does not retroactively validate a failed exercise; re-establish the starting conditions and repeat the affected path.

Keep qualification-only actions separate from the ordinary procedure being qualified. A backup-endpoint outage, retained-state reinstall or inspection of synthetic data can establish a particular capability without becoming a prerequisite for every restart or replacement. Qualification accounts and functional probes must not become startup dependencies.

Candidate storage and stable publication are separate operations. Before starting a disposable builder, select durable custody for images and chart archives. Retain the exact artifact bytes, checksums and source identity in the package's draft release record and verify independent retrieval before relying on that custody. Candidate publication does not imply qualification; draft artifacts must not enter normal stable selection. Qualification consumes those retained bytes. Once the required checks pass, publish the unchanged artifacts to their stable destination, add the qualified results and limits to the same release record, and publish the release. Never overwrite existing versions, rebuild between qualification and publication, or infer permission to change access or visibility. Package procedures own stable destinations, candidate tags and acquisition commands.

Keep repeatable checks in source, raw output outside Git, and exact artifact identities, observed results and consequential limits in the release/integration record. Do not create per-session evidence files or qualification reports. Keep historical limits attached to their exact releases, outside current instructions. Preserve exact candidates selected for delivery until qualification and verified durable publication; then dispose of superseded binaries, downloaded tools, lab credentials and raw working output within the agreed cleanup scope. Calling material "evidence" is not itself a retention reason.

Test the claimed failure boundary: another namespace does not establish survival of host or provider loss, and a successful planned replacement does not qualify source-loss recovery. Renew affected evidence when the package changes. Purely editorial or routing changes require document verification, not an unrelated deployment exercise.

## Service recovery and activation

Application reconstruction needs a usable environment, access paths and enforced production authority. The operator supplies these through the infrastructure and dependency interfaces; the package supplies its application-specific procedures and controls.

### Inputs and authorization

Identify the installation, exact releases and effective configuration, a complete verified recovery point or authorized selection policy, protected credentials and keys, and the target profile. Record permitted interruption, data loss and treatment of the old installation's write authority. A changed target or risk outside that authorization requires a new decision. Decision time counts towards end-to-end interruption.

A replacement target receives explicitly selected new runtime intent; it does not blindly inherit the source's stop or replica settings. Its installation and reconstruction MUST work without discovering, contacting or retiring a predecessor, or requiring proof of predecessor exclusion. Preparing or starting the target does not perform or authorize production activation.

### Target and provider boundary

The target contract declares runtime and versions, compute and temporary reconstruction capacity, persistence semantics, connectivity, service endpoints and dependencies. Provider-specific provisioning establishes these capabilities without changing application recovery. The environment may be new or existing, but access, authorization and capacity must actually be usable within the recovery objective.

### Execution and result

Recovery procedures and any coordinator, bootstrap, artifacts, state, credentials and keys must survive the source failure or administrative domain being excluded. The executor cannot exist only inside the environment it must reconstruct. Normal service must not depend on its continuous availability.

For planned replacement, the operator checks inputs and target capabilities, closes production access, and has the package quiesce application work and create and verify a final consistent backup. Keep source writers closed throughout capture and the source ordinarily stopped afterward; capture must not briefly resume writers before that stop takes effect. The operator installs the independent destination, checks useful behavior, activates production access and only then removes the old installation under the retention decision. Capture requires the database and any other native backup prerequisites to remain available until capture is complete. New work and a subsequent usable backup confirm continuing operation on the destination.

Ordinary durable stop and explicit start are the preferred controls, not an irreversible source-withdrawal state or a separate cancellation protocol. If the switch is abandoned before the target has accepted production work or caused production effects, the operator may confirm the target is stopped and explicitly restart the intact source. A claimed need for additional lifecycle machinery must identify a concrete native gap and its operating consequences before implementation; do not infer it from safe-cutover requirements alone.

For source-loss recovery, the operator uses independently preserved inputs and the selected verified point, establishes the environment, restores and migrates in dependency order, and validates applications. Source isolation and production activation remain the operator's responsibility under the boundary below; the package's reconstruction does not require control of the lost source. Success means users can perform the agreed service with the required data and dependencies within authorized limits. Retain the selected reconstruction input and required resource/access bindings in the installation record. Determine current authority and readiness through native interfaces, not copied workflow states or acceptance flags. Recovery timings and qualification results, when required by the agreed exercise or service-level scope, belong to that assessment rather than the installation inventory.

### Service authority and promotion

The human operator decides and carries out production cutover. Before activating the replacement, the operator is responsible for ensuring that the old installation cannot continue or resume production work, including background effects. This may use ordinary stop, power-off or suitable isolation; DNS changes or unreachability alone do not establish it. The package documents its own writers, external effects, stop boundaries and status commands so the operator can perform that work. It neither implements nor certifies cross-installation exclusion.

For planned replacement, keep the source ordinarily stopped after final capture, check the target, activate it and then remove the source under the retention decision. For disaster recovery, use independently available inputs without requiring access to the source. The operator remains responsible for source isolation and any returning source; if safe production activation cannot be established, the operator must withhold it. This does not block target reconstruction or require a package-owned fencing interface.

After an interrupted cutover or a lost activation acknowledgement, the operator establishes the actual service state before continuing. Use the packages' ordinary status and control interfaces and the installation's access controls. This is an operating responsibility, not a requirement for a distributed handover protocol, an additional restore-release command or automatic reconciliation of competing installations.

An isolated candidate may be prepared while the source runs. Before production activation, account for subsequent writes through final capture and reconstruction with renewed checks, or a supported catch-up path, within the authorized data-loss boundary. Selecting an older point accepts only the permitted loss of intervening work, not split-brain or silent merging of abandoned state. If the replacement may have accepted writes or produced effects, do not automatically reactivate the predecessor.

Package qualification verifies the package-owned behavior above, including intentional stop, consistent capture and safe handling of interrupted internal work. The ordinary reference exercise records the operator's actual source retirement and activation actions; it need not inject a returning predecessor or interrupted production cutover. Neither package qualification nor that exercise claims automatic failover or technically enforced protection against a returning source. A separately agreed service-level guarantee requires its own defined scope and evidence, not an implicit extension of the package contract.
