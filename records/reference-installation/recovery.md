# Reference qualification: lifecycle and planned recovery

Run this chapter for the selected **full** [reference qualification](README.md#selected-test-objectives), after [source acceptance](verification.md). A remains available; B must remain reachable until final capture and retirement; C must have independent empty storage. Obtain authorization for the planned interruption. This exercise does not qualify provider loss or source-independent fencing.

## Package procedures and return points

Use the selected release's [Keycloak RECOVERY](https://github.com/bartlapp/bartl-keycloak/blob/main/RECOVERY.md), [Paperless replacement](https://github.com/bartlapp/bartl-paperless/blob/main/README.md#recovery-and-replacement-upgrade) and [Forgejo replacement](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#replacement-upgrade-and-promotion) procedures for native capture/stop/restore, migration, status and activation. Resume each retained directory through [Work with a service](../../docs/operator-workstation.md#work-with-a-service), using separate direnv-hooked Bash terminals and the version-bound README. Return here at the named checkpoints.

Forgejo readback requires the post-reinstall point. Pause interfering capture schedules through package configuration, retain actual previous values in temporary local files, drain admitted work and restore only at the named acceptance boundary. Timeout is not cancellation; failed or ambiguous native work blocks the affected path.

## Retain the coordination inputs

In each package terminal retain its own source/target variables through the owning procedure. Keep the existing `WORK_DIR`/`VALUES`; package loaders supply context, namespace, release and recorded artifact. Generic `SOURCE_DIR`, `NS` and `CHART` must not pass between packages. Test receipts go in protected local `evidence/`, never inventory. Preserve recovery keys, access and source operation files independently of B and Keycloak before retirement.

| Package   | Source directory under `WORK_DIR`           | Target choices at owning creation step                                                                                                                                       | Target directory under `WORK_DIR`                                             |
| --------- | ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Keycloak  | `clusters/cluster-2/applications/keycloak`  | `SOURCE_DEPLOYMENT=keycloak`, `TARGET_DEPLOYMENT=keycloak-replacement`, `TARGET_PACKAGE=keycloak-replacement`, `TARGET_CLUSTER=cluster-3`, `TARGET_NAMESPACE=keycloak-green` | `clusters/cluster-3/applications/keycloak/deployments/keycloak-replacement`   |
| Paperless | `clusters/cluster-2/applications/paperless` | `SOURCE_DEPLOYMENT=paperless`, `DEPLOYMENT=paperless-replacement`, `TARGET_PACKAGE=paperless-replacement`, `TARGET_CLUSTER=cluster-3`, `TARGET_NAMESPACE=paperless-green`    | `clusters/cluster-3/applications/paperless/deployments/paperless-replacement` |
| Forgejo   | `clusters/cluster-2/applications/forgejo`   | `SOURCE_DEPLOYMENT=forgejo`, `DEPLOYMENT=forgejo-replacement`, `TARGET_PACKAGE=forgejo-replacement`, `TARGET_CLUSTER=cluster-3`, `TARGET_NAMESPACE=forgejo-green`            | `clusters/cluster-3/applications/forgejo/deployments/forgejo-replacement`     |

`SOURCE_DIR` is the row's absolute source directory. Replacement package names are unused fallback keys only: preserve the owner's resolved matching existing key if the artifact already matches. Resolve the target once before interruption and check declared source-data compatibility. Keep native defaults; same release means recovery, not upgrade. Do not pre-create entries or replay creation on resumption. Restic stays at `clusters/cluster-1/applications/restic`, with its existing package, claims and credentials.

In the dedicated workstation test terminal, first rerun [workstation fixture inputs](verification.md#prepare-workstation-fixture-inputs). Keep this terminal separate from package terminals; fixture commands below run here unless a package terminal is named. Set the following coordination paths on resumption:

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

Complete these lifecycle checks before target preparation. Retain their initial receipts separately from the later final source points.

1. In each resumed source package, execute its capture procedure: [Keycloak Capture a backup](https://github.com/bartlapp/bartl-keycloak/blob/main/README.md#capture-a-backup), [Forgejo Capture and retry publication](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#capture-and-retry-publication), [Paperless Capture, publication and retry](https://github.com/bartlapp/bartl-paperless/blob/main/README.md#capture-publication-and-retry). Return after this request's successful complete publication. Copy each full native `backup-result.json` to `evidence/<package>-source-backup.json` before the next capture overwrites it.
2. Save and pause all three actual schedules through each package's configuration interface; Keycloak uses its `operations.deployments.keycloak.backupSuspend` input, Forgejo/Paperless their service `backup.schedule` fields. Finish all admitted capture/publication work. Keep schedules paused through the Restic reinstall.
3. In the resumed Restic terminal run only the stop half of [Stop and start](https://github.com/bartlapp/bartl-restic/blob/main/README.md#stop-and-start). Return with current-generation Stopped, drained serving/lifecycle/copy work; A remains running. Restart each source's **application component**, not its database/broker: [Keycloak Restart Keycloak](https://github.com/bartlapp/bartl-keycloak/blob/main/README.md#restart-keycloak), [Forgejo Restart](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#restart), [Paperless Restart an independent component](https://github.com/bartlapp/bartl-paperless/blob/main/README.md#restart-an-independent-component). Require retained realm/user/client IDs, native login, Forgejo HTTP/SSH reads and [Paperless retained-data checks](verification.md#paperless-retained-data-checks) while backup access is unavailable. Neither initialization nor restoration is acceptable. Then complete Restic's start half; require Ready, trusted HTTPS and authenticated access to all three histories.
4. Exercise persistent stop/start through [Keycloak](https://github.com/bartlapp/bartl-keycloak/blob/main/README.md#persistently-stop-and-start-keycloak), [Forgejo](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#stop-and-start) and [Paperless](https://github.com/bartlapp/bartl-paperless/blob/main/README.md#stop-start-and-restart). Stop consumers before Keycloak; start Keycloak before consumers. Return with current-generation Stopped/Ready, drained work and unchanged useful data/identity. Do not scale generated workloads to implement persistent stop.
5. Record Restic's claim UID through its package inspection and each repository's native identity using the test block below. Execute [Supported uninstall](https://github.com/bartlapp/bartl-restic/blob/main/README.md#supported-uninstall) followed by [Reinstall retained state](https://github.com/bartlapp/bartl-restic/blob/main/README.md#reinstall-retained-state). Keep the controller alive through finalization; retain the same claim, TLS, credentials and repository keys, without endpoint creation. Return with Ready and unchanged claim/repository identities. On the workstation restore each saved source point with its append-only credentials and CA, and repeat [repository writer/reader round trips](verification.md#verify-a-repository) with retained inputs.
6. Restore the saved schedules through the same owner configuration procedures and observe a new successful scheduled capture for each source. This proves admission resumed, not merely that the schedule field was restored. Keep pending work drained before target preparation.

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

Keep these pre-operation identities; do not overwrite them with post-operation observations. After the owning reinstall has completed, compare on the workstation before creating new endpoint-test points:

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

For saved-point restore select each source receipt's **full** point through native Restic on the workstation, restore to a fresh protected test directory with `--verify`, and require successful content readback. Read the package-specific receipt fields: Keycloak `.snapshotID`; Forgejo `.status.backup.snapshot`; Paperless `.status.backup.snapshotID` plus repository identity.

## Prepare the Keycloak target without changing the source

Execute Keycloak [RECOVERY step 1](https://github.com/bartlapp/bartl-keycloak/blob/main/RECOVERY.md#1-retain-source-inputs-and-choose-the-target) with the table's source/target choices. Retain the independent recovery administrator and repository inputs. Acquire Forgejo/Paperless replacement artifacts through their respective replacement entry sections now, before interruption; target creation waits for retirement. Retain resolved versions and acquisition staging in their own shells.

Prepare C's Base profile, isolated staging issuer and [client trust](README.md#test-tls-profile) without application state. Require a distinct cluster identity, empty application claims and independent access; source API access must not be needed after B is off. Restrict C's HTTP/HTTPS to the actual administrator, A and C public IPv4 addresses, and the declared `$FORGEJO_SSH_PORT` to the verified workstation/administrator IPv4 `/32` alone. Preserve VM administrator SSH/API access. Use K3s ServiceLB for Forgejo's default SSH Service, with its host port free. Inspect live ownership, all firewall attachments, IPv6 and alternate routes before changing provider rules.

Keycloak's restricted ingress must initially admit the administrator/browser, C's actual public IPv4 and C's allocated pod subnet (read `spec.podCIDR` using C's selected loader context), but not A. Same-node consumer OIDC traffic in this dedicated K3s profile can retain pod addresses. A shared/untrusted pod network needs a separately selected narrower policy, not admission of every pod by assumption. Verify actual ingress-observed sources and native node egress. A and the administrator must have different verified public addresses. Do not widen review CIDRs for a same-host browser; use an isolated browser at the actual administrator source.

## Withdraw writes, capture consumers first and retire B

Agree the interruption and accepted data-loss boundary. End HTTP/API/Git SSH sessions, stop client writers and prevent schedules/other operators from resuming B. This synthetic profile has no Actions, mail, mirrors, federation or external webhooks; if that changes, enforced withdrawal is an unresolved prerequisite, not a new implied permission.

In the selected B infrastructure/provider context, inspect the recorded managed VM/firewall and all attachments, then withdraw HTTP/HTTPS and the source declaration's `$FORGEJO_SSH_PORT` admissions at the native provider interface. Keep independent VM administrator SSH/API access for final capture unchanged; Git SSH and VM administrator SSH are different routes. Verify no alternate route or established writer remains; firewall changes alone do not prove drainage.

| Order | Owning operation, supplied inputs and return point                                                                                                                                                                                                                                                                                               | Preserve outside B                                                                                                                                                   |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | Forgejo [Capture final writes before source stop](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#capture-final-writes-before-source-stop), source `forgejo`: fresh final capture and durable stop atomically; successful publication and current-generation Stopped/drain, HTTP route withdrawn and SSH without serving endpoints | Full `backup-result.json` → `evidence/forgejo-final-backup.json`, `source-pvc.json` → `evidence/forgejo-source-pvc.json`, retained source hostname and schedule file |
| 2     | Paperless [Final capture and source stop](https://github.com/bartlapp/bartl-paperless/blob/main/README.md#final-capture-and-source-stop), source `paperless`: fresh final point before source retirement; successful publication, Stopped/drain and retained PVC inspection                                                                      | Full receipt → `evidence/paperless-final-backup.json`, PVC record → `evidence/paperless-source-pvc.json`, source schedule file                                       |
| 3     | Keycloak [RECOVERY step 2](https://github.com/bartlapp/bartl-keycloak/blob/main/RECOVERY.md#2-capture-final-writes-and-retire-a-reachable-source), source `keycloak`, only after both consumers are retired; complete its ordered final capture and retirement, not an improvised whole-stack stop before capture                                | Full receipt → `evidence/keycloak-final-backup.json`, PVC record → `evidence/keycloak-source-pvc.json`                                                               |

Retain source controllers/CRs as each package specifies through acceptance. Keep the three source directories, protected inputs and schedule files independently available. Require no pending publication. Match B's retained provider/VM identity, power it off through Base's native provider interface and retain a credential-free observation of that exact server's `off` state in local evidence. B stays off through disposal, with restart automation disabled. An uncertain acknowledgement or unexpected return stops the path for inspection through the package's returning-source procedure. The three final points are not an atomic stack snapshot.

## Recover Keycloak to restricted acceptance

Continue Keycloak [RECOVERY step 3](https://github.com/bartlapp/bartl-keycloak/blob/main/RECOVERY.md#3-prepare-independent-target-access-storage-and-credentials) and [step 4](https://github.com/bartlapp/bartl-keycloak/blob/main/RECOVERY.md#4-route-dns-install-and-inspect-reconstruction), using the table's C target and independently retained source inputs. The expected point is exactly `evidence/keycloak-final-backup.json`. Execute step 4's native hosting.de DNS procedure with the verified source binding retained by the source README's **Prepare DNS**, the separate operator credential and C's selected ingress address. Return after its authoritative/public convergence checks and source-binding update; do not move Keycloak's record a second time through the consumer checkpoint below. Keep ingress disabled until its restricted acceptance route and Certificate are ready.

Execute [step 5](https://github.com/bartlapp/bartl-keycloak/blob/main/RECOVERY.md#5-accept-under-restricted-access) with the C-pod/C-public/administrator allowances above. Before admitting A, perform its independent ordinary and forged-forwarding-header denial tests below. Then add only A's verified `/32` through Keycloak's configuration interface without clearing maintenance or backup suspension, and require trusted discovery using the exact issuer from the retained declaration, not a realm inferred from the customer name.

Require exact-point reconstruction, current-generation Ready, independent claim UIDs/backing storage, retained realm/user/client identities, fresh native administration and the package's disposable-user create/read/delete plus subsequent capture/readback. Preserve target `recovered-backup-result.json` separately as `evidence/keycloak-recovered-backup.json`. **Stop before step 6, Open service.**

### Independent denial tests

From the workstation test terminal, use A only as an independent credential-free HTTPS denial probe. Stream the public trust bundle to each curl process without creating remote files:

```bash
set -euo pipefail
: "${ADMIN_IP:?Supply the verified administrator IPv4}"
for url in "$KC_ISSUER/account/" "https://$KC_HOST/admin/master/console/"; do
  test "$(ssh -F "$WORK_DIR/ssh.config" cluster-1-node1 \
    "curl --cacert /dev/stdin --silent --show-error -o /dev/null -w '%{http_code}' '$url'" < "$TEST_CA_BUNDLE")" = 403
  test "$(ssh -F "$WORK_DIR/ssh.config" cluster-1-node1 \
    "curl --cacert /dev/stdin --silent --show-error -o /dev/null -w '%{http_code}' -H 'X-Forwarded-For: $ADMIN_IP' '$url'" < "$TEST_CA_BUNDLE")" = 403
done
```

Require successful trusted account/administration access from the allowed workstation before testing denial from A. Run only after A reaches C at the provider boundary and is excluded at the application allowlist; TCP failure or a server error is not this denial oracle. Remain on the workstation before admitting A through Keycloak's package procedure. After explicit admission, repeat the HTTPS discovery read from A with streamed public trust and require successful access, then remove that temporary A allowance. C/public/pod and workstation access remain unchanged; A is not an OIDC consumer.

## Recover Paperless before Forgejo

In the retained Paperless source shell continue [Prepare the independent target](https://github.com/bartlapp/bartl-paperless/blob/main/README.md#prepare-the-independent-target) with the table's C choices, selected target artifact and native default. Supply original Paperless key/OIDC inputs and the independently retained repository credentials, not new keys. At DNS use [Move a consumer hostname](#move-a-consumer-hostname); finish the package's Certificate handoff and [Reconstruct, review and activate](https://github.com/bartlapp/bartl-paperless/blob/main/README.md#reconstruct-review-and-activate) through independent claims and current-generation Ready. Initially set its `REVIEW_CIDR` to the verified administrator `/32`; ordinary ingress remains disabled.

Require the exact final receipt's full `.status.backup.snapshotID`/repository identity, declared native version and independent claims. Before admitting A, run credential-free probes from the workstation through A, with public CA input streamed per request:

```bash
set -euo pipefail
: "${ADMIN_IP:?Supply the verified administrator IPv4}"
for header in ordinary forged; do
  if [ "$header" = forged ]; then
    code=$(ssh -F "$WORK_DIR/ssh.config" cluster-1-node1 \
      "curl --cacert /dev/stdin --silent --show-error -o /dev/null -w '%{http_code}' -H 'X-Forwarded-For: $ADMIN_IP' 'https://$PAPERLESS_HOST'" < "$TEST_CA_BUNDLE")
  else
    code=$(ssh -F "$WORK_DIR/ssh.config" cluster-1-node1 \
      "curl --cacert /dev/stdin --silent --show-error -o /dev/null -w '%{http_code}' 'https://$PAPERLESS_HOST'" < "$TEST_CA_BUNDLE")
  fi
  test "$code" = 403
done
```

Require successful trusted HTTPS from the allowed workstation as the positive control. After both denials pass, remain on the workstation. Add only A's verified `/32` to Paperless's package-described review Middleware source ranges and require successful trusted HTTPS from the same credential-free A probe, then remove the temporary A review allowance. Keep workstation review access and provider restrictions. Use the existing Paperless tokens, not regenerated ones. Run [retained-data checks](verification.md#paperless-retained-data-checks), fresh browser OIDC, identical user IDs/grants/search/original bytes, and the package's records review. This synthetic run assumes no unrecorded post-backup business/authority decisions; confirm that assumption rather than applying it to real records.

Run [Paperless new work](verification.md#paperless-new-work-after-recovery), then the package's subsequent capture. Copy full target `backup-result.json` to `evidence/paperless-recovered-backup.json` and complete [independent readback](#read-paperless-new-work-from-the-subsequent-backup). **Stop before ordinary activation**, with ingress disabled, review restricted and schedules suspended.

## Recover Forgejo while all applications remain restricted

In the Forgejo source shell continue [Prepare the replacement](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#prepare-the-replacement) with the table's C choices and previously resolved artifact. Keep original `SOURCE_DIR`, source hostname, schedule file and target acquisition variables. The owner prepares independent claims, retained identity/configuration/client-CA and repository Secrets; do not regenerate keys/bootstrap users or register another OIDC source. Use its normal ingress route: C's already restricted provider firewall supplies the acceptance boundary, including the **workstation-only Git SSH** route. VM administrator SSH/API access is independent and remains unchanged.

At the owner's target declaration checkpoint, before DNS, installation or endpoint acceptance, read the advertised target endpoints and compare them with the retained source declaration:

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

Require identical endpoints and keep the workstation's retained source declarations for the retained `known_hosts` check. At DNS use [Move a consumer hostname](#move-a-consumer-hostname) for each declared hostname. Complete the owner's certificate preparation, installation and [Reconstruct and accept](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#reconstruct-and-accept) sequence. Require the exact final `.status.backup.snapshot` from `evidence/forgejo-final-backup.json`, current-generation Ready, declared native version and independent PVCs. After installation, verify ServiceLB's actual SSH address, serving endpoints and workstation-only admission, then complete HTTPS/SSH acceptance with retained host identity. **Stop before Activate the replacement.**

Before useful-data checks, pause workstation writers and test the provider boundary. Verify both declared target hostnames resolve to C. Require TCP reachability from the workstation to Forgejo HTTP/HTTPS and the declared Git SSH port. Temporarily remove only the workstation/administrator source from those application-port rules, require connection timeouts at each same host/port pair, restore exactly its prior admission and require reachability again. Preserve independent VM administrator SSH/API access and needed A/C HTTP/HTTPS paths throughout; use the independent provider API for restoration. Do not remove administration rules, broaden SSH admission or mistake DNS, TLS, refusal or server errors for a firewall timeout. Retain native rule observations locally. Inspect current rules before resuming an interrupted transition; do not blindly replay a partially completed rule change.

Run [all recovered-data checks](verification.md#verify-the-same-data-after-recovery) with fresh working copies and browser state: HTTP/SSH read/write, LFS, issue/PR/attachment/package/release content, read-only collaboration, anonymous denial and fresh OIDC. Compare Keycloak IDs and permit real C server-side OIDC without broadening ordinary access. The synthetic recovered write must precede the acceptance backup. After those checks, resume workstation Forgejo fixture access for the distinct subsequent-point fixtures:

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

In the package terminal, complete Forgejo's owning acceptance capture and preserve full target `backup-result.json` as `evidence/forgejo-recovered-backup.json`. Retain the issue/package records, unique marker and expected bytes on the workstation; the archive readback below consumes them, including after retained reinstall.

## Reinstall Forgejo with retained state

In the Forgejo terminal resume its C target directory while ordinary access remains restricted and B remains off. After completed publication, save the current PVC inventory, then execute [Removal and retained-state reinstall](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#removal-and-retained-state-reinstall) in full:

```bash
kubectl --context "$KUBE_CONTEXT" -n "$NS" get pvc -o json > "$WORK_DIR/evidence/forgejo-before-reinstall-pvc.json"
```

Require no pending publication, confirmed current-generation stop/drain, CR deletion/finalization with controller alive, then Helm uninstall. Retain both claims, TLS, identity/configuration and repository Secrets. Follow the package's reinstall sequence, including creation of the new CR with explicit start intent, and install with the same recorded native version and inputs; do not recreate claims or credentials.

Require current-generation Ready, unchanged PVC UIDs, retained identity/content and fresh useful HTTP/SSH/OIDC access. Repeat the target declaration comparison above before testing, retaining the same workstation-only Git SSH restriction and ordinary `known_hosts` entry; do not accept a replacement key. Repeat the first HTTP clone/content/API block of [recovered-data checks](verification.md#verify-the-same-data-after-recovery) with `reinstalled-http` instead of `recovered-http`; that block has no server mutation. In a fresh browser verify OIDC and read-only collaboration again. In the workstation test terminal resume Forgejo fixture access for new SSH work:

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

Return to the package terminal and use [Capture and retry publication](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#capture-and-retry-publication) to publish another complete point. Then retain its receipt:

```bash
kubectl --context "$KUBE_CONTEXT" -n "$NS" get pvc -o json |
  jq -e --slurpfile before "$WORK_DIR/evidence/forgejo-before-reinstall-pvc.json" \
    '([.items[].metadata.uid]|sort) == ([$before[0].items[].metadata.uid]|sort)'
cp "$INSTALL_DIR/backup-result.json" "$WORK_DIR/evidence/forgejo-reinstalled-backup.json"
```

## Read new work from the subsequent backup

This acceptance reads the exact post-reinstall point on the workstation, not the live PVC or a client clone. Resume workstation fixture inputs and retrieve missing Restic working credentials through their retained bindings, as at [repository verification](verification.md#verify-a-repository). Keep A available as the backend. Use the prepared native Restic client and verified HTTPS endpoint. Check the selected Forgejo package's [capture layout](https://github.com/bartlapp/bartl-forgejo/blob/main/cmd/worker/files.go): format 1, `capture/manifest.json`, `members[].path`/`sha256`, and owned state at `capture/state/`.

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

Require every file checksum, native SQLite integrity check, unique post-recovery issue body, exact package blob bytes and Git readback to pass. Keep the native capture metadata, point identity and acceptance results. Remove the plaintext database export and restored tree under the lab's authorized data-disposition procedure.

Preserve selected point identities. Remove only disposable readback files when no longer needed; do not delete the package working inputs or encrypted custody entries. After the readback passes, continue with **Open the dependency before its consumer** below.

## Open the dependency before its consumer

Only after all restricted acceptance, retained reinstall and subsequent-backup readback checks pass:

1. In the Keycloak target shell execute [RECOVERY step 6, Open service](https://github.com/bartlapp/bartl-keycloak/blob/main/RECOVERY.md#6-open-service). Return with maintenance removed and its approved schedule restored; keep the provider restriction until successful.
2. At the native provider interface restore C's agreed ordinary HTTP/HTTPS admission, retaining **workstation-only Forgejo Git SSH** and unchanged independent VM administrator SSH/API access. These web ports are shared: this exposes Forgejo HTTP too, so both consumers' restricted acceptance/readback must already have passed; Paperless still has its restricted review route. Require ordinary Keycloak access.
3. In the Forgejo target shell execute [Activate the replacement](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#activate-the-replacement), with the original source directory from the table so the owner's saved schedule is restored. Retain this exercise's workstation-only Git SSH provider admission rather than interpreting removal of acceptance restrictions as authority to widen it.
4. In the Paperless target shell execute only the remaining final activation block of [Reconstruct, review and activate](https://github.com/bartlapp/bartl-paperless/blob/main/README.md#reconstruct-review-and-activate), with its original source directory: remove the review route, enable ordinary ingress and restore the retained schedule.

Require current-generation Ready, ordinary fresh native/OIDC login and retained data/permissions for all applications. Through their native package status commands, verify a genuinely new successful **scheduled** capture for all three, distinct from the manual acceptance receipts. A populated schedule field or old successful point is not this oracle. Keep B off and source intent stopped. Continue with [cleanup](README.md#cleanup).

## Move a consumer hostname

Use this composition checkpoint only at Paperless's and Forgejo's DNS boundaries after confirmed B retirement and C preparation. Keycloak uses its package-owned handoff to the same Base procedure; Restic stays on A. In the calling consumer's target shell, select its declared hostname (`DNS_HOST="$PAPERLESS_HOST"` or `DNS_HOST="$FORGEJO_HOST"`), then read B's independently retained source address and inspect C's actual ingress:

```bash
set -euo pipefail
SOURCE_VM=$(yq -er '.clusters.cluster-2.nodes | keys | .[0]' "$VALUES")
DNS_SOURCE_IPV4=$(SOURCE_VM="$SOURCE_VM" yq -er \
  '.vms[strenv(SOURCE_VM)].observed.primaryIPv4.address' "$VALUES")
DNS_IPV4=$(kubectl --context "$KUBE_CONTEXT" -n kube-system get service traefik \
  -o jsonpath='{.status.loadBalancer.ingress[0].ip}')
DNS_ZONE=acme.fke.systems
```

Complete Base's [Change a service address](https://github.com/bartlapp/base-k3s/blob/main/README.md#change-a-service-address), including native provider inspection, exact-record update and authoritative/public/client-route verification, using the separate operator grant. Preserve record ID and TTL; an already matching target makes no write. Extra A, AAAA/CNAME or ownership conflicts stop the move. For Forgejo's distinct declared SSH hostname, repeat with `DNS_HOST="$SSH_HOST"` and the verified source/target SSH addresses; this reference uses the same public node IPv4s.

Require the administrator and A's cached route to reach C before useful-service checks. Use verified HTTPS for acceptance; a port-80 destination check is only routing evidence. Return to the calling consumer procedure without repeating its DNS mutation. DNS-01 needs no public HTTP opening.

## Read Paperless new work from the subsequent backup

After Paperless's post-recovery capture and before ordinary activation, resume workstation fixture inputs and retrieve missing Restic working credentials through their retained bindings as at [repository verification](verification.md#verify-a-repository). Read the selected native point, not the live application volume:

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

Require manifest hashes, both original PDFs and the new document's title in the native database dump to pass, using Paperless's [native capture layout](https://github.com/bartlapp/bartl-paperless/blob/main/runtime/native.py). Remove the plaintext dump and restore tree under the run's data-disposition decision, then return to the Paperless checkpoint.
