# Bartl integration checks

Can Paperless and Forgejo use the same Keycloak, keep their backups separate and still work after a move? The [example installation](../../docs/example-installation.md) explains the scenario.

## Run locally

From `bartl-app`, with the [supported Node.js version](../../package.json), locked dependencies installed, Bash, jq and Mike Farah yq v4, run `node --test tests/integration/*.test.mjs`. No cluster or credentials are needed.

- `connections.test.mjs` renders the four real Helm charts. It compares issuers, callbacks and repository assignments, moves a consumer and checks that a mismatched client is rejected. Install Helm and check out `bartl-keycloak`, `bartl-restic`, `bartl-paperless` and `bartl-forgejo` beside `bartl-app`. Missing tools or checkouts cause a skip, not a pass.
- `recovery.test.mjs` exercises the verification commands below against local fixtures, including failure paths. Neither test establishes that a live installation recovered.

For the live exercise, use only authorized, disposable infrastructure and synthetic data. Follow the [operator manual](../../docs/operator-manual.md) and each selected release's procedures. The fixture supplies inputs and checks, not another installer.

## Fixture topology

| Cluster ID      | Role                                                                   | Services                                        |
| --------------- | ---------------------------------------------------------------------- | ----------------------------------------------- |
| `cluster-1` (A) | Independent backup host, also the credential-free HTTPS probe (`c1n1`) | `restic`                                        |
| `cluster-2` (B) | Source                                                                 | `keycloak`, `paperless`, `forgejo`              |
| `cluster-3` (C) | Independent target, initially empty of application data                | Same three instances on replacement deployments |

Use the single-node [Base K3s profile](https://github.com/bartlapp/base-k3s/blob/main/README.md#prerequisites) and meet each package's runtime, storage and capacity requirements. The service names above are the initial instance, deployment and package IDs. The namespace and Helm release are both `backup` for Restic, `keycloak-blue` and `keycloak` for Keycloak, and the service name for Paperless and Forgejo. Use the same artifacts on B and C. See the [replacement IDs and paths](recovery.md#retain-the-coordination-inputs).

Create Restic with the initial `keycloak` repository, then add separate `paperless` and `forgejo` repositories through the selected Restic release before installing the clients. Configure Paperless and Forgejo as Keycloak OIDC clients using their declared endpoints. The checks use `reference-user`, a separate denied Paperless user `reference-denied`, a private Forgejo repository `reference` and two synthetic PDFs. Do not configure background integrations such as mail, mirrors, Actions or webhooks.

## Before you start

- Choose customer and installation IDs for the disposable fixture and an authorized service DNS zone. Use the selected zone as `DNS_ZONE` at the package/Base DNS handoffs and the installation's chosen suffix for issuance. Keep operator DNS access separate from certificate issuance access. Check that the workstation, A and C have distinguishable network sources; this fixture uses a directly reachable IPv4 path, independent administrator access and a controllable network boundary. Do not expose Git SSH beyond the verified workstation source. Check for alternate routes, including IPv6.
- Start with a disposable [installation and encrypted sibling store](../../docs/operator-manual.md#retain-local-repositories) under local Git, with the approved `pass` recipients. Keep the record, artifacts, independent administrator access, backup credentials and recovery keys available without B or Keycloak. Keep recovery keys outside A as well.
- Select a supported schedule and time zone for each application so you can observe new scheduled points within the authorized window. Allow for the packages' declared capture interruptions; the interval is a test input, not an operating recommendation.

## Run the integration checks

1. [Prepare the workstation and staging clients](verification.md#prepare-the-qualification-workstation). Use Base's [existing installation path](https://github.com/bartlapp/base-k3s/blob/main/README.md#use-an-existing-installation) to prepare A and B and an independent C. In a separate direnv-hooked Bash at the installation root, [select client trust](verification.md#prepare-test-client-trust) and supply the bundle at the package handoffs. Use Let's Encrypt staging via the [Base DNS-01 setup](https://github.com/bartlapp/base-k3s/blob/main/docs/k3s.md#prepare-dns-01-issuance).
2. Follow [Add a service](../../docs/operator-manual.md#add-a-service) in dependency order: Restic on A, then Keycloak, Paperless and Forgejo on B. Use [Base's initial DNS handoff](https://github.com/bartlapp/base-k3s/blob/main/README.md#prepare-service-dns) at each package's checkpoint. Verify issuance, complete ordinary package acceptance and exercise the [Restic client round trips](verification.md#verify-a-repository) for all three repositories. Deliberately renew Restic's certificate and [check adoption](https://github.com/bartlapp/base-k3s/blob/main/docs/k3s.md#check-renewal-and-endpoint-adoption) at the HTTPS endpoint before starting the extra fixtures.
3. [Prepare fixture inputs](verification.md#prepare-workstation-fixture-inputs), then follow [source verification](verification.md#pause-source-captures-for-acceptance) through schedule resumption. Verify native and OIDC login, document content and permissions, private HTTP/SSH Git, LFS and Forgejo artifacts.
4. Follow [lifecycle and recovery](recovery.md). Test restarts without backup access, dependency-ordered stop/start and Restic retained-state reinstall. Capture consumers before Keycloak and verify actual retirement of B before reconstructing on C from the exact selected points. Keep ordinary access restricted while checking identities, permissions, network denial, new work, Forgejo retained-state reinstall and independent archive readback. Activate dependency-first only after those checks pass and verify genuinely new scheduled points for all three applications.
5. [Verify local retrieval](verification.md#verify-local-retrieval) from fresh sibling copies without borrowing working files from the original checkout. Then [clean up](#cleanup).

## Outcome boundary

Compare useful work, saved identities and exact backup points. Investigate uncertain results before retrying or activating. An omitted check remains untested. This exercise does not qualify upgrades, loss of A or its provider, automatic failover, recovery after loss of the workstation or uninterrupted service during capture. Follow the [application contract](../../docs/application-contract.md#how-to-demonstrate-conformance) for release conformance.

If a release claim relies on this exercise, [retain its scope, results and limits with the release](../../docs/how-to-bartlize.md#keep-the-evidence-with-the-release) before cleanup. Do not commit run output.

## Cleanup

Remove test resources only within the authorized scope. Keep B off. Follow [package removal](../../docs/operator-manual.md#remove-an-application) for reachable consumers before Keycloak and remove Restic last, after all needed readbacks. [Dispose of temporary clients and fixtures](verification.md#dispose-of-test-clients-and-fixtures), then follow [Base cluster removal](https://github.com/bartlapp/base-k3s/blob/main/README.md#remove-the-selected-cluster). Verify absence of run-owned service routes, DNS records, cluster resources and authorized disposable storage. Keep the installation record and protected inputs until resource removal is verified; then remove only the run-owned repository pairs and working files. Preserve shared identities, grants, the DNS zone and unrelated records, and reusable workstation preparation.
