<!-- SPDX-License-Identifier: CC-BY-4.0 -->

# How to bartlize an application

Turn the application-specific work a competent administrator would perform using upstream procedures into a maintained operating package. Preserve the application's native work; automate only the missing steps and necessary coordination, not a parallel lifecycle.

The [application contract](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md) defines the behavior. This guide explains how to implement it, without prescribing Kubernetes or a shared runtime.

Developers start with the procedure below, then the selected implementation's interface. Administrators start with the [Operator manual](https://github.com/bartlapp/bartl-app/blob/main/docs/operator-workstation.md) and their selected package README. Shared procedures live in the `bartlapp` repositories and their referenced upstream documentation; actual installation values and protected inputs stay separate from shared source.

## Start with one supported configuration

Name the release, persistence, dependencies, target requirements and supported source backup/data versions. Support reconstruction and replacement on an independent target through the same reconstruction procedure used for disaster recovery. This does not require compatibility updates for old deployment resources, CRs or controller state, and it does not prohibit native migration of existing application data. Whether data is already present or restored, run the same native startup and data-upgrade procedure for the selected release. Establish the useful behavior that must survive reconstruction, covered failures, permitted interruption and data loss, and the dependencies and operating effort the team can accept. Choose the smallest native procedure meeting those limits, counting implementation, operation and maintenance. Start with a configuration someone needs, not a speculative compatibility matrix.

Separate owned mutable state, derived or disposable state, immutable software and target configuration. Identify external keys and dependencies needed for recovery.

## Establish the native procedure

For startup, capture, restore and the selected upgrade, identify the native commands and prerequisites, which processes must run, drain or stop, the state they may change, and their success signals. Establish what failure leaves behind and how an administrator can retry safely.

Use upstream documentation and source, then exercise uncertain behavior. Reuse exact-version evidence where it answers the question. A successful container start does not establish a usable application procedure. Native initialization or migration may need to run internally before ordinary access is permitted; observe enough to choose and complete that procedure, not to certify the entire schema.

The operator selects the destination release, not a sequence of intermediate releases. The package declares compatible source backup/data versions and automatically runs any intermediate native versions needed for those supported transitions, whether the data was already present or restored. Retain independently obtainable immutable artifacts for every required hop. During replacement, intermediate work stays on independent target state; its failure must neither change the source nor expose an incomplete destination.

## Add only the missing coordination

Apply the contract's [responsibility boundaries](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md#responsibility-boundaries) to each proposed mechanism. Identify the operator action or native gap before choosing its implementation owner.

Put that rationale beside the mechanism in the application's design. If neither a necessary action nor a native gap can be identified, omit the mechanism. A failure within the declared supported failure model is a valid design input even if it has not occurred yet. Speculation outside that model is not. Challenge an expansive acceptance criterion rather than build a subsystem to satisfy it.

Assign each state-changing step one owner. Use native transactions, exclusion, supervision and readiness; add only what connects them into the procedure. Identify observations required to begin work and guarantees needed to continue it. Explain the chosen failure and stop behavior rather than copying another package's guard.

Apply the contract's [failure, retry and publication boundaries](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md#application-responsibilities) to the actual procedure. Keep authoritative state recoverable and diagnostics available. Neither an automatic repair engine nor a supervisor with authority to stop a healthy application follows from the need to coordinate native work.

Review the first complete path before extending it. Existing code and passing tests establish neither a mechanism's necessity nor permission to add dependencies, privileges, operator steps or failure policy.

Assess the whole operating path: controller, workers, entrypoints, chart logic and administrator commands. A controller's existence or a passing test does not justify its mechanisms. Moving complexity between these owners is not simplification. Prefer the simplest complete use of native capabilities that preserves the required behavior and operator experience; record unresolved native-behavior questions before removing safeguards.

## Deliver a usable package

Write a direct operator walkthrough for a competent administrator. Organize each procedure around one operator task and its starting conditions, with visible native commands in execution order and the useful result to check. Keep ordinary operation separate from first-time preparation, migration and repair. Present exceptions where they apply, without making their machinery part of the normal path. Keep implementation explanations only where they change an operator's choice, action or interpretation of the result. Keep consequential safeguards; do not turn the recipe into a defensive provisioning program or hide it behind a management wrapper.

Select genuine operator choices once, derive the remaining values and read retained choices when resuming. Creation is not a repair path. Name the shell and working directory, including remote-shell exits and prompt boundaries needed for context activation. Preserve unrelated installation entries.

Each operation has one owning procedure. Link shared prerequisites rather than duplicate them. A handoff names its entry point, required inputs, expected outputs and continuation; the operator must not assemble fragments from unrelated sections. Package recipes remain usable without the company Customer Journey. Release, installation identity, effective configuration and protected-input references must suffice to invoke the ordinary interface.

Review the necessity of those prerequisites and steps recursively through linked procedures, for the selected operation and intended administrator. Delegation does not justify an otherwise unnecessary requirement. Successful execution establishes that the path works, not that every imposed step belongs in it; a deliberately broad qualification exercise is not excessive merely because it covers many cases.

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

Candidate storage and stable publication are separate operations. Before starting a disposable builder, select durable custody for both images and chart archives. With authorized GitHub/GHCR access, upload images to their existing package repositories under unused candidate tags, keeping the chart's digest references unchanged. Retain the exact chart archive, checksums and source identity in a draft release in the package's source repository. Verify independent retrieval before relying on that custody. Public candidate images do not imply qualification; draft charts must not enter normal stable selection.

Qualification consumes those retained bytes. Once the required checks pass, publish the unchanged chart to its stable OCI destination, add the qualified results and limits to the same release record, and publish the release. Verify anonymous chart/image acquisition and the released operating path separately. Authorization may cover this entire bounded sequence; an additional human approval is required only where the authorization reserves it or an unresolved exception changes the agreed boundaries. Never overwrite existing versions, rebuild between qualification and publication, or infer permission to change access or visibility.

Test the claimed failure boundary: another namespace does not establish survival of host or provider loss, and a successful planned replacement does not qualify source-loss recovery. Apply the contract's [service responsibility and qualification boundary](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md#service-authority-and-promotion): verify package-internal interruption safety and record the operator actions actually exercised, without adding returning-source or interrupted-cutover scenarios as general package or reference-exercise obligations. Blue/green success alone does not qualify the application contract. Renew affected evidence when the package changes. Purely editorial or routing changes require document verification, not an unrelated deployment exercise.

## Kubernetes operating packages

The current Keycloak, Paperless, Forgejo and Restic packages use Kubernetes and Helm. This is their selected implementation, not a requirement for every Bartl application. Start from a package's supported profile and native procedures, not by copying its controller wholesale. [Keycloak's design](https://github.com/bartlapp/bartl-keycloak/blob/main/DESIGN.md) explains one implementation; the other packages document their different state and capture boundaries.

In this packaging implementation, Helm selects the package and retained static configuration; it is not a universal Bartl requirement or a prohibition on supported direct configuration edits. The application custom resource (CR) owns durable runtime intent. Its creation procedure initializes that intent once; same-installation configuration changes and controller restarts MUST preserve it. Helm manifests omit live `running` and `replicas`, including operational overrides. The current packages create the complete CR before installing its controller, then use Helm 4 client-side installation and static updates (`--server-side=false`, with `--reset-values` for upgrades). Release membership labels and annotations permit adoption; they do not transfer Kubernetes field-manager ownership. Packages must support replacement without assuming a compatible `helm upgrade` of old deployment resources or controller state. This resource boundary does not change or prohibit the native data upgrade.

Apply the contract's [controller responsibility boundary](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md#responsibility-boundaries), rather than treating this architecture as its justification. The current packages use namespace-scoped controllers to reconcile workloads, finite native Jobs and access. Keep intent, observed generation and completed operation distinct; a successful Helm command is not application acceptance.

Routine stop, start, scale, status and component restart use native Kubernetes interfaces without chart acquisition, connection rendering or edits to local installation values. The controller remains available while the application is stopped. Package acquisition belongs to installation, replacement and deliberate static-configuration work.

Client-side updates patch changes and removals between the previous and desired release manifests. Runtime fields omitted from both remain untouched. This is not concurrent-writer conflict protection or arbitrary drift repair: an unchanged Helm value does not undo a direct CR edit. Supported recovery/withdrawal edits remain valid and must have an explicit return path; exclude conflicting configuration work while those temporary edits are active. Prepared Secrets and controller-generated resources retain their separate procedures and ownership.

Implement the contract's [runtime and stop boundaries](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md#application-responsibilities) through the application CR. Source and replacement use the same API with independent management resources and storage; do not introduce replacement-specific CRDs. Package design owns component counts, resource names and placement conventions.

The CRD is cluster-wide: its served API must work for the package/controller versions that need it during replacement. If those APIs cannot coexist safely, require a new target cluster rather than adding mandatory conversion, compatibility shims or adoption of old management state. The target installs new management resources and reconstructs supported application data from backup.

New installations and replacement targets resolve latest stable once through native package acquisition and retain the exact artifact selection. Resumption reuses it; an incompatible stable interface blocks the operation rather than silently selecting a prerelease. Candidates and prereleases belong to explicit qualification. Use procedures matching the resolved release. Package instructions and release records own supported profiles and limits: [Keycloak](https://github.com/bartlapp/bartl-keycloak), [Paperless](https://github.com/bartlapp/bartl-paperless), [Restic](https://github.com/bartlapp/bartl-restic) and [Forgejo](https://github.com/bartlapp/bartl-forgejo). Follow the shared [documentation ownership rule](https://github.com/bartlapp/bartl-app/blob/main/AGENTS.md#documentation-ownership).

Use generation-aware native condition waits. For these packages, `kubectl wait --for=condition=Ready` (or `Stopped`) checks the condition's `observedGeneration` against the live object's generation; see [kubectl's condition implementation](https://github.com/kubernetes/kubectl/blob/v0.36.3/pkg/cmd/wait/condition.go). Do not first freeze a generation number and wait for equality with it: reconciliation can advance the generation before that wait completes. Retain package-specific result, identity and drainage checks after the condition wait.

Runtime, storage semantics, networking, TLS, credentials and capacity must satisfy each selected package. The operator chooses cluster boundaries and any HA, replicated storage or database failover from the installation's access and failure requirements. [base-k3s](https://github.com/bartlapp/base-k3s) separates Hetzner or Proxmox VM provisioning from a shared single-node K3s procedure. This supplies neither a general HA nor a provider-loss guarantee. Provider access policy remains explicit and independent of certificate validation.

The application charts consume their configured Kubernetes TLS Secrets; they do not create Issuers or Certificates or select an ACME server. Keep issuance and renewal with cert-manager separately, or with the supplier of an independent certificate. [Shared DNS-01 preparation](https://github.com/bartlapp/base-k3s/blob/main/docs/k3s.md#prepare-dns-01-issuance) supplies the hosting.de path through the upstream lego webhook with restricted rendered RBAC, without public HTTP-01 access. Package declarations expose hostname and Secret bindings even when application ingress is disabled, so certificate preparation does not open application access. Verify renewal at the actual HTTPS endpoint, not merely Certificate Ready. Traefik adopts the configured ingress Secrets without repository reconstruction. This interface change is tracked in [issue 7](https://github.com/bartlapp/bartl-app/issues/7). Older releases retain their original interfaces; use the procedure matching the selected artifact.

The [Restic package](https://github.com/bartlapp/bartl-restic) owns backup storage, protection, replication and endpoint recovery; each application owns consistent capture and reconstruction. Give each application its own repository, independent encryption key and repository-scoped append-only transport credential for both backup and recovery. Native rest-server authentication and isolation enforce that boundary, including native locks. Keep destructive maintenance on separately protected repository filesystem access, not an application-facing writable endpoint. Append-only does not protect against host compromise, capacity exhaustion or malicious additions; retain upstream's maintenance and retention cautions. For primary-provider loss, independently usable secondary history, keys and access must already exist. Primary publication alone does not establish that protection.

The installation administrator coordinates applications, infrastructure, endpoints and source retirement through their documented interfaces. Required application controllers, native procedures, backup interfaces and scheduling remain with the installation.

### Change an existing SSA release to client-side updates

Use the package's ordinary static upgrade with `--server-side=false --reset-values`; no recreation or field-manager surgery is needed. Inspect `helm get metadata "$RELEASE" --kube-context "$KUBE_CONTEXT" -n "$NS" -o json` for the recorded `applyMethod`. A release originally installed through SSA can have live static fields that survived earlier omissions because its creator retained ownership. Changing the apply method alone cannot remove those fields when they are already absent from both release manifests.

For such a release, first finish or explicitly restore temporary recovery edits. Use the retained chart/configuration for this same package version, not a replacement version. Confirm that the desired static configuration is the intended result before applying it. Select the package's existing resource:

| Package   | `APPLICATION`                     |
| --------- | --------------------------------- |
| Keycloak  | `keycloakapplication/keycloak`    |
| Paperless | `paperlessapplication/paperless`  |
| Restic    | `resticapplication/backup-restic` |
| Forgejo   | `forgejoapplication/forgejo`      |

The following native patch reconciles only static top-level fields of these current v1alpha2 schemas. It preserves the CR identity and runtime fields (`running`, `replicas`, and Keycloak's runtime-only `application` object). It is an explicit one-time static correction, not an ongoing reconciliation service:

```bash
STATIC_APPLICATION=$(helm template "$RELEASE" "$CHART" -n "$NS" -f "$VALUES" \
  --set-string deployment="$DEPLOYMENT" --show-only templates/application.yaml | yq -o=json)
kubectl --context "$KUBE_CONTEXT" -n "$NS" get "$APPLICATION" -o json |
  jq --argjson desired "$STATIC_APPLICATION" '
    def static: del(.running, .replicas, .application);
    . as $live | ($desired.spec | static) as $static |
    [{op:"test", path:"/metadata/resourceVersion", value:$live.metadata.resourceVersion}] +
    [($live.spec | static | keys[]) as $key |
      select($static | has($key) | not) | {op:"remove", path:("/spec/"+$key)}] +
    [$static | to_entries[] | {op:"add", path:("/spec/"+.key), value:.value}]' |
  kubectl --context "$KUBE_CONTEXT" -n "$NS" patch "$APPLICATION" \
    --type=json --patch-file=/dev/stdin
```

A failed resource-version test means the object changed: inspect it before generating another patch. Then run the package's static upgrade, inspect the live CR and `helm get manifest`, and perform its intent-appropriate acceptance. The stored manifest must still omit runtime intent. Subsequent static changes use the ordinary client-side path; direct edits still require their own restoration.

## Installation inputs

For the inventory-backed path, `installation.yaml` is the authority for relevant nonsecret configuration and observations; secret values remain in its selected encrypted sibling store with explicit references in the inventory. Native files are reconstructible working copies. Do not compensate for an inventory-model gap with a README mapping or another state file.

`protectedInputs` records individual inputs with owner, purpose, credential reference, consumers and file/environment destinations. `sshAccess` retains authentication identities and endpoint connection metadata; inline cluster access and `certificateAuthorities` retain public TLS trust. SSH host trust follows the [Operator manual's global TOFU procedure](https://github.com/bartlapp/bartl-app/blob/main/docs/operator-workstation.md#native-installation-ssh) in each operator's normal `~/.ssh/known_hosts`. Generated SSH configuration uses `StrictHostKeyChecking ask` without a separate host-key file; run batch checks with `BatchMode=yes` and `StrictHostKeyChecking=yes` only after interactive first contact and retain ordinary changed-key protection. Do not retain SSH host keys, known_hosts paths or service SSH trust under `serviceAccess` in the inventory. `tls`, `storage` and `hostFacts` retain their typed platform selections and observations. `repositoryLocations` retains the installation and secrets repository destinations. Provider and cluster credentials stay at their existing resource owners rather than being duplicated. The [Operator manual](https://github.com/bartlapp/bartl-app/blob/main/docs/operator-workstation.md) owns recording and retrieval through these interfaces.

Each customer installation has exactly one authoritative `installation.yaml` for installation and application identities, static configuration, selected releases, resource relationships, protected-input references and the resource identities needed for operation. It MUST NOT compete with the live runtime intent held in each application CR. An installation may contain standalone VMs, self-managed or provider-managed Kubernetes clusters and networks; it is not a mandatory installation-to-cluster-to-VM hierarchy. Operators must not reconcile directory names, shell variables and separate inventories to determine what belongs to an installation. A Git repository and a particular secret-store implementation are not prerequisites for standalone package operation.

Optional `repositoryLocations` retains exact installation and secrets remote URLs and branches only when remote retrieval or synchronization is selected; local Git repositories and the sibling store selected by `credentials.passStore` work without it or an `origin`. The [Operator manual](https://github.com/bartlapp/bartl-app/blob/main/docs/operator-workstation.md#retain-local-repositories) owns local commit-before-use, separate optional upload, custody and retrieval.

Normally, one installation covers one customer's environment and operational credentials; its ID defaults to the customer ID. Separate installations where administrative access must be kept separate, not merely because another cluster, application or upgrade slot is needed. Each installation's protected store and access grants follow that boundary. Separate stores do not isolate installations if their provider credentials grant access across the intended boundary.

Keep the following installation inputs and bindings independently available, whether or not they are stored in a Git repository:

| Record                         | Required installation content                                                                                                                                                                                                                                                                                                                |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Composition and identity       | Stable installation/application identities, selected services and dependencies, cluster/context/namespace/Helm-release mapping, endpoints and responsible operators. Placement and package version are not application identity.                                                                                                             |
| Releases and configuration     | Exact chart/image references, supported transitions, complete effective static Helm values and resource/storage requirements. Retain independently obtainable artifacts; a source commit or mutable tag is insufficient. Live running and replica intent belongs to the application CR, not these values.                                    |
| Protected inputs               | Customer-controlled credentials, identity secrets, keys and recovery access, with an explicit reference and retrieval procedure. Recovery must not require the lost cluster, its Keycloak or the author. Keep plaintext secrets and secret-bearing kubeconfigs out of shared source; public trust and access inputs belong in the inventory. |
| Operating decisions            | Permitted interruption and data loss, source-retirement method, backup/replication schedules, retention policy, capacity and alerting responsibilities, useful acceptance checks and required handling of restored identities or records.                                                                                                    |
| Operating procedures and state | Links to the applicable package procedures, active resource identities, selected recovery points and state needed to resume interrupted operations. Keep static configuration separate from actual resource bindings; observe live runtime intent from its owning application CR rather than replaying a copied value.                       |

Verification remains part of execution; it does not require commissioning checklists, success narratives or debugging histories in the customer repository. Resolve a failed step in its responsible procedure or package and repeat the run. Preserve partial resource identities until reconciliation or disposal is complete. Reusable defects and product qualification belong with the package and release. A customer README supplies entry points and links only, not supplemental configuration or observations.

### One installation record

Keep stable application settings under `services.<instance>`. Placement and package version do not define application identity: moving an application to another cluster must not create a new identity or rename its retained secrets. Each `deployments.<deployment>` entry selects an `instance`, `cluster`, actual Kubernetes `namespace`, Helm `release` and `package` reference. The selected `packages` entry identifies the release artifacts. Multiple deployment targets may refer to one logical instance during replacement; this does not authorize concurrent production writers.

The operator selects a deployment; the procedure reads its target and package from the record. Existing recorded choices are authoritative within their ownership boundary; creation defaults initialize new choices only. `services.<instance>`, `operations.deployments.<deployment>` and chart defaults MUST NOT form a runtime override hierarchy: live running and replica intent has its sole authority in the selected deployment's application CR. Passing the selected `deployment` to the chart selects identity, placement, release and static configuration, not runtime intent.

A replacement target receives explicitly selected new runtime intent at creation, not a blind copy of the source's stopped state or replica settings. Preparing or starting the target is distinct from retiring the source and from authorizing production activation.

After recording newly selected settings, a procedure can keep using those shell values in the same session; resumption loads the retained settings rather than choosing them again.

`deployments.<deployment>.observed` retains only native public identities: `application` has `apiVersion`, `kind`, `name` and Kubernetes `uid`; `volumes` contains `{claim, claimUID, volume, volumeUID?}` for each PVC and its bound PV name. A PV object UID is optional. Context/API remain at the referenced cluster's `kubeconfig.context` and `observed.api.endpoint`; namespace and package remain at the deployment. Do not copy entire CRs or protected content into observations.

`operations.recovery.points.<instance>.<point>` remains `{deployment, snapshot}`. The optional `operations.recovery.handoffs.<instance>` records the latest operator handoff, not a history registry: `{source, point, intendedTarget, startedAt?, retirementMethod, retiredAt?, target?}`. `source` references a deployment of that instance; `point` selects its retained point. `intendedTarget` is only a prospective deployment key and need not be registered. `retirementMethod` is `ordinary-stop` or `independent-isolation`; `retiredAt` records actual confirmation, not a requested stop. Ordinary stop requires that confirmation, retained source identities and canonical access metadata. Independent source-loss reconstruction and restricted acceptance may proceed with unavailable source observations and unresolved isolation, leaving `retiredAt` absent; production activation still requires the actual isolation confirmation.

Only after useful acceptance may `target` record `{deployment, state, observedAt, recoverySeconds?, acceptance}`. It references the registered intended target with independent native identities; `state` is `accepted` (restricted access) or `active` (normal access verified). `acceptance` records past performed checks as `restrictedAccess`, `writeRead` and `backupReadback`, all `true`, plus at least one precise effect-evidence field. `outboundIsolation: true` means the package's network isolation was actually checked, as required by Keycloak. `configuredEffectsExcluded: true` means the configured native effect inventory was inspected and production effects excluded, as used by Forgejo and Paperless; it does not assert network isolation. Neither field may substitute for unperformed checks. Active also requires `ordinaryAccess: true` and a confirmed `retiredAt` no later than activation. These are neither current access settings nor instructions to run checks. UTC timestamps record actual events. Duration timestamps `startedAt` and target `observedAt` must use explicit whole-second UTC (`YYYY-MM-DDTHH:MM:SSZ`); fractional seconds and offsets are rejected without rounding. When `startedAt` is supplied with a target, `recoverySeconds` must equal their elapsed seconds: procedure initiation to restricted acceptance for `accepted`, procedure initiation to verified ordinary service for `active`, not outage duration. Keycloak retains its required start/duration contract. Packages whose procedures do not require duration may omit both `startedAt` and `recoverySeconds`; never invent a start or duration retrospectively. Package release is still resolved through the canonical deployment/package reference. No observation supplies runtime intent, proves present exclusion or authorizes activation. An already activated target may be recorded directly as `active` after confirming its known identities, selected point, source retirement and current ordinary application access; recording does not require replaying reconstruction or an intermediate `accepted` write.

Authorized source disposal does not require keeping the source resource graph forever. In the same inventory update that removes its canonical deployment, retain `handoff.disposedSource` as `{disposedAt, cluster, namespace, package, context?, api?, observed?}`, copied from that source and its cluster. Here `cluster` and access fields are historical identities, not live resource references; `package` remains a reference to retained immutable package metadata. Ordinary-stop handoffs require the historical context, API and native observations. A disposed binding must not coexist with its canonical source deployment. Only that handoff's selected point may reference this exact disposed source; unrelated dangling point references still fail. Removing only the target removes `handoff.target`, not the source evidence, and never recreates either generation. An authorized complete teardown can remove the handoff and its points together; alternatively the historical source binding and selected point remain valid without a live target. The package recovery procedure owns recording and readback commands.

Provisioning extracts only required resource identities and addresses from provider responses and records each resource immediately in `installation.yaml`, preserving unrelated entries. Operations use those retained identifiers and check current provider state and ownership before destructive changes. If creation succeeds but recording fails, stop and reconcile the created resource before retrying. Recorded state identifies resources; it does not prove their current existence or authorize deletion.

Secret values remain in the selected protected store. Retain explicit references beside their consumers where the schema provides them, or in individual `protectedInputs` bindings with owner and purpose. Do not infer pass paths from package conventions or directory contents. Keep only protected content in the store, not ordinary infrastructure inventory. Independently preserve required credentials and keys before relying on them. A successor must be able to retrieve and use them without the original workstation or cluster.

### Versioned resource contract

The authoritative shared structure is [installation.schema.json](https://github.com/bartlapp/bartl-app/blob/main/schemas/installation.schema.json), a JSON Schema Draft 7 document. `schemaVersion: 1` identifies this resource model, independently of package versions. `customer` (`CUSTOMER_ID`, for example `acme`) identifies the customer in the operator's inventory; `installation` (`INSTALLATION_ID`) identifies the operational and administrative-access unit within that customer. Keep customer IDs distinct in that inventory and installation IDs distinct within each customer. The new-installation recipe defaults `INSTALLATION_ID` to `CUSTOMER_ID`; the schema does not populate it. Select a schema from the same retained source revision as the installation's procedures rather than validating against a moving branch.

An installation groups resources operated and handed over together; it does not prescribe a containment hierarchy. Standalone VMs need no Kubernetes cluster, provider-managed Kubernetes need not expose independently managed VMs, and networks can serve multiple resources. Therefore, the record expresses these relationships through references rather than nesting resources under an assumed owner.

Version 1 separates VMs from clusters. Each VM selects a named provider configuration and records its machine settings under `configuration`. A self-managed cluster references VM IDs under `nodes`; a provider-managed cluster selects its provider directly. Provider configurations identify both the API type and administrative scope with a protected access reference. A token or profile must actually grant access to that scope; declaring a project or account in YAML is not verification.

A desired-only Base record, before any provider resources have been created:

```yaml
schemaVersion: 1
customer: acme
installation: production
dns:
  root: lab.example.org
providers:
  primary:
    type: hetzner
    scope:
      project: acme-production
    credentials:
      environment: HCLOUD_TOKEN
vms:
  vm-1:
    provider: primary
    ownership: managed
    configuration:
      name: production-cluster-1
      location: hel1
      serverType: cpx32
      image: debian-13
clusters:
  cluster-1:
    management: self-managed
    ownership: managed
    configuration:
      distribution: k3s
    nodes:
      vm-1:
        role: server
    kubeconfig:
      context: acme-production-cluster-1
```

The project scope above is a retained administrative designation, not an API selector. `HCLOUD_TOKEN` names the environment variable containing the credential, not its value. No provider type is repeated on a VM or network; its provider reference selects the appropriate configuration profile. Context and provider-visible resource names are retained operational identifiers.

The Proxmox provider profile identifies an existing node and SSH host under `scope.node` and `scope.sshHost`; `credentials.file` references its native SSH configuration. With `sshAccess`, this is an installation-relative generated working file; an independently supplied absolute configuration remains supported. VM `configuration` selects the native VMID, name, dated Debian cloud-image URL and `imageSHA512`, compute, storage, bridge and IPv4 inputs. `observed.vmid` and `observed.smbiosUUID` bind the actual created VM; a reused VMID is not sufficient identity for destructive work. `observed.ipv4` records the verified guest address. The selected bridge and storage are existing provider prerequisites, not resources this profile creates or may delete. The [Proxmox Base procedure](https://github.com/bartlapp/base-k3s/blob/main/docs/proxmox.md) owns native creation, access and disposal; cluster operations use the same provider-free handoff as Hetzner.

Use stable installation-local map keys such as `clusters.cluster-1` (`CLUSTER_ID=cluster-1`) and `vms.vm-1` (`VM_ID=vm-1`), not positional numbering that changes after deletion. Keys are unique within their respective installation maps; another installation may reuse them. Cluster membership references VM keys explicitly, not provider names or IDs.

For a new Base cluster, the operator recipe derives the desired provider-visible VM `configuration.name` (`VM_NAME`) as `<customer>-cNnM`, with `N` from the stable `cluster-N` key and `M=1` for the supported single-node profile. The guest hostname and initial Kubernetes node name match it. Follow the [Base naming convention](https://github.com/bartlapp/base-k3s/blob/main/README.md#choose-the-provider) when allocating new cluster numbers. The kubectl `kubeconfig.context` (`KUBE_CONTEXT`) remains `<customer>-<installation>-<cluster>`. With customer and installation `acme` and cluster `cluster-1`, these names are `acme-c1n1` and `acme-acme-cluster-1`. The YAML example above instead selects installation `production`. Check provider-name collisions in the selected provider scope and context-name collisions in the operator's kubeconfig inventory. These are recipe derivations, not schema defaults or uniqueness guarantees. Retain existing names and contexts unchanged on resumption.

For inventory-backed Kubernetes access, `clusters.<id>.kubeconfig.access` holds public CA data and any selected namespace/interactive mode; the existing context, observed API endpoint and `credential.passEntry` identify the target and encrypted ExecCredential. The loader derives a separate nonsecret working kubeconfig per shell and binds the installation's store into native `pass` authentication. Private client keys and tokens are returned directly to the requesting Kubernetes client, not written into that config. Legacy `kubeconfig.profile` files and complete supplied kubeconfigs remain supported for independently supplied access, but are not another authority for an inventory-backed installation. Review the retained server, trust and credential references before enabling access.

`dns.root` (`BASE_DOMAIN`, for example `lab.example.org`) is the DNS base domain from which packages derive application endpoints, not an identity derived from `CUSTOMER_ID`. Select an authorized DNS namespace without colliding with other installations; it may differ from the provider's delegated zone. Shell variable names clarify operator choices without renaming any YAML field.

Networks are independent resources with their own provider and named subnets. VM attachments reference a network and subnet instead of copying their configuration. A managed cluster can select its provider networks directly. Network membership does not establish firewall policy, Kubernetes NetworkPolicy enforcement or cross-provider reachability. Provider networks and Kubernetes pod/service networks have separate address spaces and operating requirements.

Keep desired settings under each resource's `configuration` and provider results under that resource's `observed`. Provider-issued identifiers such as `vms.vm-1.observed.server.id`, Primary IP IDs and typed firewall IDs identify actual resources within their provider binding and resource type; they are not `VM_ID`, `CLUSTER_ID` or `VM_NAME` and must be recorded from provider results, not derived from names. VM observations and IP allocations belong to the VM, not its cluster. Cluster access belongs to the cluster; Kubernetes supplies the observed `kubeSystemUid`, not the context-naming recipe. Partial observations are valid: a recorded firewall without a server is a legitimate interrupted provisioning state. Structural validity does not mean provisioning has completed.

Every resource declares `ownership` as `managed` or `external`. Managed resources are administered as part of this installation; external resources are referenced, not adopted. Neither designation is permission to destroy data. A cluster-to-VM or VM-to-network reference grants no deletion authority over its target. Before removing a managed resource, establish authorization, live identity and ownership, remaining consumers and data disposition. Removing a cluster does not implicitly delete a shared network or external VM. Retain observations until absence is verified; an unreachable API is not evidence of deletion.

Common fields are closed against unknown keys. Package-owned service settings and resolved connection inputs remain package-owned; the shared schema does not duplicate their configuration definitions. Validate those inputs against the selected immutable package's interface as well. A shared-schema pass is not application qualification.

The repository's [validation command](https://github.com/bartlapp/bartl-app#validate-an-installation-record) checks structure and references without contacting providers or clusters. Provider, VM, network, subnet, deployment, package and instance references must resolve. A VM belongs to at most one self-managed cluster; attachments must remain within the selected provider binding. Subnet ranges must fit their network and not overlap each other. Deployment IDs may share an instance during replacement, but cannot claim the same cluster/namespace/Helm-release target. Operation and recovery references must address the matching deployment and instance.

Operational checks still establish accessible credentials, usable capacity, current ownership and the prerequisites of the requested operation. The validator does not check application dependency cycles or package-owned connection semantics; the selected package procedures remain responsible for those checks. Schema defaults do not populate configuration, and validation does not derive or rewrite values.

**Schema boundary:** use matching schema and procedure revisions. Schema version 1 can describe more infrastructure profiles than a selected provisioner supports; declaration does not supply provisioning capability. Use the selected provisioner's instructions to establish its supported profile. These procedures do not adopt older unversioned installation records.

### Working files and protected storage

The [workstation's working-context procedure](https://github.com/bartlapp/bartl-app/blob/main/docs/operator-workstation.md#working-files-and-context) owns directory selection, context activation and retained access. Optional public-profile access uses the normal direnv shell hook and native kubectx/kubens with fzf. Installation root offers the installation's contexts without choosing an active cluster; each terminal's interactive context and namespace survive subdirectory changes. Package selectors still supply explicit `CLUSTER_ID`, `KUBE_CONTEXT` and `NS` without overwriting that interactive choice. Native `pass` authentication may prompt through GPG or use its existing cache; cache expiry and leaving the directory do not revoke credentials already held by active clients.

Package READMEs create their selectors and accept supplied protected inputs; they must not require a particular Git or secret-store arrangement. The [supplied-kubeconfig procedure](https://github.com/bartlapp/bartl-app/blob/main/docs/operator-workstation.md#use-supplied-cluster-access) remains a standalone path without `pass`. The [Base workstation access setup](https://github.com/bartlapp/base-k3s/blob/main/docs/k3s.md#enable-workstation-access) owns access preparation, rather than package-specific credential wrappers.

### Helm configuration and connections

In this architecture, Helm is the static service-configuration interface. Each chart accepts shared installation context, its own static settings under `services.<instance>` and its documented connection inputs under `resolved`. Independent releases consume the same absolute `VALUES` path to `installation.yaml`; they do not require an umbrella chart, generated per-service values files or recovery configuration copies. Live runtime changes belong to the application CR, not a Helm values update.

The selected-deployment interface resolves the instance, namespace/release mapping and package version from the installation record. Connection declarations and static manifests use the same effective selection; operational running/replica overrides must not be applied through it. Direct `instance` selection remains available for standalone use without a deployment record.

The package distinguishes required operator inputs, optional overrides and advanced settings normally left at their supported defaults. A value required by the application is not necessarily a required operator input. Derive it when the package has enough information. Shared context is supplied once; conditional inputs are required only for the selected configuration. Supported advanced settings remain accessible through the same Helm interface, not a second onboarding configuration language.

For example, these choices connect Paperless to Keycloak and override Keycloak's conventional hostname:

```yaml
installation: acme
dns:
  root: acme.example
services:
  keycloak:
    hostname: login2.acme.example
  paperless:
    identityProvider: keycloak
```

This excerpt shows service choices; package selection, target access and connection inputs complete the installation configuration. Selecting a consumer does not implicitly select its provider.

#### Defaults and validation

For static configuration, keep defaults in the chart and context-dependent derivation in its Helm helpers. Explicit values take precedence; omission restores inheritance, derivation or defaults. Preserve explicit `false`. Override individual map entries without replacing their siblings; replace lists as a whole. Validate explicit values against the supported configuration. JSON Schema describes types, constraints and conditional requirements; it does not execute derivation. These rules MUST NOT reset live runtime intent: running and replica defaults apply only when creating a new application CR, and omission during same-installation configuration changes does not restore runtime defaults. Replacement initializes its explicitly selected target intent.

Each package validates the shared inputs it consumes and its own service and connection fields. It permits unrelated service and infrastructure sections in the same file without interpreting them. Reject unknown fields within the package-owned interface and report unresolved required inputs with their owner and reason. Installation preparation validates cross-service references, incompatible connections, ambiguity and dependency cycles.

Do not copy expanded defaults into operator choices. Removing a hostname override must restore the package's naming rule, including after the root domain changes. Stable application identity remains distinct from chart version, Helm release name and placement.

#### Information exchanged between services

Expose an offline Helm rendering procedure for nonsecret connection declarations alongside ordinary deployment rendering. Both use the same package-owned helpers. Declarations identify the provided or required interface, effective endpoints, consumer settings, credential requirements and runtime Secret bindings. Rendering declarations neither contacts infrastructure nor creates credentials; it must work before the connected services are running.

For identity, the provider declares its issuer and the consumer its client and callback requirements. The consumer does not reproduce the provider's URL rules. For backup, the endpoint declares its repository interface, native username and credential bindings; each consumer declares its operation bindings. Preparation supplies the same repository-scoped append-only credential to capture and recovery while retaining an independent encryption key. Separate reader/writer field names, where retained for external compatibility, identify operations rather than a special restore-reader permission policy. Endpoint administration authority never reaches consumers.

The chart documents the connection fields it consumes under `resolved` so an operator can supply them manually or through other tooling. Derived connection values must be refreshed when their source choices change, not treated as overrides. Actual operational results remain distinct from these calculations. Credential requirements distinguish generated, externally issued and recovered material; configuration rendering must not regenerate retained credentials or claim that an identity client or backup repository already exists.

For [standalone operation](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md#standalone-operation), the user supplies the documented service inputs, including any compatible external backup endpoint and protected access. The chart and its package procedure MUST perform the package-owned mapping and derivation. The user MUST NOT have to invent intermediate connection data, reproduce package calculations or assemble cross-service `resolved` data merely to operate one package. Installation-wide preparation is a convenience for composing services, not a prerequisite for this path.

Package documentation includes the declaration command, field meanings, required native setup and the ordinary Helm command. Connection declarations travel with the selected chart release, not a separate onboarding-profile checkout. Bartl owns this package interface; an operator may maintain their own preparation workflow. Ordinary operation and configuration changes must not depend on private orchestration code or undocumented knowledge.

## Operate and hand over an installation

Use the [Operator manual's operation and handover procedure](https://github.com/bartlapp/bartl-app/blob/main/docs/operator-workstation.md#operate-and-hand-over-an-installation) with the selected packages and the actual installation's inputs.

## Worked example: Keycloak

The Keycloak operating package pairs native Keycloak with PostgreSQL and declares its supported release transitions. Its reconstruction path illustrates the method:

| Native procedure                                        | Missing coordination supplied by the package                                                                                                                                         |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| PostgreSQL starts and exposes the owned database.       | Determine whether application state exists. Existing state goes to native Keycloak startup; only absence selects backup lookup.                                                      |
| PostgreSQL reconstructs a native dump transactionally.  | Select and verify the latest matching backup, keep conflicting writers stopped and bind exclusion to the restore transaction. One finite Job performs the work.                      |
| `kc.sh start` initializes or performs native migration. | Use the same native startup with existing data or after required reconstruction succeeds; withhold ordinary access until native readiness, without independent schema certification. |

Failed or uncertain mutation leaves the target unavailable with diagnostics. Preserved recovery inputs permit reconstruction on another empty target instead of automatic repair. Recovery retains native session semantics; it does not add privileged realm administration as a startup dependency. Authentication and authorization changes after the selected backup may be lost. Source retirement, private startup and verified reconstruction remain required.
