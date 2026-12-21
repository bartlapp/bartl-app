<!-- SPDX-License-Identifier: CC-BY-4.0 -->

# Installation contract

`installation.yaml` answers **what to use and where to find it**. It records the installation's configuration, resource identities and references to protected inputs. Ask the provider, cluster or application what is running now.

Use the [schema](https://github.com/bartlapp/bartl-app/blob/main/schemas/installation.schema.json) for field definitions and the [operator manual](https://github.com/bartlapp/bartl-app/blob/main/docs/operator-manual.md) for commands. [Standalone packages](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md#standalone-operation) do not require an installation repository, Git or a particular secret store.

## Authoritative records and scope

Retain a value only when a later supported operation needs it and cannot derive it from other retained inputs and the selected package version.

| Information                                                          | Where it belongs                                                                                       |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Technical choices, resource references and required provider results | The defined fields of `installation.yaml`                                                              |
| Passwords, private keys and tokens                                   | Protected storage, referenced from the record                                                          |
| Current state, health, write authority and access                    | Native systems and their status checks                                                                 |
| Responsibilities, approvals and agreed limits                        | The operating agreement or decision; record only the technical settings needed to implement it in YAML |
| Results, timings and limitations                                     | The relevant release, integration or service assessment                                                |

Examples and creation defaults supply initial choices. Once a choice is recorded, use that value. You may keep using it in the same shell; reload it from the record when resuming.

A customer README links to procedures. Neither Markdown, direnv files nor generated working files may supply extra installation settings. If a necessary input has no place in the record or package interface, fix that interface before proceeding. Resolve failed steps in the responsible procedure or package, not by adding workflow flags to the record.

## Identity and administrative boundaries

An installation groups resources you operate and hand over together. Normally one customer's environment and credentials form one installation. Keep customer IDs unique in the operator's inventory and installation IDs unique within a customer. The new-installation procedure defaults the installation ID to the customer ID; the schema does not fill it in.

Separate installations when access must be separate, not just because you add a cluster, service or replacement target. Separate stores cannot enforce that boundary if the same provider credentials grant access across it.

A service instance keeps its identity when it moves. Keep stable settings in `services.<instance>`; changing the cluster, Helm release or package version must not rename the instance or its secrets.

## Desired configuration and observed state

Store desired settings in each resource's `configuration` and required provider results in its `observed` fields. Record identifiers and addresses from provider responses immediately after creating each resource. Preserve unrelated entries. An identifier is meaningful within its provider binding and resource type; never derive it from a name.

**If creation succeeds but recording fails, stop and reconcile the resource before retrying.** Keep partial observations until reconciliation or disposal finishes. An unreachable API does not prove a resource is gone.

Resources reference one another rather than forming a fixed hierarchy. A VM can exist without a cluster. A managed cluster may expose no VMs. Several resources can share one network.

| Resource        | What to record                                                                                                                                                                                                                                                                                                                                |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Provider        | API type, project or account scope and protected access reference. Check the credential's actual permissions separately.                                                                                                                                                                                                                      |
| Network         | Provider and named subnets. VM attachments reference both network and subnet; a managed cluster can select provider networks directly.                                                                                                                                                                                                        |
| VM              | VM observations and IP allocations. Inspect hardware, routing and power policy on the host rather than copying inspection notes.                                                                                                                                                                                                              |
| Cluster         | Cluster access. Check live cluster identity when needed. For an [externally administered cluster](https://github.com/bartlapp/bartl-app/blob/main/docs/operator-manual.md#register-a-supplied-cluster), set `management: external`, `ownership: external`, `kubeconfig` and `observed.api`. Omit nodes, provider and infrastructure settings. |
| DNS             | Select an authorized `dns.root` that does not collide with another installation. It may differ from the delegated zone and is not derived from `CUSTOMER_ID`.                                                                                                                                                                                 |
| TLS and storage | Selected issuer inputs under `tls` and claim inputs under `storage`.                                                                                                                                                                                                                                                                          |

Keep provider, Kubernetes pod and service address spaces distinct. Network membership alone establishes neither reachability across providers nor enforcement of firewalls or Kubernetes NetworkPolicy.

## Ownership and deletion authority

`ownership: managed` means the installation administers the resource. `ownership: external` only references it. Registering cluster access grants no authority over the underlying infrastructure. Neither a reference nor an ownership label authorizes deletion.

Before removing a managed resource, confirm authorization, live identity, ownership, remaining consumers and what to do with its data. Removing a cluster does not implicitly remove a shared network or external VM. Keep observations until you verify absence.

## Protected inputs

Record a credential reference beside its consumer when the schema provides a field. Otherwise use `protectedInputs` to identify the owner, purpose, credential reference, consumers and any file or environment destination. Do not duplicate provider or cluster credentials or infer `pass` paths from filenames or conventions.

Keep public trust and connection data in the record, not the protected store. Inline cluster access and `certificateAuthorities` may retain public TLS trust, never private client keys or tokens. `sshAccess` describes endpoints, not a mandatory client identity. Do not store host keys, `known_hosts` paths or service SSH trust under `serviceAccess`.

Preserve credentials and keys independently before relying on them. A successor must be able to retrieve and use them without the original workstation or cluster. Keep recovery inputs outside the failure domain they must survive.

For the [local two-repository procedure](https://github.com/bartlapp/bartl-app/blob/main/docs/operator-manual.md#retain-local-repositories), `credentials.passStore` selects the encrypted sibling store. Neither repository needs an `origin`. Only record `repositoryLocations` for remote retrieval or synchronization, with exact URLs and branches for both repositories. Local retention and permission to upload are separate decisions.

## Deployment and recovery-point semantics

`deployments.<deployment>` binds an `instance` to a `cluster`, Kubernetes `namespace`, Helm `release` and `package`. The referenced `packages` entry identifies independently obtainable release artifacts. Select the deployment once and read the rest from that binding.

During replacement, two deployments can refer to the same instance. That permits neither concurrent production writers nor automatic activation. Use the package's live checks for source retirement, target independence, useful behavior and production access. After interruption, recheck actual state and authority. Do not infer either from the presence of a deployment or snapshot.

### Which settings control a running service?

In the deployment model, the application's custom resource (CR) alone controls whether the application runs and how many replicas it uses. `services.<instance>`, `operations.deployments.<deployment>` and chart defaults MUST NOT override that choice. Runtime defaults apply at creation only. A Helm update must preserve an intentional stop and selected replica counts. Select the [replacement's running state](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md#state-and-execution) explicitly.

### Which deployment does a recovery point name?

Retain `{deployment, snapshot}` under `operations.recovery.points.<instance>.<point>` when a later reconstruction or verification needs that snapshot. The deployment belongs to the same instance and may be the target consuming the point, not the source that produced it. Keep this input independently of temporary receipts.

For example, if `blue` produced a snapshot that `green` still needs, bind the point to the existing `green` deployment before disposing of `blue`. On authorized disposal, remove the deployment and its remaining point references together. Preserve unrelated entries. Never keep a deleted deployment or create a synthetic one to explain history.

Do not record copies of CRs, volume-claim inventories, retirement confirmations, acceptance flags, an active-deployment map, timestamps or durations as reconstruction inputs.

## Service configuration and connections

For Helm packages, the chart is the static configuration interface. Independent releases use the same absolute `VALUES` path to `installation.yaml`. No umbrella chart, generated per-service file or recovery copy is required.

- `deployment` selects the service identity, placement, release and static settings. Standalone use can select `instance` directly without a deployment record.
- `services.<instance>` supplies the package's static choices alongside shared installation settings.
- `resolved` supplies the connections the chart documents. Selecting a consumer does not select its provider or establish access to the target.

### Defaults and overrides

Distinguish required operator choices, optional overrides and advanced settings. Expose all three through the same interface. Require conditional inputs only for the selected configuration. Ask once for shared context and derive what the package can calculate.

Keep static defaults in the chart and context-dependent calculations in its helpers. Validate explicit values and give them precedence, including `false`. Merge individual map entries without replacing siblings; replace lists as a whole. Omission restores inheritance, derivation or defaults. For example, removing a hostname override must restore the naming rule using the current root domain. Never write expanded defaults back as operator choices.

### Connecting services

Each package supplies an offline command that renders the connections it offers and needs. Use the same selection and helpers as deployment rendering. Include effective endpoints, consumer settings, credential requirements and runtime Secret bindings. This must work before services start, without contacting infrastructure or creating credentials.

| Connection | Provider                                                                   | Consumer                                                                      |
| ---------- | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Identity   | Declares the issuer                                                        | Declares client and callback requirements without deriving the provider's URL |
| Backup     | Declares the repository interface, native username and credential bindings | Declares the bindings used for capture and recovery                           |

Supply the same repository-scoped append-only credential for capture and recovery. Keep the encryption key independent and endpoint administration credentials out of consumers. Separate reader and writer field names describe operations, not separate restore permissions.

Refresh derived connections when source choices change. Distinguish generated, externally issued and recovered credentials. Rendering must neither regenerate retained credentials nor imply that a client or repository already exists.

Ship declarations with the chart. The package README documents the commands, fields, defaults, derivations, validation and native setup. Operators may supply connections manually or through their own tooling. For a standalone package, documented service inputs and compatible external access must suffice. The package MUST perform the mapping; it MUST NOT require users to recreate calculations, assemble cross-service `resolved` data or obtain a separate onboarding checkout.

## Schema and validation boundaries

Use the [Draft 7 schema](https://github.com/bartlapp/bartl-app/blob/main/schemas/installation.schema.json) from the same revision as the procedures. `schemaVersion: 1` identifies the resource model independently of package versions. These procedures do not adopt unversioned records. The schema describes Hetzner, Proxmox, AWS, K3s and EKS profiles; the selected provisioner determines which it supports.

**Offline validation.** The [validation command](https://github.com/bartlapp/bartl-app/blob/main/docs/operator-manual.md#check-changes-to-installationyaml) rejects duplicate YAML keys, unknown shared fields and broken references. It checks provider, network, subnet, VM, cluster, package, service and deployment relationships. In particular:

- Subnets must fit their network without overlap. Attachments must stay within the provider binding.
- A VM can belong to at most one self-managed cluster.
- Two deployments cannot share a cluster, namespace and Helm release combination. Operations and recovery points must refer to the matching deployment and instance.

Validation never fills defaults, derives settings or rewrites the file.

**Package and connection checks.** Each package validates the shared inputs it uses and its own service and connection fields. Reject unknown package fields and report missing inputs with the owner and reason. Ignore unrelated services and infrastructure. When preparing an installation, check cross-service references, incompatibilities, ambiguity and cycles separately; the shared validator cannot do this.

**Live checks.** Use the [Base infrastructure procedures](https://github.com/bartlapp/base-k3s) and selected package instructions to verify credentials, capacity, current ownership, prerequisites and useful behavior. A valid record alone proves none of them.
