# ACME reference installation

An ACME reference run covers the installation defined below, all qualification checks and complete teardown. The Customer Journey uses these fixed values and resolves only missing external inputs and approvals.

Use `customer=acme`, `installation=acme` and `dns.root=acme.fke.systems`. The installation has two [local sibling Git repositories](../installation-access.md#retain-local-repositories): `acme-installation` and the encrypted store `acme-secrets`, selected by `credentials.passStore=acme-secrets`. Provision the clusters below through [Base](https://github.com/bartlapp/base-k3s/blob/main/README.md), then install the services through [Add a service](../operator-workstation.md#add-a-service) using each package's matching release instructions.

## Composed services

Install Restic, then Keycloak, then Paperless and Forgejo.

| Placement | Cluster / machine    | Role                              | Host  |
| --------- | -------------------- | --------------------------------- | ----- |
| A         | `cluster-1` / `vm-1` | Restic backup endpoint            | CPX32 |
| B         | `cluster-2` / `vm-2` | Keycloak, Forgejo and Paperless   | CPX42 |
| C         | `cluster-3` / `vm-3` | Independent empty recovery target | CPX42 |

Each cluster is single-node K3s on Debian 13 amd64, hosted at Hetzner in `hel1`. Prepare A/B for service installation and C for reconstruction.

| Package / new-service owner                                                                                               | Cluster | `DEPLOYMENT` / `INSTANCE` / initial `PACKAGE` | `NS` / `RELEASE`             | Selected configuration                                                     |
| ------------------------------------------------------------------------------------------------------------------------- | ------- | --------------------------------------------- | ---------------------------- | -------------------------------------------------------------------------- |
| [Restic](https://github.com/bartlapp/bartl-restic/blob/main/README.md#prerequisites-and-release)                          | A       | `restic`                                      | `backup` / `backup`          | Initial `REPOSITORY=keycloak`; further repositories `paperless`, `forgejo` |
| [Keycloak](https://github.com/bartlapp/bartl-keycloak/blob/main/README.md#install-a-new-deployment)                       | B       | `keycloak`                                    | `keycloak-blue` / `keycloak` | Composed backup endpoint `restic`, repository `keycloak`                   |
| [Paperless](https://github.com/bartlapp/bartl-paperless/blob/main/README.md#select-cluster-access-and-obtain-the-release) | B       | `paperless`                                   | `paperless` / `paperless`    | Keycloak OIDC; composed Restic repository `paperless`                      |
| [Forgejo](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#supported-profile-and-release)                    | B       | `forgejo`                                     | `forgejo` / `forgejo`        | Keycloak OIDC; composed Restic repository `forgejo`                        |

Use the storage capacity values in the owning package procedures. All three applications use `backup.schedule="*/5 * * * *"` and `backup.timeZone=Europe/Berlin`.

| Network input         | Selection                                                                                                                    |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| DNS                   | hosting.de zone `acme.fke.systems`; new service A records use TTL `300` seconds                                              |
| Source HTTPS routes   | Restic to A's ingress; Keycloak, Paperless and Forgejo to B's ingress                                                        |
| Forgejo SSH admission | Verified workstation/administrator IPv4 `/32` only, at Forgejo's declared hostname/port; separate from VM SSH administration |

## Test TLS profile

Use [Base DNS-01 issuance](https://github.com/bartlapp/base-k3s/blob/main/docs/k3s.md#prepare-dns-01-issuance) with `ACME_SERVER=https://acme-staging-v02.api.letsencrypt.org/directory` and `DNS_SUFFIX=acme.fke.systems`.

### Prepare test client trust

Use the workstation's [one-time staging trust preparation](../operator-workstation.md#staging-tls-test-clients), then [select the bundle and supply it to this installation's clients](verification.md#prepare-test-client-trust). Reuse prepared workstation/browser trust; provision it for new applications; native test clients run on the workstation.

## Selected test objectives

The full reference qualification uses identical source and target releases. During B→C recovery, A and the provider remain available. Recovery inputs remain independently usable outside B/C and Keycloak, with recovery keys also available outside A.

Complete each package's ordinary runtime, HTTPS, repository and Git acceptance on the prepared workstation. Then create [additional reference fixtures](verification.md#prepare-workstation-fixture-inputs) and continue with [lifecycle and recovery](recovery.md). A remains the backup host and a credential-free negative HTTPS probe vantage, not a second operator client.

| Case                                      | Evidence purpose / owner                                                                                                                                                                                                                              |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DNS-01 issuance and renewal               | [Base renewal and endpoint adoption](https://github.com/bartlapp/base-k3s/blob/main/docs/k3s.md#check-renewal-and-endpoint-adoption): verified HTTPS serves the renewed certificate                                                                   |
| Source native/OIDC login and useful data  | [Fixtures](verification.md): preserve realm/user/client IDs, Forgejo HTTP/SSH/LFS and issue/PR/attachment/package/release content, Paperless document/search/original bytes and distinct permissions                                                  |
| Restart without backup access             | [Source lifecycle](recovery.md#exercise-source-operation-before-interruption): existing-state startup must not initialize or restore                                                                                                                  |
| Dependency-ordered source stop/start      | Same lifecycle checkpoint: durable stop/drain and unchanged data/identity                                                                                                                                                                             |
| Retained Restic uninstall/reinstall       | Same lifecycle checkpoint: claim/repository identities, saved-point restore and new writer/reader round trips survive                                                                                                                                 |
| Final captures and retirement of B        | [Planned interruption](recovery.md#withdraw-writes-capture-consumers-first-and-retire-b): consumers before Keycloak, exact final points, enforced source exclusion                                                                                    |
| Reconstruction on independent C           | [Restricted reconstruction](recovery.md#recover-keycloak-to-restricted-acceptance): exact points, independent claims, retained identity/OIDC/permissions/data, allowed/denied/forged-header and provider-boundary checks                              |
| Retained Forgejo reinstall on C           | [Target lifecycle](recovery.md#reinstall-forgejo-with-retained-state): unchanged claims/SSH identity, fresh OIDC and new HTTP/SSH work                                                                                                                |
| New work and independent backup readback  | [Forgejo](recovery.md#read-new-work-from-the-subsequent-backup), [Paperless](recovery.md#read-paperless-new-work-from-the-subsequent-backup), Keycloak native acceptance: new writes occur in the selected subsequent points, not merely live storage |
| Dependency-first activation and schedules | [Activation](recovery.md#open-the-dependency-before-its-consumer): useful ordinary access and actual new successful scheduled captures for all three applications                                                                                     |

## Cleanup

After all backup checks, remove reachable consumers first, then Keycloak, then Restic through their matching package procedures. B remains off until disposal. Then [dispose of the qualification clients and fixtures](verification.md#dispose-of-qualification-clients-and-fixtures) and remove the clusters through [Base removal](https://github.com/bartlapp/base-k3s/blob/main/README.md#remove-the-selected-cluster).

After verifying that the installation's resources and service DNS records are removed, delete both run-owned sibling repositories: `acme-installation` at `WORK_DIR` and its encrypted `acme-secrets` store, including copies made for retrieval checks. Resolve their exact paths from `WORK_DIR` and `credentials.passStore` before deleting either repository. Save any retained nonsecret qualification results outside them first, then verify both repository paths are absent. Shared operator keys, provider access and the DNS zone remain.

## Qualification

[Historical qualification results and artifact versions](https://github.com/bartlapp/bartl-app/blob/bc66f89fa0522c2e36a89a2b4351cd5a5ada9f6c/docs/reference-installation/README.md#qualification).
