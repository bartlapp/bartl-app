# Integration checks: lifecycle and planned recovery

After [source acceptance and schedule resumption](verification.md#restore-source-schedules-after-acceptance), obtain authorization for the planned interruption before beginning this part of the [integration exercise](README.md#run-the-integration-checks). Keep A and its hosting services available, B reachable until final capture and retirement, and C on independent empty storage.

## Package procedures and return points

Use the matching release's [Keycloak RECOVERY](https://github.com/bartlapp/bartl-keycloak/blob/main/RECOVERY.md), [Paperless replacement](https://github.com/bartlapp/bartl-paperless/blob/main/README.md#recovery-and-replacement-upgrade) and [Forgejo replacement](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#replacement-upgrade-and-promotion) for capture, stop, reconstruction, status and activation. Resume each deployment through [Work with a service](../../docs/operator-manual.md#work-with-a-service) in its own direnv-hooked Bash terminal. Return here at the stated checkpoints; do not continue a package's activation ahead of the others.

When pausing schedules, save their actual values locally and let admitted work finish. Restore only at the named checkpoint. A timeout does not cancel work; a failed or ambiguous result blocks the affected step.

## Retain the coordination inputs

Keep `WORK_DIR` and `VALUES` and load each package's own context, namespace, release and artifact. Do not share `SOURCE_DIR`, `NS` or `CHART` between terminals. Before retirement, keep source operation files and recovery access independent of B and Keycloak. Use protected local `evidence/` only for temporary inputs and comparisons consumed by these checks.

| Package   | Source directory under `WORK_DIR`           | Target choices at owning creation step                                                                                                                                       | Target directory under `WORK_DIR`                                             |
| --------- | ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Keycloak  | `clusters/cluster-2/applications/keycloak`  | `SOURCE_DEPLOYMENT=keycloak`, `TARGET_DEPLOYMENT=keycloak-replacement`, `TARGET_PACKAGE=keycloak-replacement`, `TARGET_CLUSTER=cluster-3`, `TARGET_NAMESPACE=keycloak-green` | `clusters/cluster-3/applications/keycloak/deployments/keycloak-replacement`   |
| Paperless | `clusters/cluster-2/applications/paperless` | `SOURCE_DEPLOYMENT=paperless`, `DEPLOYMENT=paperless-replacement`, `TARGET_PACKAGE=paperless-replacement`, `TARGET_CLUSTER=cluster-3`, `TARGET_NAMESPACE=paperless-green`    | `clusters/cluster-3/applications/paperless/deployments/paperless-replacement` |
| Forgejo   | `clusters/cluster-2/applications/forgejo`   | `SOURCE_DEPLOYMENT=forgejo`, `DEPLOYMENT=forgejo-replacement`, `TARGET_PACKAGE=forgejo-replacement`, `TARGET_CLUSTER=cluster-3`, `TARGET_NAMESPACE=forgejo-green`            | `clusters/cluster-3/applications/forgejo/deployments/forgejo-replacement`     |

In each owning terminal use the row's absolute source path as `SOURCE_DIR`. Resolve the matching release before interruption and check source-data compatibility. Keep native defaults and the already-resolved package key if its artifact matches; `TARGET_PACKAGE` is a fallback for an unused key. Do not pre-create entries or replay creation on resumption. Restic stays on A with its existing package, claims and credentials.

In the separate workstation test terminal, rerun [fixture inputs](verification.md#prepare-workstation-fixture-inputs), then set these paths. Use this terminal for fixture commands unless a deployment terminal is named:

```bash
export RESTIC_DIR="$WORK_DIR/clusters/cluster-1/applications/restic"
export KC_SOURCE_DIR="$WORK_DIR/clusters/cluster-2/applications/keycloak"
export FJ_SOURCE_DIR="$WORK_DIR/clusters/cluster-2/applications/forgejo"
export PL_SOURCE_DIR="$WORK_DIR/clusters/cluster-2/applications/paperless"
export KC_TARGET_DIR="$WORK_DIR/clusters/cluster-3/applications/keycloak/deployments/keycloak-replacement"
export FJ_TARGET_DIR="$WORK_DIR/clusters/cluster-3/applications/forgejo/deployments/forgejo-replacement"
export PL_TARGET_DIR="$WORK_DIR/clusters/cluster-3/applications/paperless/deployments/paperless-replacement"
export REFERENCE_DIR="$WORK_DIR/evidence/reference"
FORGEJO_SOURCE_CONNECTIONS="$FJ_SOURCE_DIR/forgejo-connections.yaml"
FORGEJO_SSH_HOST=$(yq -er '.services.forgejo.endpoints.ssh.hostname' "$FORGEJO_SOURCE_CONNECTIONS")
FORGEJO_SSH_PORT=$(yq -er '.services.forgejo.endpoints.ssh.port' "$FORGEJO_SOURCE_CONNECTIONS")
umask 077
mkdir -p "$WORK_DIR/evidence"
```

## Exercise source operation before interruption

Complete these checks before target preparation. Do not overwrite the initial receipts with final source points.

1. Capture with [Keycloak](https://github.com/bartlapp/bartl-keycloak/blob/main/README.md#capture-a-backup), [Forgejo](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#capture-and-retry-publication) and [Paperless](https://github.com/bartlapp/bartl-paperless/blob/main/README.md#capture-publication-and-retry). After each request publishes successfully, copy its full `backup-result.json` to `evidence/<package>-source-backup.json`.
2. Save and pause each schedule through its owning procedure: `operations.deployments.keycloak.backupSuspend` for Keycloak and the service `backup.schedule` fields for Forgejo and Paperless. Drain admitted captures and publications; keep schedules paused through the Restic reinstall.
3. Use the stop half of Restic's [Stop and start](https://github.com/bartlapp/bartl-restic/blob/main/README.md#stop-and-start). Require current-generation Stopped and drained serving/lifecycle/copy work; leave A running. With backup access unavailable, restart only the application components: [Keycloak](https://github.com/bartlapp/bartl-keycloak/blob/main/README.md#restart-keycloak), [Forgejo](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#restart) and [Paperless](https://github.com/bartlapp/bartl-paperless/blob/main/README.md#restart-an-independent-component), not their database or broker. Require retained realm/user/client IDs, native login, Forgejo HTTP/SSH reads and [Paperless retained-data checks](verification.md#paperless-retained-data-checks), without initialization or restore. Then start Restic through the same procedure; require Ready, trusted HTTPS and authenticated access to all three histories.
4. Exercise persistent stop/start through [Keycloak](https://github.com/bartlapp/bartl-keycloak/blob/main/README.md#persistently-stop-and-start-keycloak), [Forgejo](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#stop-and-start) and [Paperless](https://github.com/bartlapp/bartl-paperless/blob/main/README.md#stop-start-and-restart). Stop consumers before Keycloak; start Keycloak before consumers. Require current-generation Stopped/Ready, drained work and unchanged useful data and identity. Do not scale generated workloads to stop them.
5. Record Restic's claim UID through its package inspection and [record the repository IDs](#restic-repository-identity-comparison). Follow [Supported uninstall](https://github.com/bartlapp/bartl-restic/blob/main/README.md#supported-uninstall) and [Reinstall retained state](https://github.com/bartlapp/bartl-restic/blob/main/README.md#reinstall-retained-state). Keep the controller alive through finalization; retain the claim, TLS, credentials and keys without creating another endpoint. Require Ready and matching identities, then [restore each saved point](#restic-repository-identity-comparison) and rerun the [writer/reader round trips](verification.md#verify-a-repository).
6. Restore the saved schedules through the same procedures. Require a new successful scheduled capture for each source and drain pending work before preparing C.

### Restic repository identity comparison

Before uninstall, record each repository identity from the workstation:

```bash
set -euo pipefail
umask 077
mkdir -p "$REFERENCE_DIR/restic-reinstall"
for repository in keycloak paperless forgejo; do (
  REPOSITORY_URL=$(REPOSITORY="$repository" yq -er '.backup.providers.restic.repositories[strenv(REPOSITORY)].repository' "$RESTIC_DIR/restic-connections.yaml")
  REPOSITORY_INPUTS="$RESTIC_DIR/protected/repositories/$repository"
  for key in password username restPassword; do test -s "$REPOSITORY_INPUTS/$key"; done
  export RESTIC_REPOSITORY="$REPOSITORY_URL" RESTIC_PASSWORD_FILE="$REPOSITORY_INPUTS/password"
  export RESTIC_REST_USERNAME="$(cat "$REPOSITORY_INPUTS/username")" RESTIC_REST_PASSWORD="$(cat "$REPOSITORY_INPUTS/restPassword")"
  test ! -e "$REFERENCE_DIR/restic-reinstall/$repository-id"
  restic --cacert "$RESTIC_DIR/protected/ca.crt" cat config | jq -er .id \
    > "$REFERENCE_DIR/restic-reinstall/$repository-id"
); done
```

After reinstall, compare the live identities before writing new repository test points. Do not overwrite the saved IDs:

```bash
set -euo pipefail
for repository in keycloak paperless forgejo; do (
  REPOSITORY_URL=$(REPOSITORY="$repository" yq -er '.backup.providers.restic.repositories[strenv(REPOSITORY)].repository' "$RESTIC_DIR/restic-connections.yaml")
  REPOSITORY_INPUTS="$RESTIC_DIR/protected/repositories/$repository"
  for key in password username restPassword; do test -s "$REPOSITORY_INPUTS/$key"; done
  export RESTIC_REPOSITORY="$REPOSITORY_URL" RESTIC_PASSWORD_FILE="$REPOSITORY_INPUTS/password"
  export RESTIC_REST_USERNAME="$(cat "$REPOSITORY_INPUTS/username")" RESTIC_REST_PASSWORD="$(cat "$REPOSITORY_INPUTS/restPassword")"
  restic --cacert "$RESTIC_DIR/protected/ca.crt" cat config |
    jq -e --arg expected "$(cat "$REFERENCE_DIR/restic-reinstall/$repository-id")" '.id == $expected'
); done
```

Using the workstation's native Restic client, retained append-only credentials and CA, restore each receipt's full point to a fresh protected test directory with `--verify`. Read Keycloak `.snapshotID`, Forgejo `.status.backup.snapshot` and Paperless `.status.backup.snapshotID` plus repository identity. Require successful content readback, not just a successful command.

## Prepare the Keycloak target without changing the source

Follow Keycloak [RECOVERY step 1](https://github.com/bartlapp/bartl-keycloak/blob/main/RECOVERY.md#1-retain-source-inputs-and-choose-the-target) with the table's choices. Retain the independent recovery administrator and repository inputs. Before interruption, use the Forgejo and Paperless replacement entry sections to obtain matching artifacts. Retain versions and acquisition inputs in their own shells; wait until B is retired to create replacements.

Prepare C's Base profile, isolated staging issuer and [client trust](README.md#run-the-integration-checks). Verify its cluster identity is distinct, application claims are empty and administrative access does not require B's API. Restrict HTTP/HTTPS to the verified administrator, A and C public IPv4 addresses. Admit only the workstation/administrator IPv4 `/32` to `$FORGEJO_SSH_PORT`; preserve VM administrator SSH/API access. Check the ServiceLB host port is free and inspect firewall ownership, attachments, IPv6 and alternate routes before changing rules.

Initially admit only the administrator/browser, C's actual public IPv4 and C's pod subnet to Keycloak's restricted ingress. Read `spec.podCIDR` using C's selected context and verify actual ingress sources and node egress. Same-node OIDC can retain pod addresses; a shared or untrusted pod network requires a separately chosen narrower policy. Exclude A at ingress and verify its public address differs from the administrator's. Use an isolated browser at the actual administrator source rather than widening review CIDRs.

## Withdraw writes, capture consumers first and retire B

Agree the interruption and accepted data-loss boundary. End HTTP/API/Git SSH sessions, stop writers and prevent schedules or other operators from resuming B. This profile has no Actions, mail, mirrors, federation or external webhooks. If any are present, resolve how to enforce withdrawal before proceeding.

In B's provider context, confirm the managed VM, firewall and attachments. Withdraw HTTP/HTTPS and the source declaration's `$FORGEJO_SSH_PORT` admissions through the native provider interface. Keep independent VM administrator SSH/API access for final capture. Verify no alternate route or established writer remains; changing firewall rules alone does not drain sessions.

| Order | Owning operation, supplied inputs and return point                                                                                                                                                                                                                                                                                               | Preserve outside B                                                                                                                                                   |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | Forgejo [Capture final writes before source stop](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#capture-final-writes-before-source-stop), source `forgejo`: fresh final capture and durable stop atomically; successful publication and current-generation Stopped/drain, HTTP route withdrawn and SSH without serving endpoints | Full `backup-result.json` → `evidence/forgejo-final-backup.json`, `source-pvc.json` → `evidence/forgejo-source-pvc.json`, retained source hostname and schedule file |
| 2     | Paperless [Final capture and source stop](https://github.com/bartlapp/bartl-paperless/blob/main/README.md#final-capture-and-source-stop), source `paperless`: fresh final point before source retirement; successful publication, Stopped/drain and retained PVC inspection                                                                      | Full receipt → `evidence/paperless-final-backup.json`, PVC record → `evidence/paperless-source-pvc.json`, source schedule file                                       |
| 3     | Keycloak [RECOVERY step 2](https://github.com/bartlapp/bartl-keycloak/blob/main/RECOVERY.md#2-capture-final-writes-and-retire-a-reachable-source), source `keycloak`, only after both consumers are retired; complete its ordered final capture and retirement, not an improvised whole-stack stop before capture                                | Full receipt → `evidence/keycloak-final-backup.json`, PVC record → `evidence/keycloak-source-pvc.json`                                                               |

Keep the source controllers and CRs as each package specifies through acceptance. Retain the source directories, protected inputs and schedule files independently. When no publication is pending, match B's retained VM identity, power it off through the responsible infrastructure interface and verify that server's actual powered-off state. Keep B off through disposal with restart automation disabled. An uncertain result or unexpected return blocks progress; use the [interrupted cutover procedure](../../docs/operator-manual.md#interrupted-cutover). The final points are not an atomic stack snapshot.

## Recover Keycloak to restricted acceptance

In Keycloak's target terminal follow [RECOVERY step 3](https://github.com/bartlapp/bartl-keycloak/blob/main/RECOVERY.md#3-prepare-independent-target-access-storage-and-credentials) and [step 4](https://github.com/bartlapp/bartl-keycloak/blob/main/RECOVERY.md#4-route-dns-install-and-inspect-reconstruction) with the C choices and `evidence/keycloak-final-backup.json`. For Keycloak DNS use step 4, not the consumer DNS checkpoint. Supply the verified source binding from **Prepare DNS**, the separate operator credential and C's ingress address. Require authoritative/public convergence and the binding update. Keep ingress disabled until the restricted route and Certificate are ready.

Follow [step 5](https://github.com/bartlapp/bartl-keycloak/blob/main/RECOVERY.md#5-accept-under-restricted-access) with the administrator/C-public/C-pod allowances. Run the independent denial tests below before admitting A.

Require the exact recovery point, current-generation Ready, independent claim UIDs and backing storage, retained realm/user/client IDs and fresh native administration. Complete the package's disposable-user create/read/delete and subsequent capture/readback. Save `recovered-backup-result.json` separately as `evidence/keycloak-recovered-backup.json`. **Stop before step 6, Open service.**

### Independent denial tests

First verify trusted account and administration access from the allowed workstation. A must already reach C at the provider boundary but remain excluded by the Keycloak allowlist. Check the [installation SSH alias](../../docs/operator-manual.md#native-installation-ssh) `c1n1` against A's retained identity before probing. From the workstation, use A for these credential-free probes, streaming the public CA without creating files on A:

```bash
set -euo pipefail
: "${ADMIN_IP:?Supply the verified administrator IPv4}"
for url in "$KC_ISSUER/account/" "https://$KC_HOST/admin/master/console/"; do
  code=$(ssh -o BatchMode=yes -o StrictHostKeyChecking=yes c1n1 \
    "curl --cacert /dev/stdin --silent --show-error -o /dev/null -w '%{http_code}' '$url'" < "$TEST_CA_BUNDLE")
  test "$code" = 403
  code=$(ssh -o BatchMode=yes -o StrictHostKeyChecking=yes c1n1 \
    "curl --cacert /dev/stdin --silent --show-error -o /dev/null -w '%{http_code}' -H 'X-Forwarded-For: $ADMIN_IP' '$url'" < "$TEST_CA_BUNDLE")
  test "$code" = 403
done
```

Require HTTP 403; connection failure or server error is not denial. From the workstation, admit only A's verified `/32` through the Keycloak procedure, leaving maintenance and backup suspension in place. Require successful HTTPS discovery from A with streamed public trust and the exact declared issuer, then remove A's temporary allowance. Keep C-public, C-pod and workstation access; A is not an OIDC consumer. Return to Keycloak acceptance before recovering Paperless.

## Recover Paperless before Forgejo

In the Paperless source shell, follow [Prepare the independent target](https://github.com/bartlapp/bartl-paperless/blob/main/README.md#prepare-the-independent-target) with the table's C choices, matching artifact and native default. Supply the original keys, OIDC inputs and independently retained repository credentials. [Move the hostname](#move-a-consumer-hostname) at the DNS handoff, then complete Certificate setup and [Reconstruct, review and activate](https://github.com/bartlapp/bartl-paperless/blob/main/README.md#reconstruct-review-and-activate) only through restricted acceptance. Initially set `REVIEW_CIDR` to the verified administrator `/32` and leave ordinary ingress disabled.

Require current-generation Ready, independent claims, the declared native version and the final receipt's exact full `.status.backup.snapshotID` and repository identity. Verify trusted HTTPS from the allowed workstation first. Before admitting A at the Middleware, run both credential-free probes:

```bash
set -euo pipefail
: "${ADMIN_IP:?Supply the verified administrator IPv4}"
for header in ordinary forged; do
  if [ "$header" = forged ]; then
    code=$(ssh -o BatchMode=yes -o StrictHostKeyChecking=yes c1n1 \
      "curl --cacert /dev/stdin --silent --show-error -o /dev/null -w '%{http_code}' -H 'X-Forwarded-For: $ADMIN_IP' 'https://$PAPERLESS_HOST'" < "$TEST_CA_BUNDLE")
  else
    code=$(ssh -o BatchMode=yes -o StrictHostKeyChecking=yes c1n1 \
      "curl --cacert /dev/stdin --silent --show-error -o /dev/null -w '%{http_code}' 'https://$PAPERLESS_HOST'" < "$TEST_CA_BUNDLE")
  fi
  test "$code" = 403
done
```

After both probes return 403, add only A's verified `/32` to the package's review Middleware. Require successful trusted HTTPS from the same credential-free A probe, then remove that allowance. Keep workstation review access and provider restrictions.

Run [retained-data checks](verification.md#paperless-retained-data-checks) with the original tokens, fresh browser OIDC and the package's records review. Verify unchanged user IDs, grants, search and original bytes. Confirm that no fixture writes or authority changes occurred on B after final capture.

Run [Paperless new work](verification.md#paperless-new-work-after-recovery), then capture through the package terminal. Save the full target `backup-result.json` as `evidence/paperless-recovered-backup.json` and complete [independent readback](#read-paperless-new-work-from-the-subsequent-backup). **Stop before ordinary activation**, with ordinary ingress disabled, review restricted and schedules suspended.

## Recover Forgejo while all applications remain restricted

In the Forgejo source shell, follow [Prepare the replacement](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#prepare-the-replacement) with the table's C choices and matching artifact. Keep `SOURCE_DIR`, the original hostname, saved schedule and acquisition inputs. The package prepares independent claims and retained identity, configuration, client CA and repository Secrets. Do not regenerate keys or bootstrap users or register another OIDC source. Use ordinary ingress behind C's restricted provider rules, with workstation-only Git SSH and independent VM administration.

Once declared, compare the target's HTTPS and SSH endpoints in the workstation test terminal before DNS, installation or acceptance:

```bash
set -euo pipefail
FORGEJO_SOURCE_CONNECTIONS="$FJ_SOURCE_DIR/forgejo-connections.yaml"
FORGEJO_TARGET_CONNECTIONS="$FJ_TARGET_DIR/forgejo-connections.yaml"
FORGEJO_SSH_HOST=$(yq -er '.services.forgejo.endpoints.ssh.hostname' "$FORGEJO_SOURCE_CONNECTIONS")
FORGEJO_SSH_PORT=$(yq -er '.services.forgejo.endpoints.ssh.port' "$FORGEJO_SOURCE_CONNECTIONS")
TARGET_FORGEJO_HOST=$(yq -er '.services.forgejo.endpoints.https.hostname' "$FORGEJO_TARGET_CONNECTIONS")
TARGET_FORGEJO_SSH_HOST=$(yq -er '.services.forgejo.endpoints.ssh.hostname' "$FORGEJO_TARGET_CONNECTIONS")
TARGET_FORGEJO_SSH_PORT=$(yq -er '.services.forgejo.endpoints.ssh.port' "$FORGEJO_TARGET_CONNECTIONS")
test "$TARGET_FORGEJO_HOST" = "$(yq -er '.services.forgejo.endpoints.https.hostname' "$FORGEJO_SOURCE_CONNECTIONS")"
test "$TARGET_FORGEJO_SSH_HOST" = "$FORGEJO_SSH_HOST"
test "$TARGET_FORGEJO_SSH_PORT" = "$FORGEJO_SSH_PORT"
```

Only proceed with identical endpoints. [Move the declared hostname(s)](#move-a-consumer-hostname), then follow the package's Certificate, installation and [Reconstruct and accept](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#reconstruct-and-accept) procedures. Require the exact final `.status.backup.snapshot` from `evidence/forgejo-final-backup.json`, current-generation Ready, the declared native version and independent PVCs. Verify ServiceLB's actual SSH address, serving endpoints and workstation-only admission. Verify HTTPS with the staging trust bundle and SSH with the retained host key. **Stop before Activate the replacement.**

Pause workstation writers and verify both hostnames resolve to C. From the workstation, test TCP access to Forgejo HTTP/HTTPS and the declared Git SSH port. Temporarily remove only the workstation/administrator source from those rules, require connection timeouts on the same host/port pairs, then restore exactly its prior admission through the independent infrastructure interface and require connectivity again. Keep VM administrator SSH/API and A/C web access unchanged. A DNS, TLS, refusal or server error is not a timeout. Inspect actual rules before resuming an interrupted change.

Run [recovered-data checks](verification.md#verify-the-same-data-after-recovery), including fresh OIDC, Keycloak IDs and the new Git write. Allow C's server-side OIDC without opening ordinary access. Resume [Forgejo fixture access](verification.md#prepare-forgejo-fixture-access) in the workstation terminal to create distinct subsequent-point fixtures:

```bash
set -euo pipefail
set +x
cd "$REFERENCE_DIR/forgejo"
command -v sqlite3
RECOVERY_MARKER="reference-recovered-$(openssl rand -hex 16)"
printf '%s\n' "$RECOVERY_MARKER" > recovery-marker
printf '%s\n' "$RECOVERY_MARKER-issue-content" > recovery-issue-body.txt
printf '%s\n' "$RECOVERY_MARKER-package-content" > recovery-package.txt
forgejo_api --json "$(jq -nc --arg marker "$RECOVERY_MARKER" \
  '{title:$marker,body:($marker + "-issue-content")}')" \
  "$FORGEJO_URL/api/v1/repos/$FORGEJO_OWNER/reference/issues" > recovery-issue.json
forgejo_api --upload-file recovery-package.txt \
  "$FORGEJO_URL/api/packages/$FORGEJO_OWNER/generic/reference-recovered/1.0.0/package.txt"
forgejo_api "$(jq -er .url recovery-issue.json)" |
  jq -e --arg marker "$RECOVERY_MARKER" \
    '.title == $marker and .body == ($marker + "-issue-content")'
forgejo_api "$FORGEJO_URL/api/packages/$FORGEJO_OWNER/generic/reference-recovered/1.0.0/package.txt" \
  > recovery-package-readback.txt
cmp recovery-package.txt recovery-package-readback.txt
forgejo_api "$FORGEJO_URL/api/v1/packages/$FORGEJO_OWNER/generic/reference-recovered/1.0.0" \
  > recovery-package-record.json
```

Capture through the Forgejo package and save the full target `backup-result.json` as `evidence/forgejo-recovered-backup.json`. Keep the marker, expected bytes and issue/package receipts for the post-reinstall readback.

## Reinstall Forgejo with retained state

Resume the Forgejo target terminal with C still restricted and B off. After publication finishes, save the PVC inventory, then follow [Removal and retained-state reinstall](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#removal-and-retained-state-reinstall):

```bash
kubectl --context "$KUBE_CONTEXT" -n "$NS" get pvc -o json > "$WORK_DIR/evidence/forgejo-before-reinstall-pvc.json"
```

Require current-generation stop/drain and no pending publication. Keep the controller alive through CR deletion and finalization, then uninstall with Helm. Keep both claims and TLS, identity, configuration and repository Secrets. Reinstall the same native version with the retained inputs and a new CR with explicit start intent.

Require current-generation Ready and unchanged claim UIDs and identities. Repeat the target declaration comparison above before testing. Keep workstation-only SSH and the same `known_hosts` entry; do not accept a replacement key. Repeat the first HTTP clone/content/API block in [recovered-data checks](verification.md#verify-the-same-data-after-recovery) with `reinstalled-http` instead of `recovered-http`; that block does not mutate the server. Verify fresh browser OIDC and read-only collaboration. Resume [Forgejo fixture access](verification.md#prepare-forgejo-fixture-access) in the workstation terminal for a new SSH write:

```bash
set -euo pipefail
set +x
cd "$REFERENCE_DIR/forgejo"
GIT_LFS_SKIP_SMUDGE=1 git clone \
  "ssh://git@$FORGEJO_SSH_HOST:$FORGEJO_SSH_PORT/$FORGEJO_OWNER/reference.git" reinstalled-ssh
cd reinstalled-ssh
git checkout -b verify-reinstalled-write
printf 'New write after retained reinstall\n' > reinstalled.txt
git add reinstalled.txt
git commit -m 'Verify reinstalled write authority'
git push origin HEAD:main
git rev-parse HEAD > ../reinstalled-head
cd ../reinstalled-http
git fetch origin main
git merge-base --is-ancestor "$(cat ../reinstalled-head)" origin/main
git show origin/main:reinstalled.txt
```

In the Forgejo terminal, use [Capture and retry publication](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#capture-and-retry-publication) to publish another complete point. Compare claim UIDs and save its receipt:

```bash
kubectl --context "$KUBE_CONTEXT" -n "$NS" get pvc -o json |
  jq -e --slurpfile before "$WORK_DIR/evidence/forgejo-before-reinstall-pvc.json" \
    '([.items[].metadata.uid]|sort) == ([$before[0].items[].metadata.uid]|sort)'
cp "$INSTALL_DIR/backup-result.json" "$WORK_DIR/evidence/forgejo-reinstalled-backup.json"
```

## Read new work from the subsequent backup

Restore the exact post-reinstall point on the workstation, not the live PVC or a clone. Keep A available. Resume [fixture inputs](verification.md#prepare-workstation-fixture-inputs) and retrieve missing credentials as at [repository verification](verification.md#verify-a-repository). Use native Restic over verified HTTPS. The [Forgejo capture layout](https://github.com/bartlapp/bartl-forgejo/blob/main/cmd/worker/files.go) is format 1, with `capture/manifest.json`, `members[].path`/`sha256` and state at `capture/state/`.

```bash
set -euo pipefail
set +x
cd "$REFERENCE_DIR"
umask 077
SNAPSHOT=$(jq -er '.status.backup | select(.success == true) | .snapshot | select(test("^[a-f0-9]{64}$"))' "$WORK_DIR/evidence/forgejo-reinstalled-backup.json")
RESTIC_REPOSITORY="$(yq -er '.backup.providers.restic.repositories.forgejo.repository' "$RESTIC_DIR/restic-connections.yaml")"
export RESTIC_REPOSITORY
REPOSITORY_INPUTS="$RESTIC_DIR/protected/repositories/forgejo"
for key in password username restPassword; do test -s "$REPOSITORY_INPUTS/$key"; done
test -s "$RESTIC_DIR/protected/ca.crt"
export RESTIC_CACERT="$RESTIC_DIR/protected/ca.crt"
export RESTIC_PASSWORD_FILE="$REPOSITORY_INPUTS/password"
export RESTIC_REST_USERNAME="$(cat "$REPOSITORY_INPUTS/username")"
export RESTIC_REST_PASSWORD="$(cat "$REPOSITORY_INPUTS/restPassword")"
test ! -e "$REFERENCE_DIR/reinstalled-restore"
restic restore "$SNAPSHOT" --target "$REFERENCE_DIR/reinstalled-restore" --verify
FORGEJO_OWNER=$(jq -er '.owner.login | select(type == "string" and length > 0)' "$REFERENCE_DIR/forgejo/repository.json")
REPOSITORY_OWNER=$(printf '%s' "$FORGEJO_OWNER" | tr '[:upper:]' '[:lower:]')
repo="$REFERENCE_DIR/reinstalled-restore/capture/state/data/repositories/$REPOSITORY_OWNER/reference.git"
actual=$(git --git-dir="$repo" show main:recovered.txt)
test "$actual" = 'New write on recovered C'
test "$(git --git-dir="$repo" show main:reinstalled.txt)" = 'New write after retained reinstall'
cd "$REFERENCE_DIR/reinstalled-restore/capture"
jq -e '.format == 1 and .instance == "forgejo" and
  (.installation | length > 0) and (.operation | length > 0) and (.members | length > 0)' manifest.json
jq -e --slurpfile state state/.bartl/state.json \
  '.installation == $state[0].installation and .instance == $state[0].instance and
   .version == $state[0].version' manifest.json
jq -r '.members[] | select(.sha256 != null) | "\(.sha256)  state/\(.path)"' \
  manifest.json > "$REFERENCE_DIR/reinstalled-members.sha256"
shasum -a 256 --check "$REFERENCE_DIR/reinstalled-members.sha256"
test "$(sqlite3 -readonly state/data/forgejo.db 'PRAGMA integrity_check;')" = ok
sqlite3 -readonly state/data/forgejo.db .dump > "$REFERENCE_DIR/reinstalled-database.sql"
RECOVERY_MARKER=$(cat "$REFERENCE_DIR/forgejo/recovery-marker")
jq -Rse --arg body "$RECOVERY_MARKER-issue-content" 'contains($body)' \
  "$REFERENCE_DIR/reinstalled-database.sql"
PACKAGE_SHA=$(shasum -a 256 "$REFERENCE_DIR/forgejo/recovery-package.txt" | cut -d ' ' -f 1)
PACKAGE_MEMBER=$(jq -er --arg hash "$PACKAGE_SHA" \
  '[.members[] | select(.sha256 == $hash) | .path] | select(length == 1) | .[0]' manifest.json)
cmp "$REFERENCE_DIR/forgejo/recovery-package.txt" "state/$PACKAGE_MEMBER"
```

Require every file checksum, SQLite integrity, both new Git writes, the unique issue body and exact package bytes. Keep the native capture metadata, point ID and results. Dispose of the plaintext export and restored tree under the authorized cleanup scope, not the retained working inputs or encrypted entries. Then [open the dependency](#open-the-dependency-before-its-consumer).

## Open the dependency before its consumer

Only after all restricted acceptance, retained reinstall and subsequent-backup readback checks pass:

1. In the Keycloak target shell execute [RECOVERY step 6, Open service](https://github.com/bartlapp/bartl-keycloak/blob/main/RECOVERY.md#6-open-service). Return with maintenance removed and its approved schedule restored; keep the provider restriction until successful.
2. Restore C's agreed ordinary HTTP/HTTPS admission at the provider interface, retaining **workstation-only Forgejo Git SSH** and unchanged independent VM administrator SSH/API access. The shared web ports also expose Forgejo, so both consumers must already have passed restricted acceptance and readback. Paperless still uses restricted review. Verify ordinary Keycloak access.
3. In Forgejo's target shell, follow [Activate the replacement](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#activate-the-replacement) with the original source directory to restore its schedule. Do not widen Git SSH admission.
4. In Paperless's target shell, use only the final activation block of [Reconstruct, review and activate](https://github.com/bartlapp/bartl-paperless/blob/main/README.md#reconstruct-review-and-activate) with the original source directory. Remove the review route, enable ordinary ingress and restore the saved schedule.

Verify current-generation Ready, fresh ordinary native/OIDC login and retained data and permissions for all three applications. Use native package status to verify a new successful scheduled capture for each. The schedule field or a previous manual or scheduled point does not count. Keep B off and source intent stopped. Continue with [local retrieval](verification.md#verify-local-retrieval) before cleanup.

## Move a consumer hostname

At Paperless's or Forgejo's DNS handoff, after B is off and C is prepared, run this in the calling target terminal. Set `DNS_HOST` from the package's already-loaded HTTPS declaration and supply the authorized `DNS_ZONE` chosen for this installation. Keycloak uses its own handoff to Base; Restic stays on A.

```bash
set -euo pipefail
: "${DNS_ZONE:?Supply the authorized service DNS zone}"
SOURCE_VM=$(yq -er '.clusters.cluster-2.nodes | keys | select(length == 1) | .[0]' "$VALUES")
DNS_SOURCE_IPV4=$(SOURCE_VM="$SOURCE_VM" yq -er \
  '.vms[strenv(SOURCE_VM)].observed.primaryIPv4.address' "$VALUES")
test -n "$DNS_SOURCE_IPV4"
DNS_IPV4=$(kubectl --context "$KUBE_CONTEXT" -n kube-system get service traefik \
  -o jsonpath='{.status.loadBalancer.ingress[0].ip}')
test -n "$DNS_IPV4"
```

Follow Base's [Change a service address](https://github.com/bartlapp/base-k3s/blob/main/README.md#change-a-service-address) with the separate operator grant. Inspect the live record, preserve ID and TTL, and verify authoritative, public and client routes. An already matching target needs no write; extra A, AAAA/CNAME or ownership conflicts stop the move. For a distinct Forgejo SSH hostname, repeat the handoff with the verified SSH hostname and source/target SSH addresses (the same node IPv4s here).

Require the administrator and A to resolve and reach C before acceptance. A port-80 check proves routing only; use verified HTTPS for acceptance. Return to the calling procedure without repeating the DNS update. DNS-01 does not require opening public HTTP.

## Read Paperless new work from the subsequent backup

Before ordinary activation, resume [fixture inputs](verification.md#prepare-workstation-fixture-inputs) and retrieve missing Restic credentials as at [repository verification](verification.md#verify-a-repository). Read the exact subsequent Paperless point on the workstation, not the live volume:

```bash
set -euo pipefail
set +x
cd "$REFERENCE_DIR"
umask 077
RESTIC_REPOSITORY="$(yq -er '.backup.providers.restic.repositories.paperless.repository' "$RESTIC_DIR/restic-connections.yaml")"
export RESTIC_REPOSITORY
REPOSITORY_INPUTS="$RESTIC_DIR/protected/repositories/paperless"
for key in password username restPassword; do test -s "$REPOSITORY_INPUTS/$key"; done
test -s "$RESTIC_DIR/protected/ca.crt"
export RESTIC_CACERT="$RESTIC_DIR/protected/ca.crt"
export RESTIC_PASSWORD_FILE="$REPOSITORY_INPUTS/password"
export RESTIC_REST_USERNAME="$(cat "$REPOSITORY_INPUTS/username")"
export RESTIC_REST_PASSWORD="$(cat "$REPOSITORY_INPUTS/restPassword")"
SNAPSHOT=$(jq -er '.status.backup | select(.phase=="Published") |
  .snapshotID | select(test("^[a-f0-9]{64}$"))' "$WORK_DIR/evidence/paperless-recovered-backup.json")
test "$(restic cat config | jq -er .id)" = \
  "$(jq -er '.status.backup.repositoryID' "$WORK_DIR/evidence/paperless-recovered-backup.json")"
restic cat snapshot "$SNAPSHOT" > paperless-snapshot.json
CAPTURE_PATH=$(jq -er '.paths | select(length==1) | .[0] |
  select(test("^/staging/captures/[a-zA-Z0-9-]{1,100}$"))' paperless-snapshot.json)
test ! -e paperless-readback
restic restore "$SNAPSHOT" --target "$REFERENCE_DIR/paperless-readback" --verify
cd "$REFERENCE_DIR/paperless-readback$CAPTURE_PATH"
jq -e --arg installation "$INSTALLATION_ID" '.format==2 and
  .identity.installation==$installation and .identity.instance=="paperless" and
  .files["database.dump"].bytes > 0' bartl-manifest.json
jq -r '.files | to_entries[] | "\(.value.sha256)  \(.key)"' bartl-manifest.json \
  > "$REFERENCE_DIR/paperless-members.sha256"
shasum -a 256 --check "$REFERENCE_DIR/paperless-members.sha256"
for name in baseline recovered; do
  expected=$(shasum -a 256 "$REFERENCE_DIR/paperless/$name.pdf" | cut -d ' ' -f 1)
  jq -r --arg hash "$expected" '.files | to_entries[] |
    select(.value.sha256==$hash) | .key' bartl-manifest.json \
    > "$REFERENCE_DIR/paperless-matching-members"
  test -s "$REFERENCE_DIR/paperless-matching-members"
  while IFS= read -r member; do
    cmp "$REFERENCE_DIR/paperless/$name.pdf" "$member"
  done < "$REFERENCE_DIR/paperless-matching-members"
done
pg_restore --data-only --file="$REFERENCE_DIR/paperless-database.sql" database.dump
jq -Rse 'contains("Synthetic Recovered")' "$REFERENCE_DIR/paperless-database.sql"
```

Require manifest hashes, both original PDFs and the new document title in the native database dump. See Paperless's [capture layout](https://github.com/bartlapp/bartl-paperless/blob/main/runtime/native.py). Dispose of the plaintext dump and tree under the authorized cleanup scope, then return to [Paperless restricted acceptance](#recover-paperless-before-forgejo).
