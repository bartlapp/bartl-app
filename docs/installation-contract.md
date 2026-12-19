<!-- SPDX-License-Identifier: CC-BY-4.0 -->

# Installation contract

This contract owns the semantics of installation records and their protected and recovery inputs. The [application contract](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md) owns application behavior and qualification. The [installation schema](https://github.com/bartlapp/bartl-app/blob/main/schemas/installation.schema.json) owns the shared resource structure. The procedure owners linked below own executable work.

## Authoritative records and scope

For inventory-backed installations, `installation.yaml` is the authoritative source of installation-specific technical configuration, resource bindings and protected-input references. Retain a value in its schema-defined field only when a later supported operation needs it and cannot derive it from retained inputs and the selected package version. Secret values remain outside the record; the optional two-repository path uses the referenced encrypted sibling store.

Markdown may describe procedures, decisions and historical evidence, but MUST NOT maintain additional current installation values or supply hidden technical inputs. Procedures read retained choices from the record. Derived working files and direnv context files MUST NOT introduce independently maintained installation configuration.

Examples and reference configurations define intended inputs. Once instantiated, the installation's retained record supplies its actual values; changes to an example do not change that record.

Native systems remain authoritative for actual runtime state. Recorded resource identities identify intended targets; they do not prove current existence, readiness or ownership.

A missing required input is a gap in the installation model or the owning package interface. Correct that gap before continuing rather than adding a README mapping, side file or implicit naming convention.

Operating agreements, approvals, responsibilities and historical evidence remain in their responsible documents. Technical settings needed to implement those agreements belong in the defined inventory fields; the documents do not become supplemental configuration.

Verification remains part of execution; `installation.yaml` is not a log, process-state store or acceptance ledger. Resolve a failed step in its responsible procedure or package before retrying. Preserve partial resource identities until reconciliation or disposal is complete. Reusable defects and product qualification belong with the package and release. A customer README supplies entry points and links.

Standalone package operation does not require an installation repository, Git or a particular secret-store implementation. The application contract's [standalone operation](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md#standalone-operation) owns that independent operating path.

## Identity and administrative boundaries

Normally, one installation covers one customer's environment and operational credentials; its ID defaults to the customer ID in the new-installation recipe. The schema does not populate that default. Separate installations where administrative access must be kept separate, not merely because another cluster, application or upgrade slot is needed. Each installation's protected store and access grants follow that boundary. Separate stores do not isolate installations if their provider credentials grant access across the intended boundary.

Customer IDs remain distinct in the operator's inventory, and installation IDs remain distinct within each customer. `schemaVersion` identifies the resource model independently of package versions.

An installation groups resources operated and handed over together; it does not prescribe a containment hierarchy. Standalone VMs need no Kubernetes cluster, provider-managed Kubernetes need not expose independently managed VMs, and networks may serve multiple resources. Relationships use references rather than nesting resources under an assumed owner.

Keep stable application settings under `services.<instance>`. Placement and package version do not define application identity: moving an application to another cluster must not create a new identity or rename its retained secrets.

## Desired configuration and observed state

Keep desired settings under each resource's `configuration` and provider results needed by later operations under that resource's `observed`. Provider-issued identifiers identify actual resources within their provider binding and resource type; record them from provider results, not derived from names.

Provisioning extracts only required resource identities and addresses from provider responses and records each resource immediately in `installation.yaml`, preserving unrelated entries. Operations use those retained identifiers and check current provider state and ownership before destructive changes. If creation succeeds but recording fails, stop and reconcile the created resource before retrying.

Recorded state identifies resources; it does not prove their current existence, readiness or ownership. Partial observations are valid, including a legitimate interrupted provisioning state. An unreachable API is not evidence of deletion.

Version 1 separates VMs from clusters. An access-only externally administered cluster uses `management: external`, `ownership: external`, `kubeconfig` and `observed.api`, without nodes, provider or infrastructure configuration. Registration through the [supplied-cluster handoff](https://github.com/bartlapp/bartl-app/blob/main/docs/installation-access.md#register-a-supplied-cluster) grants no infrastructure administration, provisioning or removal authority.

Provider configurations identify both the API type and administrative scope with a protected access reference. A project or account scope is a retained administrative designation, not an API selector; a token or profile must actually grant access to that scope. Declaring a project or account in YAML is not verification.

`dns.root` is the DNS base domain from which packages derive application endpoints, not an identity derived from `CUSTOMER_ID`. Select an authorized DNS namespace without colliding with other installations; it may differ from the provider's delegated zone.

Networks are independent resources with their own provider and named subnets. VM attachments reference a network and subnet instead of copying their configuration. A managed cluster can select its provider networks directly. Network membership does not establish firewall policy, Kubernetes NetworkPolicy enforcement or cross-provider reachability. Provider networks and Kubernetes pod/service networks have separate address spaces.

VM observations and IP allocations belong to the VM, not its cluster. Cluster access belongs to the cluster; inspect native cluster identity when an operation requires it rather than retaining an unused incarnation observation. Structural validity does not mean provisioning has completed.

## Ownership and deletion authority

Every resource declares `ownership` as `managed` or `external`. Managed resources are administered as part of the installation; external resources are referenced, not adopted. Neither designation is permission to destroy data. A cluster-to-VM or VM-to-network reference grants no deletion authority over its target.

Before removing a managed resource, establish authorization, live identity and ownership, remaining consumers and data disposition. Removing a cluster does not implicitly delete a shared network or external VM. Retain observations until absence is verified.

## Protected inputs

`protectedInputs` records individual inputs with owner, purpose, credential reference, consumers and file/environment destinations. Retain explicit secret references beside their consumers where the schema provides them, or in individual `protectedInputs` bindings with owner and purpose. Do not infer pass paths from package conventions or directory contents.

Keep only protected content in the store, not ordinary infrastructure inventory. Public trust and access data belong in the inventory; secret values do not. Independently preserve required credentials and keys before relying on them. A successor must be able to retrieve and use them without the original workstation or cluster. Recovery inputs remain usable outside the covered failure domain.

`sshAccess` retains endpoint connection metadata, not mandatory client identity metadata. Inline cluster access and `certificateAuthorities` retain public TLS trust, not private client keys or tokens. The [Operator manual](https://github.com/bartlapp/bartl-app/blob/main/docs/operator-workstation.md#native-installation-ssh) and [Installation access](https://github.com/bartlapp/bartl-app/blob/main/docs/installation-access.md) own the executable SSH and protected-input procedures.

Do not retain SSH host keys, known_hosts paths or service SSH trust under `serviceAccess` in inventory. `tls` and `storage` retain selected issuer and claim inputs. Inspect host hardware, routing and power policy through the native host procedure rather than copying inspection notes into inventory. Provider and cluster credentials stay at their existing resource owners rather than being duplicated.

Optional `repositoryLocations` retains exact installation and secrets remote URLs and branches only when remote retrieval or synchronization is selected. Local Git repositories and the sibling store selected by `credentials.passStore` work without it or an `origin`. [Installation access](https://github.com/bartlapp/bartl-app/blob/main/docs/installation-access.md#retain-local-repositories) owns local commit-before-use, separate optional upload, custody and retrieval.

## Deployment and recovery-point semantics

Each `deployments.<deployment>` entry selects an `instance`, `cluster`, actual Kubernetes `namespace`, Helm `release` and `package` reference. The selected `packages` entry identifies the release artifacts. Required artifacts must be independently obtainable. Multiple deployment targets may refer to one logical instance during replacement; this does not authorize concurrent production writers.

The operator selects a deployment; the procedure reads its target and package from the record. Existing recorded choices are authoritative within their ownership boundary; creation defaults initialize new choices only. `services.<instance>`, `operations.deployments.<deployment>` and chart defaults MUST NOT form a runtime override hierarchy: live running and replica intent has its sole authority in the selected deployment's application CR under the [application contract](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md#state-and-execution).

A replacement target receives explicitly selected new runtime intent at creation, not a blind copy of the source's stopped state or replica settings. Preparing or starting the target is distinct from retiring the source and from authorizing production activation.

After recording newly selected settings, a procedure may keep using those shell values in the same session; resumption loads the retained settings rather than choosing them again.

`operations.recovery.points.<instance>.<point>` retains `{deployment, snapshot}` when a later reconstruction or verification needs that selected snapshot. The deployment must belong to the same application instance; it may identify the target consuming that snapshot, not its historical source. Retain this input independently of disposable native receipts; do not copy source/target CRs, PVC inventories, retirement confirmations, acceptance flags, timestamps or durations into the installation record.

Use the owning package's native checks to establish source retirement, independent target state, useful acceptance and production access during execution. A successful check does not create another configuration field or a retained "active" deployment map. After interruption, inspect the actual resources and authority before continuing; the presence of a deployment binding or selected snapshot establishes neither source exclusion nor target acceptance.

Authorized disposal removes the canonical deployment and its affected recovery-point references together, preserving unrelated entries. A selected snapshot still needed for target reconstruction remains bound to that target's existing deployment before source disposal. This is a reconstruction input, not a claim that the target produced the snapshot. Do not retain a disposed-source binding or tombstone, leave dangling references or manufacture a deployment solely to keep historical evidence.

## Service configuration and connections

For packages that use Helm, the chart is the static service-configuration interface. Each chart accepts shared installation context, its own static settings under `services.<instance>` and its documented connection inputs under `resolved`. Independent releases consume the same absolute `VALUES` path to `installation.yaml`; they do not require an umbrella chart, generated per-service values files or recovery configuration copies. Live runtime changes belong to the application CR, not a Helm values update. The selected package README owns its exact fields, defaults, derivations, validation and commands.

Passing the selected `deployment` to the chart selects identity, placement, release and static configuration, not runtime intent. Direct `instance` selection remains available for standalone use without a deployment record.

Connection declarations and static manifests use the same effective selection; operational running/replica overrides must not be applied through it. Selecting a consumer does not implicitly select its provider; package selection, target access and connection inputs complete the installation configuration.

The package distinguishes required operator inputs, optional overrides and advanced settings normally left at their supported defaults. A value required by the application is not necessarily a required operator input. Derive it when the package has enough information. Shared context is supplied once; conditional inputs are required only for the selected configuration. Supported advanced settings remain accessible through the same package interface, not a second onboarding configuration language.

For static configuration, keep defaults in the chart and context-dependent derivation in its helpers. Explicit values take precedence; omission restores inheritance, derivation or defaults. Preserve explicit `false`. Override individual map entries without replacing their siblings; replace lists as a whole. Validate explicit values against the supported configuration. These rules MUST NOT reset live runtime intent: running and replica defaults apply only when creating a new application CR, and omission during same-installation configuration changes does not restore runtime defaults. Replacement initializes its explicitly selected target intent.

Each package validates the shared inputs it consumes and its own service and connection fields. It permits unrelated service and infrastructure sections in the same file without interpreting them. Reject unknown fields within the package-owned interface and report unresolved required inputs with their owner and reason. Installation preparation validates cross-service references, incompatible connections, ambiguity and dependency cycles.

Do not copy expanded defaults into operator choices. Removing a hostname override must restore the package's naming rule, including after the root domain changes. Stable application identity remains distinct from chart version, Helm release name and placement.

Expose an offline connection-declaration rendering procedure alongside ordinary deployment rendering. Both use the same package-owned helpers. Declarations identify the provided or required interface, effective endpoints, consumer settings, credential requirements and runtime Secret bindings. Rendering declarations neither contacts infrastructure nor creates credentials; it must work before the connected services are running.

The chart documents the connection fields it consumes under `resolved` so an operator can supply them manually or through other tooling.

For identity, the provider declares its issuer and the consumer its client and callback requirements. The consumer does not reproduce the provider's URL rules. For backup, the endpoint declares its repository interface, native username and credential bindings; each consumer declares its operation bindings. Preparation supplies the same repository-scoped append-only credential to capture and recovery while retaining an independent encryption key. Separate reader/writer field names, where retained for external compatibility, identify operations rather than a special restore-reader permission policy. Endpoint administration authority never reaches consumers.

Derived connection values must be refreshed when their source choices change, not treated as overrides. Actual operational results remain distinct from these calculations. Credential requirements distinguish generated, externally issued and recovered material; configuration rendering must not regenerate retained credentials or claim that an identity client or backup repository already exists.

For [standalone operation](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md#standalone-operation), the user supplies the documented service inputs, including any compatible external backup endpoint and protected access. The chart and its package procedure MUST perform the package-owned mapping and derivation. The user MUST NOT have to invent intermediate connection data, reproduce package calculations or assemble cross-service `resolved` data merely to operate one package. Installation-wide preparation is a convenience for composing services, not a prerequisite for this path.

Connection declarations travel with the selected chart release, not a separate onboarding-profile checkout. Package documentation includes the declaration command, field meanings, required native setup and the ordinary command. Bartl owns this package interface; an operator may maintain their own preparation workflow. Ordinary operation and configuration changes must not depend on private orchestration code or undocumented knowledge.

## Schema and validation boundaries

The authoritative shared structure is [installation.schema.json](https://github.com/bartlapp/bartl-app/blob/main/schemas/installation.schema.json), a JSON Schema Draft 7 document. `schemaVersion: 1` identifies this resource model independently of package versions. Select a schema from the same retained source revision as the installation's procedures rather than validating against a moving branch.

Schema version 1 can describe more infrastructure profiles than a selected provisioner supports; declaration does not supply provisioning capability. Use the selected provisioner's instructions to establish its supported profile. These procedures do not adopt older unversioned installation records.

Common fields are closed against unknown keys. Package-owned service settings and resolved connection inputs remain package-owned; the shared schema does not duplicate their configuration definitions. Keep only the selected static settings and connection inputs that the consuming immutable package's interface defines and validates. These boundaries do not permit arbitrary logs, process state, acceptance results or configuration without a consumer. A shared-schema pass is not package-interface validation or application qualification.

JSON Schema describes types, constraints and conditional requirements; it does not execute derivation.

The repository's [validation command](https://github.com/bartlapp/bartl-app#validate-an-installation-record) checks structure and references without contacting providers or clusters. Provider, VM, network, subnet, deployment, package and instance references must resolve. A VM belongs to at most one self-managed cluster; attachments must remain within the selected provider binding. Subnet ranges must fit their network and must not overlap each other. Deployment IDs may share an instance during replacement, but cannot claim the same cluster/namespace/Helm-release target. Operation and recovery references must address the matching deployment and instance.

Operational checks still establish accessible credentials, usable capacity, current ownership and the prerequisites of the requested operation. The validator does not check application dependency cycles or package-owned connection semantics; the selected package procedures remain responsible for those checks. Schema defaults do not populate configuration, and validation does not derive or rewrite values.

## Procedure owners

- The [application contract](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md) owns application behavior, standalone operation, runtime intent, recovery and qualification boundaries.
- The [Operator manual](https://github.com/bartlapp/bartl-app/blob/main/docs/operator-workstation.md) owns daily interactive operation, workstation preparation and native SSH.
- [Installation access](https://github.com/bartlapp/bartl-app/blob/main/docs/installation-access.md) owns working files, local repositories, protected-input custody, retrieval and operator access changes.
- [Base](https://github.com/bartlapp/base-k3s) owns provider provisioning, loader behavior, cluster access and shared infrastructure procedures.
- The selected package README, design and release record own supported configuration, executable procedures, immutable artifacts and version-specific evidence.
