# Example installation profiles

Install the selected profile through [Add a service](../operator-workstation.md#add-a-service), using each package's matching release instructions. Keep the existing `WORK_DIR` and `VALUES`.

## Independent single service

Choose one package, one prepared cluster and its declared dependencies. Use its native defaults, protected inputs and useful-behavior checks. Keycloak, Forgejo and Paperless do not require the other Bartl applications. Backup is optional; Forgejo and Paperless can additionally select external OIDC through their direct-input path. A Restic endpoint needs a selected repository and a native client only for manual repository acceptance.

Finish package acceptance, then [work with the service](../operator-workstation.md#work-with-a-service). For replacement, follow the selected package's recovery procedure with the retained inputs.

## Composed services

This profile combines Restic-backed Keycloak, Forgejo and Paperless across independent single-node clusters:

| Placement | Cluster / machine    | Role                                                             |
| --------- | -------------------- | ---------------------------------------------------------------- |
| A         | `cluster-1` / `vm-1` | Restic and the isolated synthetic test client                    |
| B         | `cluster-2` / `vm-2` | Keycloak, Forgejo and Paperless                                  |
| C         | `cluster-3` / `vm-3` | Independent empty target, needed only for recovery qualification |

Prepare access and the supported cluster profile through [Base](https://github.com/bartlapp/base-k3s/blob/main/README.md) or [supplied cluster access](../installation-access.md#use-supplied-cluster-access). The complete reference selection includes Debian 13 amd64, independent single-node K3s, Hetzner in `hel1`, CPX32 on A and CPX42 on B/C, and a publicly delegated hosting.de zone. Check chart requests, claims, capture staging and node headroom against selected releases. Confirm resource authorization, spending limit, lifetime and data disposition before provisioning.

Install providers before consumers: Restic, Keycloak, then Paperless and Forgejo. Keep selected cluster access when entering each package README. Acquire each release once and continue with its exact-version instructions. Recovery qualification uses identical source and target releases.

| Package / new-service owner                                                                                               | Cluster | `DEPLOYMENT` / `INSTANCE` / initial `PACKAGE` | `NS` / `RELEASE`             | Special choices                                                                                                                   |
| ------------------------------------------------------------------------------------------------------------------------- | ------- | --------------------------------------------- | ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| [Restic](https://github.com/bartlapp/bartl-restic/blob/main/README.md#prerequisites-and-release)                          | A       | `restic`                                      | `backup` / `backup`          | First `REPOSITORY=keycloak`, `CAPACITY=25Gi`; use **Add a repository** for `paperless` and `forgejo`                              |
| [Keycloak](https://github.com/bartlapp/bartl-keycloak/blob/main/README.md#install-a-new-deployment)                       | B       | `keycloak`                                    | `keycloak-blue` / `keycloak` | A's dedicated `keycloak` repository; retain native administrator and all identity inputs                                          |
| [Paperless](https://github.com/bartlapp/bartl-paperless/blob/main/README.md#select-cluster-access-and-obtain-the-release) | B       | `paperless`                                   | `paperless` / `paperless`    | Keycloak OIDC and A's dedicated `paperless` repository; storage/database/broker/staging `10Gi/5Gi/1Gi/20Gi`                       |
| [Forgejo](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#supported-profile-and-release)                    | B       | `forgejo`                                     | `forgejo` / `forgejo`        | Keycloak OIDC and A's dedicated `forgejo` repository; state/staging `20Gi` each; SSH `NodePort`, `30222`, same HTTPS/SSH hostname |

Supply choices at the owning README's named input, after its creation block initializes the service entry and before rendering. For full qualification, all three applications use `backup.schedule="*/5 * * * *"`, `backup.timeZone=Europe/Berlin`.

At each consumer's backup-input checkpoint, pause that terminal. In a separate Restic terminal [resume the retained deployment](https://github.com/bartlapp/bartl-restic/blob/main/README.md#resume-an-existing-deployment) and [Connect an application](https://github.com/bartlapp/bartl-restic/blob/main/README.md#connect-an-application) with `REPOSITORY=<consumer>` and `CONSUMER_DIR=$WORK_DIR/clusters/cluster-2/applications/<consumer>`. Return to the paused consumer with its scoped `repository/` files. For Paperless and Forgejo, choose their **composed Restic** block with `RESTIC_DEPLOYMENT=restic`, `RESTIC_CONNECTIONS=$WORK_DIR/clusters/cluster-1/applications/restic/restic-connections.yaml`, and `REPOSITORY_NAME=paperless` or `forgejo`.
For Keycloak, preserve the [composed configuration interface](https://github.com/bartlapp/bartl-keycloak/blob/main/README.md#helm-inputs-and-connections): after creation, before rendering, select `services.keycloak.backup.endpoint=restic` and `resolved.backup.bindings.keycloak={endpoint: restic, repository: <declared URL>}`. Read that URL from `backup.providers.restic.repositories.keycloak.repository` in A's `restic-connections.yaml`. At **External backup inputs** supply the retained `repository/` files but skip the alternative direct `backup.repository` assignment. Never additionally set a direct URL on those composed bindings. Native Restic admission initializes new histories; do not run `restic init`.

At Paperless's **Compose with an existing Keycloak** and Forgejo's corresponding block choose `KC_DEPLOYMENT=keycloak`, `KC_CONNECTIONS=$WORK_DIR/clusters/cluster-2/applications/keycloak/connections.yaml`. Supply the current Keycloak administrator at each consumer's `protected/keycloak-admin/{username,password}`. In this synthetic profile these are the unchanged Keycloak `credentials/bootstrap/` files. Let each package provision its native realm/client and retain the actual client secret; do not create a second issuer, register another auth source or link accounts by email. For the Forgejo fixtures choose `ADMIN_USER=reference-admin`, `ADMIN_EMAIL=reference-admin@example.invalid` at its fresh-bootstrap input.

Use package DNS/TLS checkpoints with A's ingress for Restic and B's for applications. The operator owns authorized service records; inspect conflicting A/AAAA/CNAME records, preserve existing TTL and require authoritative/public resolution. For an absent authorized name in the qualification profile, select an A record with TTL `300` seconds; movement preserves its observed TTL. With hosting.de use separately authorized service-DNS administration, never the cert-manager runtime key. Complete Keycloak's provider-neutral **Prepare DNS** verification/retention block after assigning its source record; this supplies the verified `operations.dns[KC_HOST]` binding required by its package-owned hosting.de recovery step. Its optional deSEC creation example does not apply to this zone. At Forgejo's **DNS, TLS and SSH exposure**, arrange actual port `30222` reachability from the administrator and A only, with the declared hostname resolving to B. Verify the route rather than merely the Service object.

Finish every package's native acceptance and protected-input retention before [source fixtures and service acceptance](verification.md). Independent recovery inputs must remain usable outside B/C and their Keycloak; A is not the only copy of recovery keys.

## Test TLS profile

The full synthetic qualification uses [Let's Encrypt staging](https://letsencrypt.org/docs/staging-environment/). At each cluster's Base [DNS-01 issuer preparation](https://github.com/bartlapp/base-k3s/blob/main/docs/k3s.md#prepare-dns-01-issuance), select `ACME_SERVER=https://acme-staging-v02.api.letsencrypt.org/directory` and the retained DNS suffix. Complete the hosting.de webhook/credential/RBAC/issuer procedure. The runtime key is zone-scoped and separate from service-record administration. Prepare A/B before their applications and C only before reconstruction.

At each package's Certificate handoff, return with a Ready Certificate and declared namespace-local Secret. Use Base's [renewal and endpoint-adoption check](https://github.com/bartlapp/base-k3s/blob/main/docs/k3s.md#check-renewal-and-endpoint-adoption) for issuance/renewal acceptance. DNS-01 needs no public application-port opening. Verify certificate chains and hostnames on every client.

### Prepare test client trust

Before staging endpoint acceptance, follow [isolated test trust](verification.md#prepare-test-client-trust). Supply the resulting complete `TEST_CA_BUNDLE` through Restic's existing `protected/ca.crt`/repository `ca.crt` handoff, Paperless's **Custom client CA trust** input before configuration rendering, and Forgejo's **Custom client CA trust** input including its `SSL_CERT_FILE` marker before configuration Secret creation. Workstation, A and isolated browser trust are separate clients.

## Selected test objectives

The full reference qualification covers the following cases. During B→C recovery, A and the provider remain available.

| Case                                      | Evidence purpose / owner                                                                                                                                                                                                                                   |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Source native/OIDC login and useful data  | [Fixtures](verification.md): preserve realm/user/client IDs, Forgejo HTTP/SSH/LFS and issue/PR/attachment/package/release content, Paperless document/search/original bytes and distinct permissions                                                       |
| Restart without backup access             | [Source lifecycle](recovery.md#exercise-source-operation-before-interruption): existing-state startup must not initialize or restore                                                                                                                       |
| Dependency-ordered source stop/start      | Same lifecycle checkpoint: durable stop/drain and unchanged data/identity                                                                                                                                                                                  |
| Retained Restic uninstall/reinstall       | Same lifecycle checkpoint: claim/repository identities, saved-point restore and new writer/reader round trips survive                                                                                                                                      |
| Final captures and retirement of B        | [Planned interruption](recovery.md#withdraw-writes-capture-consumers-first-and-retire-b): consumers before Keycloak, exact final points, enforced source exclusion                                                                                         |
| Reconstruction on independent C           | [Restricted reconstruction](recovery.md#recover-keycloak-to-restricted-acceptance): exact points, independent claims, retained identity/OIDC/permissions/data, allowed/denied/forged-header and provider-boundary checks                                   |
| Retained Forgejo reinstall on C           | [Target lifecycle](recovery.md#reinstall-forgejo-with-retained-state): unchanged claims/SSH identity, fresh OIDC and new HTTP/SSH work                                                                                                                     |
| New work and independent backup readback  | [Forgejo](recovery.md#read-new-work-from-the-subsequent-backup-on-a), [Paperless](recovery.md#read-paperless-new-work-from-the-subsequent-backup), Keycloak native acceptance: new writes occur in the selected subsequent points, not merely live storage |
| Dependency-first activation and schedules | [Activation](recovery.md#open-the-dependency-before-its-consumer): useful ordinary access and actual new successful scheduled captures for all three applications                                                                                          |

Keep test receipts and fixture comparisons in protected local working files. [Verification](verification.md) provides the test fixtures and endpoint exports.

## Cleanup

After authorized data disposition, finalize/remove reachable consumers first, then Keycloak, Restic last through their matching package procedures. Keep controllers, backup access and DNS available until finalization and any required publication finish. Do not restart retired B for cosmetic uninstall or clear failed markers to satisfy removal. A failed-target whole-lab disposal needs its own authorized data-loss boundary.

Remove only inspected run-owned service DNS records and Certificate resources; keep cert-manager/webhook/credentials until challenge cleanup and authoritative TXT absence are verified. Preserve unrelated zone records and identities. Remove selected independent clusters through [Base removal](https://github.com/bartlapp/base-k3s/blob/main/README.md#remove-the-selected-cluster), confirming VM/address/firewall ownership and absence before releasing access records. Deleting A destroys this synthetic history. Close owned test browsers/forwards and dispose protected fixtures, plaintext restored trees and local trust only under the agreed retention decision.

## Qualification

[Historical qualification results and artifact versions](https://github.com/bartlapp/bartl-app/blob/bc66f89fa0522c2e36a89a2b4351cd5a5ada9f6c/docs/reference-installation/README.md#qualification).
