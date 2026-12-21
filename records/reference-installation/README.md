# ACME reference installation

This exercise installs four services, recovers three of them on a separate cluster and removes the installation. Use the fixed inputs below and obtain the missing external inputs and approvals. Full qualification requires every [selected check](#selected-test-objectives) and [cleanup](#cleanup). A narrower run requires an explicit decision: record the omitted cases and do not call it full qualification.

Use `customer=acme`, `installation=acme` and `dns.root=acme.fke.systems`. Retain two [local sibling Git repositories](../../docs/operator-manual.md#retain-local-repositories): `acme-installation` and the encrypted `acme-secrets`, selected by `credentials.passStore=acme-secrets`.

## Composed services

Provision the three clusters through [Base](https://github.com/bartlapp/base-k3s/blob/main/README.md). Each is single-node K3s on Debian 13 amd64 at Hetzner in `hel1`. Prepare A and B for installation and keep C empty for reconstruction.

| Placement | Cluster / machine    | Role                              | Host  |
| --------- | -------------------- | --------------------------------- | ----- |
| A         | `cluster-1` / `vm-1` | Restic backup endpoint            | CPX32 |
| B         | `cluster-2` / `vm-2` | Keycloak, Forgejo and Paperless   | CPX42 |
| C         | `cluster-3` / `vm-3` | Independent empty recovery target | CPX42 |

Prepare [staging TLS and client trust](#test-tls-profile) before service installation. Follow [Add a service](../../docs/operator-manual.md#add-a-service) in table order, including each package's prerequisites. Use the selected release's instructions for storage capacity, installation and ordinary acceptance.

| Package / new-service owner                                                                                               | Cluster | `DEPLOYMENT` / `INSTANCE` / initial `PACKAGE` | `NS` / `RELEASE`             | Selected configuration                                                     |
| ------------------------------------------------------------------------------------------------------------------------- | ------- | --------------------------------------------- | ---------------------------- | -------------------------------------------------------------------------- |
| [Restic](https://github.com/bartlapp/bartl-restic/blob/main/README.md#prerequisites-and-release)                          | A       | `restic`                                      | `backup` / `backup`          | Initial `REPOSITORY=keycloak`; further repositories `paperless`, `forgejo` |
| [Keycloak](https://github.com/bartlapp/bartl-keycloak/blob/main/README.md#install-a-new-deployment)                       | B       | `keycloak`                                    | `keycloak-blue` / `keycloak` | Composed backup endpoint `restic`, repository `keycloak`                   |
| [Paperless](https://github.com/bartlapp/bartl-paperless/blob/main/README.md#select-cluster-access-and-obtain-the-release) | B       | `paperless`                                   | `paperless` / `paperless`    | Keycloak OIDC; composed Restic repository `paperless`                      |
| [Forgejo](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#supported-profile-and-release)                    | B       | `forgejo`                                     | `forgejo` / `forgejo`        | Keycloak OIDC; composed Restic repository `forgejo`                        |

For all three applications, set `backup.schedule="*/5 * * * *"` and `backup.timeZone=Europe/Berlin`. This test interval repeatedly interrupts Paperless's entire HTTP service and Forgejo's HTTP and Git service for captures. Keycloak takes an online database dump without an intentional service stop. Do not treat this interval as an operating recommendation.

| Network input         | Selection                                                                                                                    |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| DNS                   | hosting.de zone `acme.fke.systems`; new service A records use TTL `300` seconds                                              |
| Source HTTPS routes   | Restic to A's ingress; Keycloak, Paperless and Forgejo to B's ingress                                                        |
| Forgejo SSH admission | Verified workstation/administrator IPv4 `/32` only, at Forgejo's declared hostname/port; separate from VM SSH administration |

In each package's workstation shell, set `DNS_ZONE=acme.fke.systems` and `DNS_TTL=300` before [initial service DNS](https://github.com/bartlapp/base-k3s/blob/main/README.md#prepare-service-dns). Supply the separate authorized `HOSTINGDE_OPERATOR_API_KEY`, not the certificate-runtime key. Keep the actual TTL on existing matching records.

## Test TLS profile

Use [Base DNS-01 issuance](https://github.com/bartlapp/base-k3s/blob/main/docs/k3s.md#prepare-dns-01-issuance) with `ACME_SERVER=https://acme-staging-v02.api.letsencrypt.org/directory` and `DNS_SUFFIX=acme.fke.systems`.

### Prepare test client trust

[Prepare the qualification workstation](verification.md#prepare-the-qualification-workstation) once, including staging TLS trust. Then [select the test client trust](verification.md#prepare-test-client-trust) for this run and supply the bundle to new applications.

## Selected test objectives

This is planned B→C recovery on identical releases, not an upgrade or a test of provider loss or source-independent fencing. Keep A and the provider available, with recovery inputs usable independently of B, C and Keycloak, and recovery keys available outside A.

Finish ordinary package acceptance on the workstation, including the Restic client round trips. Exercise [deliberate renewal on Restic](https://github.com/bartlapp/base-k3s/blob/main/docs/k3s.md#check-renewal-and-endpoint-adoption), then follow the [source fixture checks](verification.md#prepare-workstation-fixture-inputs) and [lifecycle and recovery](recovery.md). Run native clients on the workstation; A is the backup host and a credential-free HTTPS probe, not another operator client.

| Case                                      | Evidence purpose / owner                                                                                                                                                                                                                              |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DNS-01 issuance and renewal               | [Base renewal and endpoint adoption](https://github.com/bartlapp/base-k3s/blob/main/docs/k3s.md#check-renewal-and-endpoint-adoption): verified HTTPS serves the renewed certificate                                                                   |
| Source native/OIDC login and useful data  | [Fixtures](verification.md): preserve realm/user/client IDs, Forgejo HTTP/SSH/LFS and issue/PR/attachment/package/release content, Paperless document/search/original bytes and distinct permissions                                                  |
| Restart without backup access             | [Source lifecycle](recovery.md#exercise-source-operation-before-interruption): restart without initialization or restore                                                                                                                              |
| Dependency-ordered source stop/start      | [Source lifecycle](recovery.md#exercise-source-operation-before-interruption): durable stop/drain and unchanged data and identity                                                                                                                     |
| Retained Restic uninstall/reinstall       | [Source lifecycle](recovery.md#exercise-source-operation-before-interruption): unchanged claim and repository identities, verified saved-point restore and new writer/reader round trips                                                              |
| Final captures and retirement of B        | [Planned interruption](recovery.md#withdraw-writes-capture-consumers-first-and-retire-b): consumers before Keycloak, exact final points, enforced source exclusion                                                                                    |
| Reconstruction on independent C           | [Restricted reconstruction](recovery.md#recover-keycloak-to-restricted-acceptance): exact points, independent claims, retained identity/OIDC/permissions/data, allowed/denied/forged-header and provider-boundary checks                              |
| Retained Forgejo reinstall on C           | [Target lifecycle](recovery.md#reinstall-forgejo-with-retained-state): unchanged claims/SSH identity, fresh OIDC and new HTTP/SSH work                                                                                                                |
| New work and independent backup readback  | [Forgejo](recovery.md#read-new-work-from-the-subsequent-backup), [Paperless](recovery.md#read-paperless-new-work-from-the-subsequent-backup), Keycloak native acceptance: new writes occur in the selected subsequent points, not merely live storage |
| Dependency-first activation and schedules | [Activation](recovery.md#open-the-dependency-before-its-consumer): useful ordinary access and actual new successful scheduled captures for all three applications                                                                                     |
| Independent local retrieval               | [Operational checkout](verification.md#verify-local-retrieval): revisions, recipients, working inputs and useful access from the fresh sibling pair                                                                                                   |

## Cleanup

After all checks, [record the qualification result](verification.md#record-the-qualification-result). Through their matching package procedures, remove reachable consumers first, then Keycloak, then Restic. Keep B off. [Dispose of test clients and fixtures](verification.md#dispose-of-qualification-clients-and-fixtures), then follow [Base removal](https://github.com/bartlapp/base-k3s/blob/main/README.md#remove-the-selected-cluster) for the clusters.

Verify that installation resources and service DNS records are gone before deleting the run-owned `acme-installation` and `acme-secrets` repositories, including the retrieval copies. Resolve the exact paths from `WORK_DIR` and `credentials.passStore` for each pair, retain any nonsecret results outside them, and verify those paths are absent after deletion. Keep shared operator keys, provider access and the DNS zone.

## Qualification

The dated entries record what passed and what did not on their stated versions. Use the instructions above for a new run.

[Historical qualification results and artifact versions](https://github.com/bartlapp/bartl-app/blob/bc66f89fa0522c2e36a89a2b4351cd5a5ada9f6c/docs/reference-installation/README.md#qualification).

### December 12–13, 2026: selected checks, not full qualification

The run completed local retrieval, selected service acceptance and planned B→C recovery with Restic on A and the provider available, followed by authorized complete teardown. It did **not** complete the full reference matrix above or establish that the unchanged final Customer Journey works from scratch: packages and procedures were corrected during the run.

The final selected charts were [Restic 0.5.1](https://github.com/bartlapp/bartl-restic/releases/tag/v0.5.1), [Keycloak 0.10.1](https://github.com/bartlapp/bartl-keycloak/releases/tag/v0.10.1), [Paperless 0.4.1](https://github.com/bartlapp/bartl-paperless/releases/tag/v0.4.1) (Paperless-ngx 3.3.1) and [Forgejo 0.4.1](https://github.com/bartlapp/bartl-forgejo/releases/tag/v0.4.1) (Forgejo 17.0.1). Source and replacement used the same application releases. Forgejo's SSH acceptance used the corrected [0.4.2 procedure](https://github.com/bartlapp/bartl-forgejo/blob/v0.4.2/README.md#check-useful-browser-login-and-private-git-work), without upgrading the installed chart. The workstation Restic client was explicitly selected as 0.18.1 rather than the documented 0.19.1.

Observed results:

- Fresh local copies of both sibling repositories preserved revisions and recipients; all 24 referenced secrets decrypted. Kubernetes and SSH access to all three clusters and private Forgejo clone/fetch worked from those copies. This was retrieval on the prepared workstation, not recovery after its loss.
- Staging DNS-01 issuance and deliberate Restic certificate renewal passed: the served endpoint adopted the new certificate, and all three authoritative DNS servers confirmed challenge removal.
- Selected source checks covered native/OIDC login, Paperless text-document processing and original-byte retrieval with reader grants, and private Forgejo SSH push/clone/fetch, browser content and an issue, with anonymous access denied.
- Final consumer captures preceded Keycloak capture; their selected contents were independently read back. B was stopped and powered off before reconstruction on independent C. Restricted acceptance preserved Keycloak realm/user/client identities, Paperless users/grants/original bytes, and Forgejo repository/issue/SSH identity. Fresh logins, new work and subsequent independent backup readback passed for the exercised content. Dependency-first activation restored ordinary access and produced a new successful scheduled capture for each application.

Still unqualified in this run were backup-independent restart, the separate durable dependency-ordered stop/start cycle, retained Restic reinstall and retained Forgejo reinstall on C; the full Forgejo HTTP Git/LFS/PR/attachment/package/release and read-only collaborator matrix; Paperless PDF processing, the separate denied-user and reader-write-denial cases, and API-token continuity; the complete admission/provider-boundary change checks; and the full manifest/database/content readback matrix, including Forgejo's required post-reinstall point. Existing selected denial checks and readbacks do not substitute for those missing cases. This planned same-release exercise does not qualify upgrades, provider loss or source-independent fencing.

Teardown completed on December 13: applications, certificates, data and backups, all three VMs, three dedicated firewalls and six Primary IPs were removed; no remaining volumes or cloud backups were found. Service and challenge DNS absence was checked authoritatively and through public resolvers. Both repository pairs, temporary fixtures, plaintext restores and run-owned access caches were deleted. Shared operator identities, provider access, DNS zone and reusable workstation preparation were preserved. Missing tests were not subsequently run.

Source observations: transcript `01a26b71-54f2-759a-85b2-ae2e7814406f`, December 12–13, 2026.

### December 16, 2026: full reference qualification

The full selected reference matrix passed, followed by complete authorized teardown. This was synthetic, planned same-release B→C recovery with A and the provider available. B remained powered off from final retirement through disposal.

The selected charts were [Restic 0.5.4](https://github.com/bartlapp/bartl-restic/releases/tag/v0.5.4), [Keycloak 0.10.2](https://github.com/bartlapp/bartl-keycloak/releases/tag/v0.10.2) (Keycloak 26.6.2), [Paperless 0.4.2](https://github.com/bartlapp/bartl-paperless/releases/tag/v0.4.2) (Paperless-ngx 3.3.1) and [Forgejo 0.4.3](https://github.com/bartlapp/bartl-forgejo/releases/tag/v0.4.3) (Forgejo 17.0.1). Source and replacement used identical releases. The platform used K3s `v1.36.5+k3s1` and cert-manager `v1.21.3`; the observed workstation Restic client was 0.18.1.

Observed results:

- Staging DNS-01 issuance, actual challenge publication/removal and adoption of the deliberately renewed Restic certificate passed.
- All three applications restarted with Restic unavailable, preserving their data and identities. The separate dependency-ordered whole-application stop/start passed. Restic finalization/uninstall/reinstall retained its claim, credentials and all three repository identities; original points restored with native verification, and new writer/reader round trips passed.
- Source and restricted recovery acceptance covered native/OIDC login, Paperless PDFs, original bytes, reader/denied-user permissions and original API tokens; Forgejo HTTP/SSH Git, actual empty-cache LFS transfer, refs, issues, PRs, attachments, packages, releases, read-only collaboration and anonymous denial.
- Final consumer captures preceded Keycloak capture and B retirement. Exact final points reconstructed on independent C storage. Ordinary and forged-forwarding-header denial probes, temporary admission/removal and the provider firewall's connection→timeout→connection checks passed without widening administrative or Git SSH access.
- New work was independently read from subsequent backups. Forgejo's retained-state reinstall preserved claims, keys, identities and recovered work; another write and capture followed. Its exact post-reinstall restore passed all 80 member hashes, SQLite integrity, Git/LFS and issue/package/artifact comparisons. Paperless's subsequent restore passed all 32 hashes, both original PDFs and native database comparisons.
- Dependency-first activation restored ordinary access, fresh native/OIDC logins and a genuinely new successful scheduled capture for each application.
- Fresh independent local copies of both repositories preserved revisions and recipients. All 27 referenced entries decrypted silently; 20 required working files were retrieved from the new sibling store. Plain SSH and Kubernetes access to A/C, all four service contexts, service authentication/data and ordinary-user private Forgejo clone/fetch/LFS worked without borrowing source working files or adding customer-specific global SSH configuration. B was not contacted.

Observed limits remain part of the result. Paperless's first new-document search assertion failed; an unchanged later search and byte comparison passed without re-upload, reindexing or repair. The initial response was not retained, so visibility latency and cause are unmeasured. An ordinary Paperless HTTP 502 overlapped a scheduled capture and was followed by successful unchanged checks; the exact endpoint failure mechanism was not established. An initial Forgejo OIDC initiation reported no available server before credentials, then passed on retry. A separate browser-transport interruption required recovery of the owned tab connection before the fresh-login check passed, without application or authentication changes. These observations do not establish continuous availability.

SSH implementation and public procedure corrections were published during the run; the DNS transport skill correction remained local. This is therefore not an unchanged-from-scratch execution of the final Customer Journey. Retrieval was on the prepared workstation, not recovery after its loss.

Teardown completed on December 16: application/certificate resources, synthetic data and backups, three VMs, three dedicated firewalls and six Primary IPs were removed. Final provider inventories were empty. All four service A records and run-owned challenge values were absent at the three authoritative servers and both public resolvers. Both original repositories, the fresh acceptance pair, fixtures, plaintext restores and attributed access caches were removed. Shared identities, existing provider grants and supplied credential source, the DNS zone and unrelated records, reusable trust/workstation preparation and source repositories were preserved.

Source observations: transcript `01a27e0e-45fb-712a-afb0-7142fccc9973`, December 16, 2026. Assessed procedure revisions: Base `d1322cd94bf2a5baf01a39e43232d5444f15c6de`, reference coordinator `1a0da3d440c339f26f1eb9f0b1e6e00b551f0b0e`, workstation SSH `e92e323c7da1026ca8e5fc57d9600b2aeebbd708`.

### December 17, 2026: cold run with frozen procedures

The full selected reference matrix passed from fresh installation/secrets repositories and newly provisioned A/B/C, after the separately qualified availability fixes were published and their temporary builder was removed. Product sources and procedures were not edited during this cold run. Operator corrections were necessary, so this is not an uninterrupted copy-paste or first-attempt result.

The frozen public procedures were [bartl-app `f411966`](https://github.com/bartlapp/bartl-app/tree/f4119666b0c3b1edcf14548e856e2547f3ca746f) and [Base `d1322cd`](https://github.com/bartlapp/base-k3s/tree/d1322cd94bf2a5baf01a39e43232d5444f15c6de). The supplied GmbH Customer Journey was committed at `b6141dba98480776f5c8dc9205cd5dabe3360bb0`; that company repository had no remote and is not claimed as a public publication. The selected releases were [Restic 0.5.4](https://github.com/bartlapp/bartl-restic/releases/tag/v0.5.4), [Keycloak 0.10.3](https://github.com/bartlapp/bartl-keycloak/releases/tag/v0.10.3), [Paperless 0.4.3](https://github.com/bartlapp/bartl-paperless/releases/tag/v0.4.3) and [Forgejo 0.4.3](https://github.com/bartlapp/bartl-forgejo/releases/tag/v0.4.3). Artifacts were independently acquired and retained unchanged for source and target. K3s remained `v1.36.5+k3s1`, cert-manager `v1.21.3`.

Observed results:

- Fresh Base/access preparation, encrypted custody, source native/OIDC login and the complete synthetic document/Git/LFS/artifact/permission matrix passed.
- All source lifecycle checks passed: application-only restarts with Restic unavailable, separate dependency-ordered whole stop/start, retained Restic finalization/uninstall/reinstall, verified restores of all three initial points and new writer/reader round trips.
- Ordered final captures and actual B power-off preceded exact-point reconstruction on independent C storage. Restricted access, ordinary/forged-forwarding denial, temporary admission/removal and provider firewall timeout controls passed; B stayed off through disposal.
- Keycloak and Paperless new work survived independent subsequent-backup readback. Paperless verified all 32 file hashes, both original PDFs and native database contents. Forgejo's retained-state reinstall preserved identities, keys, data and claims; its exact post-reinstall point passed all 80 file hashes, SQLite integrity, both new Git writes, LFS and original/recovered artifacts.
- Dependency-first activation, fresh isolated native/OIDC checks and genuinely new scheduled publications for all three applications passed. No manual capture or old catch-up point substituted for the scheduled oracle.
- Fresh independent local sibling copies preserved revisions and recipients. All 27 referenced entries decrypted; 22 protected file bindings were retrieved from the new store. Plain SSH to A/C, native Kubernetes and all four service contexts, authentication/data and ordinary-user strict private Git/native empty-cache LFS passed without borrowing old ignored working files, host trust or the fixture administrator's private key.

One anonymous Paperless login GET returned HTTP 503 at 11:40:31 UTC in 0.169151 seconds during a scheduled capture/resumption window. Native Ready followed at 11:40:35; a fresh unchanged GET then returned 200. Schedules were not paused and mutations were not replayed. Browser authentication checks observed no HTTP/OIDC failures within their checked actions. This supports the declared capture-interruption profile, not continuous availability.

Execution limits remain explicit. Operator transcription, terminal transport, input selection and fixture/waiter assumptions required correction using actual native state. Paperless/Forgejo DNS records were initially created with the wrong TTL 3600, then corrected by exact ID to the selected 300. Keycloak's first local DNS observation window expired; later natural client convergence passed without cache flush, resolver switch or TLS bypass. Initial transient TXT observation coverage was partial for some source issuances; no all-resolver positive claim is made for those events. Restic issuance/renewal and fresh C issuance supplied the recorded positive/removal and endpoint-adoption proofs. Credential-display handling kept passwords out of transcripts; an early pre-login query-output incident was retained separately without claiming a credential compromise.

Authorized teardown completed on December 17. All three VMs, three dedicated firewalls and six Primary IPs returned native absence; leftover resource inventories were empty. Four service A records were removed, and all 80 authoritative/public A/AAAA/CNAME/challenge-TXT absence checks passed. Original and acceptance repository pairs, working credentials, fixtures, plaintext restores and the inspected run-owned raw evidence roots were deleted after compact results were retained. Shared identities, provider grants, supplied credential source, DNS zone/unrelated records, reusable trust/workstation preparation and unrelated work were preserved.

This was planned same-release recovery with A and the provider available, followed by operational retrieval on the prepared workstation. Source observations: transcript `01a27e0e-45fb-712a-afb0-7142fccc9973`, December 17, 2026.
