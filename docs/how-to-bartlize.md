<!-- SPDX-License-Identifier: CC-BY-4.0 -->

# How to bartlize an application

Turn the application-specific work a competent administrator would perform using upstream procedures into a maintained operating package.

The [application contract](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md) defines the behavior. This guide explains how to implement it, without prescribing Kubernetes or a shared runtime.

Apply the contract's [Operating standard ("Raised Bar")](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md#operating-standard) through the development procedure below and the selected implementation's interface. Administrators start with the [Operator manual](https://github.com/bartlapp/bartl-app/blob/main/docs/operator-workstation.md) and their selected package README. Shared procedures live in the `bartlapp` repositories and their referenced upstream documentation; actual installation values and protected inputs stay separate from shared source.

The [installation contract](https://github.com/bartlapp/bartl-app/blob/main/docs/installation-contract.md) owns installation-record semantics. Base and selected package procedures own executable infrastructure and package interfaces.

## Start with one supported configuration

Name the release, persistence, dependencies, target requirements and supported source backup/data versions. Support reconstruction and replacement on an independent target through the same reconstruction procedure used for disaster recovery. Whether data is already present or restored, run the same native startup and data-upgrade procedure for the selected release. Establish the useful behavior that must survive reconstruction, covered failures, permitted interruption and data loss, and the dependencies and operating effort the team can accept.

Separate owned mutable state, derived or disposable state, immutable software and target configuration. Identify external keys and dependencies needed for recovery.

## Establish the native procedure

For startup, capture, restore and the selected upgrade, identify the native commands and prerequisites, which processes must run, drain or stop, the state they may change, and their success signals. Establish what failure leaves behind and how an administrator can retry safely.

Use upstream documentation and source, then exercise uncertain behavior. Reuse exact-version evidence where it answers the question. A successful container start does not establish a usable application procedure. Native initialization or migration may need to run internally before ordinary access is permitted; observe enough to choose and complete that procedure, not to certify the entire schema.

The operator selects the destination release, not a sequence of intermediate releases. The package declares compatible source backup/data versions and automatically runs any intermediate native versions needed for those supported transitions, whether the data was already present or restored. Retain independently obtainable immutable artifacts for every required hop. During replacement, intermediate work stays on independent target state; its failure must neither change the source nor expose an incomplete destination.

## Add only the missing coordination

After establishing a necessary native gap or operator action under the [operating standard](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md#operating-standard), assign its implementation through the contract's [responsibility boundaries](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md#responsibility-boundaries).

Assign each state-changing step one owner. Use native transactions, exclusion, supervision and readiness; add only what connects them into the procedure. Identify observations required to begin work and guarantees needed to continue it. Explain the chosen failure and stop behavior rather than copying another package's guard.

Apply the contract's [failure, retry and publication boundaries](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md#application-responsibilities) to the actual procedure. Keep authoritative state recoverable and diagnostics available. Neither an automatic repair engine nor a supervisor with authority to stop a healthy application follows from the need to coordinate native work.

Review the first complete path before extending it.

## Deliver a usable package

Write a direct operator walkthrough for a competent administrator. Organize each procedure around one operator task and its starting conditions, with visible native commands in execution order and the useful result to check. Keep ordinary operation separate from first-time preparation, migration and repair. Present exceptions where they apply.

Name the shell and working directory, including remote-shell exits and prompt boundaries needed for context activation. Preserve unrelated installation entries. Use retained inputs when resuming rather than repeating creation.

Each operation has one owning procedure. Link shared prerequisites rather than duplicate them. A handoff names its entry point, required inputs, expected outputs and continuation; the operator must not assemble fragments from unrelated sections. Package recipes remain usable without the company Customer Journey. Release, installation identity, effective configuration and protected-input references must suffice to invoke the ordinary interface.

A deliberately broad qualification exercise is not excessive merely because it covers many cases; its checks do not become obligations of ordinary operation.

Define stop and removal alongside installation. If removal retains state for reuse, exercise authorized reinstall without admitting a competing predecessor. Retained data alone does not establish that procedure. Keep the coordination needed to finish removal available until its work is done.

For replacement, translate the [service-authority requirements](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md#service-authority-and-promotion) into concrete operator actions for source write withdrawal, final verified capture, target installation, useful acceptance, production activation and final retirement. Preparing a candidate and promoting it are different operations. The target package performs its own initialization, restore and migration without discovering, contacting or retiring a predecessor; source and activation steps belong to the operator's service procedure.

Prefer the application's ordinary durable stop and explicit start for the source. Automate quiescence and capture without reopening writers before the stop takes effect; do not turn that sequencing requirement into a separate irreversible withdrawal/cancellation protocol. Additional lifecycle machinery needs a demonstrated native gap and an explicit decision about its operating consequences. A failed backup or missing control acknowledgement is not, by itself, a failed application-data migration: preserve usable source state, establish the actual outcome and respect stop. Do not require reconstruction of a known-intact source merely to resolve control bookkeeping.

## Qualify the delivered path

Exercise the actual package and administrator interface against every applicable [contract evidence case](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md#supported-configuration-and-catalogue-evidence). Qualification accounts and functional probes must not become startup dependencies.

Keep qualification-only actions separate from the ordinary procedure being qualified. A backup-endpoint outage, retained-state reinstall or inspection of synthetic data in an archive can establish a particular capability without becoming a prerequisite for every restart or replacement. Preserve those cases in qualification where applicable, with explicit inputs and dependent checks; do not make an operator repeat them merely to use an already qualified procedure.

Follow the documented procedure literally, including its handoffs. If a step is missing, fails or contradicts another procedure, stop the affected path and expose the defect before improvising a workaround. Changes to the agreed behavior, scope, failure assumptions, authorization or operating limits require an explicit decision. Corrections that restore the agreed behavior within those boundaries do not require renewed approval; correct the responsible procedure or implementation, verify the correction and repeat the affected path. A successful installation achieved through undocumented intervention does not qualify the recipe.

Approval to change a prerequisite does not retroactively validate the failed exercise. Re-establish the starting conditions and repeat the affected path before claiming qualification.

Qualify the same immutable artifacts operators obtain. Source-tested code does not qualify a published package. Keep repeatable checks in source, raw output outside Git, and exact artifact identities, observed results and consequential limits in the release/integration description. Do not create per-session evidence files or qualification reports. Keep historical limits attached to their exact releases, outside current instructions.

Preserve exact candidates selected for delivery until qualification and verified durable publication. Once artifact identities, selected results and material limits are retained in the existing release/integration record and the artifacts are durably published, dispose of superseded binaries, downloaded tools, lab credentials and raw working output within the agreed cleanup scope, unless a specific continuing obligation requires them. A rejected or abandoned candidate need not be published: preserve any still-needed findings and referenced source versions in their owning carriers, then dispose of its temporary artifacts under the agreed scope. Calling material “evidence” is not itself a retention reason.

Candidate storage and stable publication are separate operations. Before starting a disposable builder, select durable custody for images and chart archives. Retain the exact artifact bytes, checksums and source identity in the package's draft release record and verify independent retrieval before relying on that custody. Candidate publication does not imply qualification; draft artifacts must not enter normal stable selection. The selected package procedure owns registry-specific candidate tags and upload commands.

Qualification consumes those retained bytes. Once the required checks pass, publish the unchanged artifacts to their stable destination, add the qualified results and limits to the same release record, and publish the release. Verify independent artifact acquisition and the released operating path separately. Authorization may cover this entire bounded sequence; an additional human approval is required only where the authorization reserves it or an unresolved exception changes the agreed boundaries. Never overwrite existing versions, rebuild between qualification and publication, or infer permission to change access or visibility. Package procedures own stable destinations and acquisition commands.

Test the claimed failure boundary: another namespace does not establish survival of host or provider loss, and a successful planned replacement does not qualify source-loss recovery. Apply the contract's [service responsibility and qualification boundary](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md#service-authority-and-promotion): verify package-internal interruption safety and record the operator actions actually exercised, without adding returning-source or interrupted-cutover scenarios as general package or reference-exercise obligations. Blue/green success alone does not qualify the application contract. Renew affected evidence when the package changes. Purely editorial or routing changes require document verification, not an unrelated deployment exercise.

## Kubernetes operating packages

Temporary migration redirect: Base and selected package READMEs own executable Kubernetes and Helm procedures. The [application contract](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md#state-and-execution) owns runtime intent, and the [installation contract](https://github.com/bartlapp/bartl-app/blob/main/docs/installation-contract.md) owns installation-record semantics.

## Installation inputs

Temporary migration redirect: see the [installation contract](https://github.com/bartlapp/bartl-app/blob/main/docs/installation-contract.md).

### One installation record

Temporary migration redirect: see [identity and administrative boundaries](https://github.com/bartlapp/bartl-app/blob/main/docs/installation-contract.md#identity-and-administrative-boundaries) and [deployment and recovery-point semantics](https://github.com/bartlapp/bartl-app/blob/main/docs/installation-contract.md#deployment-and-recovery-point-semantics).

### Versioned resource contract

Temporary migration redirect: see [schema and validation boundaries](https://github.com/bartlapp/bartl-app/blob/main/docs/installation-contract.md#schema-and-validation-boundaries).

### Working files and protected storage

Temporary migration redirect: see the [Operator manual](https://github.com/bartlapp/bartl-app/blob/main/docs/operator-workstation.md) and [Installation access](https://github.com/bartlapp/bartl-app/blob/main/docs/installation-access.md).

### Helm configuration and connections

Temporary migration redirect: see [service configuration and connections](https://github.com/bartlapp/bartl-app/blob/main/docs/installation-contract.md#service-configuration-and-connections) and the selected package README.

#### Defaults and validation

Temporary migration redirect: see [service configuration and connections](https://github.com/bartlapp/bartl-app/blob/main/docs/installation-contract.md#service-configuration-and-connections).

#### Information exchanged between services

Temporary migration redirect: see [service configuration and connections](https://github.com/bartlapp/bartl-app/blob/main/docs/installation-contract.md#service-configuration-and-connections).

## Operate and hand over an installation

Temporary migration redirect: see [service recovery and activation](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md#service-recovery-and-activation) and [operator access changes](https://github.com/bartlapp/bartl-app/blob/main/docs/installation-access.md#change-an-operators-access).

## Worked example: Keycloak

Temporary migration redirect: [Keycloak's design](https://github.com/bartlapp/bartl-keycloak/blob/main/DESIGN.md) and README own that package example.
