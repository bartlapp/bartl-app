<!-- SPDX-License-Identifier: CC-BY-4.0 -->

# `installation.yaml` reference

The [installation contract](installation-contract.md#what-must-we-remember) explains what to retain. This reference maps those decisions to `installation.yaml`. Use the [Draft 7 schema](../schemas/installation.schema.json) from the same revision as the procedures for exact fields, types and constraints.

## Identity

Three fields are required for every record:

| Field           | Meaning                                                                                                                    |
| --------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `schemaVersion` | `1` identifies the resource model, not a package version. These procedures do not adopt unversioned records.               |
| `customer`      | Stable customer ID, unique in the operator's inventory.                                                                    |
| `installation`  | Stable installation ID, unique within the customer. The creation procedure defaults it to `customer`; the schema does not. |

Examples and creation defaults supply initial choices only. The current shell may keep using values it just recorded. On resumption, read them from the record. A customer README links to instructions; neither Markdown, direnv files nor generated files may supply extra installation settings.

[Independent operation](application-contract.md#independent-operation) does not require an installation repository, Git or a particular secret store.

## Deployments and recovery points

During replacement, `blue` and `green` both refer to the document service `archive`. The addresses and chart are illustrative. This example is suitable for [offline validation](operator-manual.md#check-changes-to-installationyaml), not deployment.

```yaml
schemaVersion: 1
customer: example
installation: production
services:
  archive: {}
packages:
  documents:
    chart: oci://registry.example.org/documents
    version: "1.0.0"
clusters:
  east:
    management: external
    ownership: external
    kubeconfig: { context: example-east }
    observed:
      api: { endpoint: "https://east.example.org:6443" }
  west:
    management: external
    ownership: external
    kubeconfig: { context: example-west }
    observed:
      api: { endpoint: "https://west.example.org:6443" }
deployments:
  blue:
    instance: archive
    cluster: east
    namespace: documents
    release: documents
    package: documents
  green:
    instance: archive
    cluster: west
    namespace: documents
    release: documents
    package: documents
operations:
  recovery:
    points:
      archive:
        final: { deployment: green, snapshot: snapshot-42 }
```

Select `deployments.<deployment>` once and read the rest from that entry: the `instance` in `services`, the `cluster`, Kubernetes `namespace`, Helm `release` and a `package` in `packages`. The package entry identifies the chart and version, with `chartSha256` and image references and digests where supplied. Changing the placement, release or package version must not rename the instance or its secrets.

Keep `{deployment, snapshot}` under `operations.recovery.points.<instance>.<point>` only when later reconstruction or verification needs that selection. Preserve it independently of temporary receipts. The deployment must belong to the named instance.

Suppose `blue` produced `snapshot-42` and `green` still needs it. Bind the point to the existing `green` deployment as shown above before disposing of `blue`. On authorized disposal, remove the deployment and its remaining point references together. Preserve unrelated entries. Never keep a deleted deployment or invent one to explain history.

A deployment or snapshot entry proves neither successful recovery nor production authority. After interruption, check source retirement, target independence, useful behavior and access through the [service recovery procedure](operator-manual.md#service-recovery-and-activation). Do not store copies of application resources, volume inventories, retirement confirmations, an active-deployment map, acceptance flags, timestamps or durations as recovery inputs.

## Infrastructure and ownership

Use stable installation-local IDs for references. A VM can exist without a cluster, a managed cluster need not expose VMs and several resources may share a network.

| Field            | What to record                                                                                                                                                                                                                  |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `providers`      | API type, project or account scope and credential reference. Verify actual permissions separately.                                                                                                                              |
| `networks`       | Provider and named subnets. VM attachments reference network and subnet. Managed clusters can select provider networks directly.                                                                                                |
| `vms`            | VM settings, observations and IP allocations. Check hardware, routing and power policy on the host.                                                                                                                             |
| `clusters`       | Management model and access. For [supplied cluster access](operator-manual.md#register-a-supplied-cluster), use the external form above with `kubeconfig` and `observed.api`. Omit nodes, provider and infrastructure settings. |
| `dns.root`       | Authorized base domain for deriving endpoints. Avoid collisions. It may differ from the delegated zone and is not derived from `customer`.                                                                                      |
| `tls`, `storage` | Issuer and webhook selections for a cluster; storage claim settings for a deployment.                                                                                                                                           |

Keep provider, Kubernetes pod and service address spaces distinct. Network membership alone proves neither cross-provider reachability nor firewall or NetworkPolicy enforcement.

### Desired configuration and observed state

Put requested settings under `configuration` and necessary provider results under `observed`. Immediately record each created resource's required IDs and addresses from provider responses, preserving unrelated entries. Interpret IDs within their provider binding and resource type. Never derive them from names.

**If creation succeeds but recording fails, stop and reconcile the resource before retrying.** Preserve partial observations until reconciliation or disposal finishes.

### Ownership and deletion authority

`ownership: managed` means the installation administers the resource. `ownership: external` only references it. Registering cluster access grants no authority over the infrastructure. Neither a reference nor an ownership label authorizes deletion.

Before removing a managed resource, confirm authorization, live identity, ownership, remaining consumers and data disposition. Removing a cluster does not implicitly remove a shared network or external VM. Keep observations until you verify absence.

## Protected inputs

Use the credential field beside the consuming resource when available. Otherwise, `protectedInputs.<id>` names the `owner`, `purpose`, `credential`, any additional `consumers` and any `destination.file` or `destination.environment`. Do not duplicate provider or cluster credentials.

A credential reference names a protected `file`, an `environment` variable or a `passEntry` relative to the store selected by `credentials.passStore`. Never put the secret itself in `installation.yaml` or infer a store path from a filename or convention. See [Retain a protected input](operator-manual.md#retain-a-protected-input).

- Keep public connection data and trust in the record. Inline cluster access and `certificateAuthorities` may include public TLS certificates, never private client keys or tokens.
- `sshAccess` describes endpoints, not a mandatory client identity. Do not store host keys, `known_hosts` paths or service SSH trust under `serviceAccess`. Follow [native SSH setup](operator-manual.md#native-installation-ssh).
- For the optional [two-repository procedure](operator-manual.md#retain-local-repositories), `credentials.passStore` names the encrypted sibling store. Neither repository needs an `origin`. Use `repositoryLocations` only for remote retrieval or synchronization, with exact URLs and branches for both repositories. Local retention does not authorize upload.

## Service configuration and connections

For Helm packages, use the same absolute `VALUES` path to `installation.yaml` for independent releases. No umbrella chart, generated per-service file or recovery copy is required.

- `deployment` selects identity, placement, release and static settings. Standalone use can select `instance` directly without a deployment record.
- `services.<instance>` holds the instance's static choices. The chart also consumes shared installation settings and its documented connection inputs under `resolved`.
- The deployment's application custom resource (CR) alone controls running state and replica counts. Neither `services.<instance>`, `operations.deployments.<deployment>` nor chart defaults may override that choice. Runtime defaults apply only at creation. Preserve intentional stops and replica counts across Helm updates. Select the [replacement's settings](application-contract.md#recovery) explicitly.

### Defaults and overrides

Distinguish required choices, optional overrides and advanced settings in one interface. Ask once for shared context and require conditional inputs only for the selected configuration.

Keep static defaults in the chart and context-dependent calculations in its helpers. Validate explicit values and give them precedence, including `false`. Merge individual map entries without replacing siblings. Replace lists as a whole. Omission restores inheritance, derivation or defaults. Removing a hostname override must restore the naming rule using the current root domain. Never write expanded defaults back as operator choices.

### Connecting services

Each package provides an offline command to render the connections it offers and needs. Ship the declarations with the chart. Use the same selection and helpers as deployment rendering. Include effective endpoints, consumer settings, credential requirements and runtime Secret bindings. Rendering must work before services start, without contacting infrastructure, creating credentials or implying that a client or repository exists.

| Connection | Provider                                                                   | Consumer                                                                      |
| ---------- | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Identity   | Declares the issuer                                                        | Declares client and callback requirements without deriving the provider's URL |
| Backup     | Declares the repository interface, native username and credential bindings | Declares the bindings used for capture and recovery                           |

Supply the same repository-scoped append-only credential for capture and recovery. Separate reader and writer field names describe operations, not separate restore permissions. Keep the encryption key independent and endpoint administration credentials out of consumers.

Refresh derived connections when source choices change. Distinguish generated, externally issued and recovered credentials. Never regenerate retained credentials when rendering. Selecting a consumer does not select its provider or establish access to the target.

The package README documents commands, fields, defaults, derivations, validation and native setup. Operators may supply connections manually or through their own tooling. For [independent operation](application-contract.md#independent-operation), documented service inputs and compatible external access must suffice. The package must perform the mapping without requiring users to recreate calculations, assemble cross-service `resolved` data or obtain a separate onboarding checkout.

## Schema and validation boundaries

**Shared record.** The [offline validator](operator-manual.md#check-changes-to-installationyaml) rejects duplicate YAML keys, unknown shared fields and broken references. It never supplies defaults, derives settings or rewrites the file. Among other checks:

- Subnets must fit their network without overlap. Attachments must stay within the provider binding.
- A VM can belong to at most one self-managed cluster.
- Deployments must have distinct combinations of cluster, namespace and Helm release. Operations and recovery points must reference the matching deployment and instance.

**Package and connection checks.** Each package validates the shared inputs it uses and its own service and connection fields. Reject unknown package fields and report missing inputs with the owner and reason. Ignore unrelated services and infrastructure. Check cross-service references, incompatibilities, ambiguity and cycles separately during installation preparation. Fix a failed step in the procedure or package that owns it, not by adding workflow flags to the record.

**Live checks.** The schema describes Hetzner, Proxmox, AWS, K3s and EKS profiles. The provisioner determines which it supports. Use [Base](https://github.com/bartlapp/base-k3s) and the selected package instructions to verify credentials, capacity, current ownership, prerequisites and useful behavior. Offline validation proves none of them.
