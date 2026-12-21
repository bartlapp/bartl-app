# Reference qualification: setup, fixtures and service checks

For the [full composed qualification](README.md#selected-test-objectives), use the prepared operator workstation for native clients and comparisons. Ordinary runtime, HTTPS and repository round-trip acceptance remains with each package's matching release procedure. This chapter adds synthetic fixtures and recovery comparisons. Keep plaintext fixtures and comparison files protected on the workstation, outside application storage.

The local `evidence/` directory is temporary test workspace. Keep source observations, fixtures and comparison output until their dependent checks and authorized cleanup are complete. Before disposal, retain a compact secret-free result with versions, exercised cases, outcomes and untested limits at the existing [qualification record](README.md#qualification), following the [release/integration recording policy](../../docs/how-to-bartlize.md#qualify-the-delivered-path). An existing recorded test result with these details is sufficient; link it rather than creating a second report. Do not retain credentials, database restores or log dumps as that result.

Use each package's selected deployment terminal and matching release procedure at its checkpoints.

## Prepare test client trust

Use the [prepared workstation and test browser](../../docs/operator-workstation.md#staging-tls-test-clients). In the installation's test terminal, select the reusable bundle for curl and Git; its public roots also support provider APIs and artifact downloads:

```bash
set -euo pipefail
set +x
set +o history
umask 077
export TEST_CA_BUNDLE="$HOME/.local/share/bartl/test-trust/ca-bundle.pem"
test -s "$TEST_CA_BUNDLE" || exit 1
export CURL_CA_BUNDLE="$TEST_CA_BUNDLE" GIT_SSL_CAINFO="$TEST_CA_BUNDLE"
mkdir -p "$WORK_DIR/evidence"
```

Use this bundle as the custom client CA input to [Paperless](https://github.com/bartlapp/bartl-paperless/blob/main/README.md#custom-client-ca-trust), [Forgejo](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#custom-client-ca-trust) and [Restic](https://github.com/bartlapp/bartl-restic/blob/main/README.md#prepare-the-endpoint-certificate). Newly created applications need this trust provisioned; the workstation and browser do not need another download or import. Keep certificate and hostname verification enabled.

## Verify a repository

Use the [one-time native client preparation](../../docs/operator-workstation.md#verification-and-recovery-clients). In the selected Restic deployment terminal, retrieve missing repository working inputs through its [retained bindings](https://github.com/bartlapp/bartl-restic/blob/main/README.md#prepare-repository-inputs) and shared [protected-input retrieval](../../docs/installation-access.md#retrieve-protected-inputs). Existing encrypted entries remain authoritative; never regenerate keys or use a personal store. The package derives the nonsecret username from its declaration. Choose `REPOSITORY` once at the package's repository checkpoint:

```bash
export REPOSITORY="${REPOSITORY:-keycloak}"
REPOSITORY_URL=$(yq -er '.backup.providers[strenv(INSTANCE)].repositories[strenv(REPOSITORY)].repository' \
  "$INSTALL_DIR/restic-connections.yaml")
REPOSITORY_INPUTS="$INSTALL_DIR/protected/repositories/$REPOSITORY"
test -s "$REPOSITORY_INPUTS/password"
test -s "$REPOSITORY_INPUTS/restPassword"
test -s "$REPOSITORY_INPUTS/username"
test -s "$INSTALL_DIR/protected/ca.crt"
cp "$INSTALL_DIR/protected/ca.crt" "$REPOSITORY_INPUTS/ca.crt"
```

The copied `ca.crt` is public endpoint trust from the package's retained CA working input, not another credential authority. Run Restic's [Verify repository access from a client](https://github.com/bartlapp/bartl-restic/blob/main/README.md#verify-repository-access-from-a-client) on this workstation, retaining these supplied variables. Require authenticated backup, restore with the same append-only account and byte equality over HTTPS. Do not copy credentials to A, read its backend volume or grant the client endpoint administration authority. Repeat only when the package checkpoint calls for it.

## Prepare workstation fixture inputs

After all four source declarations exist, read their endpoints in a dedicated Bash test terminal. On resumption rerun this read-only block; do not maintain an exported endpoint file:

```bash
set -euo pipefail
set +x
set +o history
umask 077
export REFERENCE_DIR="$WORK_DIR/evidence/reference"
export RESTIC_DIR="$WORK_DIR/clusters/cluster-1/applications/restic"
export FJ_SOURCE_DIR="$WORK_DIR/clusters/cluster-2/applications/forgejo"
export PL_SOURCE_DIR="$WORK_DIR/clusters/cluster-2/applications/paperless"
RESTIC_CONNECTIONS="$RESTIC_DIR/restic-connections.yaml"
KC_CONNECTIONS="$WORK_DIR/clusters/cluster-2/applications/keycloak/connections.yaml"
FORGEJO_CONNECTIONS="$FJ_SOURCE_DIR/forgejo-connections.yaml"
PAPERLESS_CONNECTIONS="$PL_SOURCE_DIR/paperless-connections.yaml"
BACKUP_HOST=$(yq -er '.services.restic.endpoints.https.hostname' "$RESTIC_CONNECTIONS")
KC_HOST=$(yq -er '.services.keycloak.endpoints.https.hostname' "$KC_CONNECTIONS")
KC_ISSUER=$(yq -er '.services.keycloak.oidc.issuer' "$KC_CONNECTIONS")
FORGEJO_HOST=$(yq -er '.services.forgejo.endpoints.https.hostname' "$FORGEJO_CONNECTIONS")
FORGEJO_SSH_HOST=$(yq -er '.services.forgejo.endpoints.ssh.hostname' "$FORGEJO_CONNECTIONS")
FORGEJO_SSH_PORT=$(yq -er '.services.forgejo.endpoints.ssh.port' "$FORGEJO_CONNECTIONS")
PAPERLESS_HOST=$(yq -er '.services.paperless.endpoints.https.hostname' "$PAPERLESS_CONNECTIONS")
INSTALLATION_ID=$(yq -er '.installation' "$VALUES")
export TEST_CA_BUNDLE="$HOME/.local/share/bartl/test-trust/ca-bundle.pem"
test -s "$TEST_CA_BUNDLE"
export CURL_CA_BUNDLE="$TEST_CA_BUNDLE" GIT_SSL_CAINFO="$TEST_CA_BUNDLE" RESTIC_CACERT="$TEST_CA_BUNDLE"
export PAPERLESS_READER=reference-user PAPERLESS_DENIED=reference-denied
mkdir -p "$REFERENCE_DIR/forgejo" "$REFERENCE_DIR/paperless/tokens"
```

Keep the source declarations unchanged through recovery. They retain the advertised identity against which target endpoints and SSH trust are compared. Configuration, placement, protected-input references and teardown still come from `VALUES`.

## Verify browser access

First [pause source captures for acceptance](#pause-source-captures-for-acceptance). Keep those schedules paused through browser and service-data checks; restore them at the coordinator's source schedule checkpoint. Scheduled capture interruption is not a reason to replay an uncertain mutation.

In the provider realm selected by Keycloak's declaration, create a synthetic enabled user `reference-user` with verified email `reference-user@example.invalid`, a retained password and no pending required action. Use native Keycloak administration, not consumer-side email linking. Retain the realm/user/client IDs as temporary comparison inputs; they must survive recovery.

Open `https://$FORGEJO_HOST`, choose “Sign in with keycloak”, authenticate as that user and verify a distinct Forgejo `reference-user` account. Check logout and new login through the real HTTPS endpoint. Do not grant this user administration. Verify local administrator login separately using the retained `protected/bootstrap/username` and password. Keep comparison IDs under the exercise's ignored `evidence/` directory, without passwords or tokens.

## Pause source captures for acceptance

Forgejo and Paperless captures interrupt intake. Their five-minute test schedules must not race browser administration, Git pushes or API mutations. In each package's own direnv-hooked terminal, load its retained deployment context and inspect status through the selected package's procedure. Complete any admitted capture/publication before continuing; do not cancel active work or retry an uncertain write. Retain that deployment's actual schedule and pause new scheduled admission:

```bash
set -euo pipefail
umask 077
if [ ! -e "$INSTALL_DIR/backup-schedule-before-acceptance" ]; then
  (set -o noclobber; yq -r '.services[strenv(INSTANCE)].backup.schedule // ""' "$VALUES" \
    > "$INSTALL_DIR/backup-schedule-before-acceptance")
fi
yq -i '.services[strenv(INSTANCE)].backup.schedule = ""' "$VALUES"
```

Apply the change through [Forgejo's Apply static configuration](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#apply-static-configuration) or [Paperless's Apply changes to a running deployment](https://github.com/bartlapp/bartl-paperless/blob/main/README.md#apply-changes-to-a-running-deployment), using the procedures matching the recorded releases, including chart-backed preparation and current-generation status/drain checks. Then check this test's effective schedule:

```bash
test -z "$(kubectl --context "$KUBE_CONTEXT" -n "$NS" get "${INSTANCE}application/$INSTANCE" -o jsonpath='{.spec.backup.schedule}')"
```

Require no executing capture/publication work, and complete this pause for both consumers before acceptance. If a precondition fails, finish the admitted operation through its package procedure before returning here. If a prior write failed, inspect its native result before deciding whether any write remains necessary. Keep these temporary schedule inputs until source acceptance is complete; restore them at [the source schedule checkpoint](#restore-source-schedules-after-acceptance).

## Prepare Forgejo fixture access

Use the workstation's dedicated test terminal after ordinary package acceptance. Retrieve the retained current administrator password through its existing `protectedInputs` binding and the selected sibling store using [protected-input retrieval](../../docs/installation-access.md#retrieve-protected-inputs), to the binding's recorded destination. For this unchanged synthetic administrator that is the original bootstrap password. Keep the package-created username/email; changing bootstrap files does not reset a restored administrator. Missing or rotated credentials must be resolved through their current retained binding before continuing.

Run this block whenever resuming Forgejo fixture checks, after [reading workstation fixture inputs](#prepare-workstation-fixture-inputs):

```bash
set -euo pipefail
set +x
export CLIENT="$REFERENCE_DIR/forgejo"
export FORGEJO_URL="https://$FORGEJO_HOST"
FORGEJO_ADMIN=$(cat "$FJ_SOURCE_DIR/protected/bootstrap/username")
FORGEJO_EMAIL=$(cat "$FJ_SOURCE_DIR/protected/bootstrap/email")
FORGEJO_PASSWORD_FILE="$FJ_SOURCE_DIR/protected/bootstrap/password"
test -n "$FORGEJO_ADMIN"
test -n "$FORGEJO_EMAIL"
test -s "$FORGEJO_PASSWORD_FILE"
forgejo_api() {
  printf 'user = "%s:%s"\n' "$FORGEJO_ADMIN" "$(cat "$FORGEJO_PASSWORD_FILE")" |
    curl --config - --fail-with-body --silent --show-error "$@"
}
unset FORGEJO_OWNER
if [ -e "$CLIENT/repository.json" ]; then
  FORGEJO_OWNER=$(jq -er '.owner.login | select(type == "string" and length > 0)' "$CLIENT/repository.json")
  test "$(printf '%s' "$FORGEJO_OWNER" | tr '[:upper:]' '[:lower:]')" = \
    "$(printf '%s' "$FORGEJO_ADMIN" | tr '[:upper:]' '[:lower:]')"
  test "$(printf '%s' "$FORGEJO_OWNER" | tr '[:upper:]' '[:lower:]')" != reference-user
  export FORGEJO_OWNER
fi
export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=http.extraHeader
export GIT_CONFIG_VALUE_0="Authorization: Basic $(printf '%s:%s' "$FORGEJO_ADMIN" "$(cat "$FORGEJO_PASSWORD_FILE")" | base64 | tr -d '\n')"
export GIT_AUTHOR_NAME='Reference operator' GIT_AUTHOR_EMAIL="$FORGEJO_EMAIL"
export GIT_COMMITTER_NAME="$GIT_AUTHOR_NAME" GIT_COMMITTER_EMAIL="$GIT_AUTHOR_EMAIL"
export GIT_TERMINAL_PROMPT=0
export GIT_SSH_COMMAND="ssh -i \"$CLIENT/client-key\" -o IdentitiesOnly=yes -o BatchMode=yes -o StrictHostKeyChecking=yes"
cd "$CLIENT"
```

The creation response below supplies canonical `owner.login`. After creation read it from `repository.json`; later sessions use this same receipt, not a second configured owner.

## Create data before recovery

Use K3s ServiceLB for the package's default SSH Service through Forgejo's [DNS, TLS and SSH exposure](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#dns-tls-and-ssh-exposure). Its host port must be free. After installation, verify serving endpoints and resolution of the declared SSH hostname to B's public node address from the workstation. Admit **only the verified workstation/administrator public IPv4 `/32`** to the declared Git SSH port through the provider firewall; preserve the existing HTTP/HTTPS and VM administration rules.

The first SSH check below deliberately runs interactively. Match `$FORGEJO_SSH_HOST:$FORGEJO_SSH_PORT` with the retained source declaration, then accept the first presented host key using the [Operator manual's prepared SSH policy](../../docs/operator-workstation.md#native-installation-ssh). The dedicated test terminal remains in the installation's direnv scope, so the selected installation-root SSH configuration stores trust in `$WORK_DIR/known_hosts`, including for these Git destinations. Subsequent Git checks use batch mode and refuse unknown or changed keys. Do not export or copy host keys or known_hosts trust into the fixture directory.

```bash
test ! -e repository.json
forgejo_api --json '{"name":"reference","private":true,"auto_init":false,"default_branch":"main"}' \
  "$FORGEJO_URL/api/v1/user/repos" > repository.json
FORGEJO_OWNER=$(jq -er '.owner.login | select(type == "string" and length > 0)' repository.json)
ssh-keygen -q -t ed25519 -N '' -C reference-client -f client-key
jq -n --rawfile key client-key.pub '{title:"Reference client",key:$key}' > client-key.json
forgejo_api --data-binary @client-key.json -H 'Content-Type: application/json' \
  "$FORGEJO_URL/api/v1/user/keys" > key-result.json
env -u GIT_SSH_COMMAND git -c core.sshCommand="ssh -i \"$CLIENT/client-key\" -o IdentitiesOnly=yes -o BatchMode=no -o StrictHostKeyChecking=ask" \
  ls-remote "ssh://git@$FORGEJO_SSH_HOST:$FORGEJO_SSH_PORT/$FORGEJO_OWNER/reference.git"
forgejo_api --request PUT --json '{"permission":"read"}' \
  "$FORGEJO_URL/api/v1/repos/$FORGEJO_OWNER/reference/collaborators/reference-user"
git clone "$FORGEJO_URL/$FORGEJO_OWNER/reference.git" http-client
cd http-client
git checkout -b prepare-reference
git lfs install --local
git lfs track '*.bin'
printf 'Reference content before recovery\n' > README.md
openssl rand 65536 > payload.bin
shasum -a 256 payload.bin > ../payload.sha256
git add .gitattributes README.md payload.bin
git commit -m 'Create reference data'
git push -u origin HEAD:main
git checkout -b review
printf 'Reviewable change before recovery\n' > review.txt
git add review.txt
git commit -m 'Propose reference change'
git push origin review
cd ..
```

The checks below must confirm a nonempty, non-mirror repository with admin access, pull requests enabled and both branches present. Stop on failure; do not mask a rejected request with delays or automatic write retries.

```bash
forgejo_api "$FORGEJO_URL/api/v1/repos/$FORGEJO_OWNER/reference" |
  jq -e '.empty==false and .mirror==false and .has_pull_requests==true and .permissions.admin==true'
forgejo_api "$FORGEJO_URL/api/v1/repos/$FORGEJO_OWNER/reference/branches" |
  jq -e 'map(.name) | index("main")!=null and index("review")!=null'
forgejo_api --json '{"base":"main","head":"review","title":"Reference review","body":"Must survive recovery"}' \
  "$FORGEJO_URL/api/v1/repos/$FORGEJO_OWNER/reference/pulls" > pull.json
forgejo_api --json '{"title":"Reference issue","body":"Must survive recovery"}' \
  "$FORGEJO_URL/api/v1/repos/$FORGEJO_OWNER/reference/issues" > issue.json
ISSUE=$(jq -er .number issue.json)
printf 'Reference attachment\n' > attachment.txt
forgejo_api -F attachment=@attachment.txt \
  "$FORGEJO_URL/api/v1/repos/$FORGEJO_OWNER/reference/issues/$ISSUE/assets" > attachment.json
printf 'Reference package\n' > package.txt
forgejo_api --upload-file package.txt \
  "$FORGEJO_URL/api/packages/$FORGEJO_OWNER/generic/reference/1.0.0/package.txt"
forgejo_api --json '{"tag_name":"v1.0.0","target_commitish":"main","name":"Reference release"}' \
  "$FORGEJO_URL/api/v1/repos/$FORGEJO_OWNER/reference/releases" > release.json
GIT_LFS_SKIP_SMUDGE=1 git clone \
  "ssh://git@$FORGEJO_SSH_HOST:$FORGEJO_SSH_PORT/$FORGEJO_OWNER/reference.git" ssh-client
cd ssh-client
git checkout -b verify-ssh
printf 'SSH write before recovery\n' > ssh.txt
git add ssh.txt
git commit -m 'Exercise SSH write'
git push origin HEAD:main
git rev-parse HEAD > ../initial-head
cd ..
code=$(curl --silent --show-error -o /dev/null -w '%{http_code}' \
  "$FORGEJO_URL/api/v1/repos/$FORGEJO_OWNER/reference")
case "$code" in
  401|403|404) ;;
  *) printf 'Expected anonymous access denial, got HTTP %s\n' "$code" >&2; exit 1 ;;
esac
```

The authenticated checks above establish that this private route exists and works. Anonymous access must be denied; Forgejo may conceal the repository with 404 rather than return 403. A server failure is not denial evidence.

If any write fails, inspect its HTTP status and actual state, then resolve the cause with the responsible operator before proceeding.

Complete [Paperless source acceptance](#paperless-source-acceptance) below before continuing with [Lifecycle and recovery](recovery.md). Return to the relevant recovered-data checkpoints when directed there.

## Verify the same data after recovery

At the recovery chapter's restricted-acceptance checkpoint, after controlled hostname takeover and target endpoint comparison but before activation, resume workstation fixture inputs and Forgejo fixture access. Admit the workstation/administrator through HTTPS and Git SSH restrictions; preserve independent VM administration. Fresh working copies, not old client data, prove recovery.

```bash
set -euo pipefail
set +x
cd "$REFERENCE_DIR/forgejo"
GIT_LFS_SKIP_SMUDGE=1 git clone "$FORGEJO_URL/$FORGEJO_OWNER/reference.git" recovered-http
cd recovered-http
git lfs install --local
git lfs pull
shasum -a 256 --check ../payload.sha256
git merge-base --is-ancestor "$(cat ../initial-head)" HEAD
cat README.md ssh.txt
cd ..
ISSUE=$(jq -er .number issue.json)
PULL=$(jq -er .number pull.json)
forgejo_api "$FORGEJO_URL/api/v1/repos/$FORGEJO_OWNER/reference/issues/$ISSUE" |
  jq -e '.title=="Reference issue" and .body=="Must survive recovery"'
forgejo_api "$FORGEJO_URL/api/v1/repos/$FORGEJO_OWNER/reference/pulls/$PULL" |
  jq -e '.title=="Reference review" and .head.ref=="review" and .base.ref=="main"'
forgejo_api "$FORGEJO_URL/api/v1/repos/$FORGEJO_OWNER/reference/issues/$ISSUE/assets" |
  jq -e --slurpfile expected attachment.json 'any(.[]; .uuid==$expected[0].uuid)'
forgejo_api "$(jq -er .browser_download_url attachment.json)" > recovered-attachment.txt
cmp attachment.txt recovered-attachment.txt
forgejo_api "$FORGEJO_URL/api/packages/$FORGEJO_OWNER/generic/reference/1.0.0/package.txt" > recovered-package.txt
cmp package.txt recovered-package.txt
forgejo_api "$FORGEJO_URL/api/v1/repos/$FORGEJO_OWNER/reference/releases/tags/v1.0.0" |
  jq -e '.name=="Reference release"'
```

Use the previously accepted entry in the selected installation's `$WORK_DIR/known_hosts`; do not accept a new key after recovery. The SSH clone below must authenticate the preserved Forgejo server identity without a prompt or any exported host-key comparison file.

```bash
GIT_LFS_SKIP_SMUDGE=1 git clone \
  "ssh://git@$FORGEJO_SSH_HOST:$FORGEJO_SSH_PORT/$FORGEJO_OWNER/reference.git" recovered-ssh
cd recovered-ssh
git checkout -b verify-recovered-write
printf 'New write on recovered C\n' > recovered.txt
git add recovered.txt
git commit -m 'Verify recovered write authority'
git push origin HEAD:main
git rev-parse HEAD > ../recovered-head
cd ..
cd recovered-http
git fetch origin main
git merge-base --is-ancestor "$(cat ../recovered-head)" origin/main
git show origin/main:recovered.txt
cd ..
code=$(curl --silent --show-error -o /dev/null -w '%{http_code}' \
  "$FORGEJO_URL/api/v1/repos/$FORGEJO_OWNER/reference")
case "$code" in
  401|403|404) ;;
  *) printf 'Expected anonymous access denial, got HTTP %s\n' "$code" >&2; exit 1 ;;
esac
```

Clear old Forgejo and Keycloak browser cookies and sign in through “Sign in with keycloak”. Confirm that `reference-user` still reads the private repository without administration rights. Compare the realm/user/client IDs with the retained source record through native Keycloak administration. Keep ordinary access restricted until these checks and each package's new-work/subsequent-backup acceptance pass. Only then may the recovery coordinator execute the package activation steps. After the new write on C, switching back to B is no longer a lossless rollback.

Resume [Lifecycle and recovery](recovery.md) on the workstation.

## Paperless source acceptance

In the administrator's browser, log in to `https://$PAPERLESS_HOST` through Keycloak as the synthetic `reference-user`. In native Paperless administration select the resulting account; do not link accounts merely by matching email. Grant the [package's native reader permissions](https://github.com/bartlapp/bartl-paperless/blob/main/README.md#oidc-mfa-and-token-recovery), without staff/superuser status or document-change permission. Create a second synthetic active account `reference-denied` with the same model-level reader permissions but no document grants. The document grant below distinguishes the two.

Use a clean browser profile when changing test roles, or close prior pages and clear all origin storage before the next login. Clearing cookies alone can leave the previous reader's open-document titles in client state; that is not evidence from a fresh denied-user session.

In the resumed source Paperless deployment terminal on the workstation, select their actual native usernames. Its loader supplies `KUBE_CONTEXT` and `NS`; do not borrow another package's context. The administrator name comes from the retained bootstrap input:

```bash
set -euo pipefail
set +x
umask 077
export REFERENCE_DIR="$WORK_DIR/evidence/reference"
export PL_SOURCE_DIR="$WORK_DIR/clusters/cluster-2/applications/paperless"
PAPERLESS_ADMIN=$(cat "$PL_SOURCE_DIR/protected/bootstrap-user")
export PAPERLESS_READER=reference-user
export PAPERLESS_DENIED=reference-denied
mkdir -p "$REFERENCE_DIR/paperless/tokens"
for actor in admin reader denied; do
  case "$actor" in
    admin) username=$PAPERLESS_ADMIN ;;
    reader) username=$PAPERLESS_READER ;;
    denied) username=$PAPERLESS_DENIED ;;
  esac
  kubectl --context "$KUBE_CONTEXT" -n "$NS" exec deployment/paperless -c paperless -- \
    uv run --no-project python manage.py drf_create_token "$username" |
    jq -Rer 'select(startswith("Generated token ")) |
      capture("^Generated token (?<token>[0-9a-f]+) for user ").token' |
    cat > "$REFERENCE_DIR/paperless/tokens/$actor"
done
```

### Resume Paperless fixture access

In the workstation test terminal, rerun [workstation fixture inputs](#prepare-workstation-fixture-inputs), then prepare the [native API client](https://github.com/paperless-ngx/paperless-ngx/blob/c4d1b0c7325ea8782d87c64b6738ac39d313df2e/docs/api.md). This block is read-only and can be repeated after recovery; do not rerun token generation or source uploads:

```bash
set -euo pipefail
set +x
cd "$REFERENCE_DIR/paperless"
umask 077
export PAPERLESS_URL="https://$PAPERLESS_HOST"
export PAPERLESS_CLIENT="$REFERENCE_DIR/paperless"
paperless_api() {
  local actor=$1
  shift
  printf 'header = "Authorization: Token %s"\n' "$(cat "$PAPERLESS_CLIENT/tokens/$actor")" |
    curl --config - --header 'Accept: application/json; version=10' \
      --fail-with-body --silent --show-error "$@"
}
paperless_prove_consumed() {
  local phase=$1 title=$2 query=$3 task id owner observation deadline remaining attempt=0 rc
  task=$(jq -er 'select(type=="string" and length>0)' "$phase-task.json")
  paperless_api admin --get --data-urlencode "task_id=$task" \
    "$PAPERLESS_URL/api/tasks/" > "$phase-task-settled.json"
  id=$(jq -er --arg task "$task" '
    select(.count==1 and .next==null and (.results|type)=="array" and (.results|length)==1) |
    .results[0] | select(.task_id==$task and .status=="success") |
    .result_data.document_id | select(type=="number" and .>0 and floor==.)' "$phase-task-settled.json")
  owner=$(jq -er '.results[0].owner | select(type=="number" and .>0 and floor==.)' "$phase-task-settled.json")
  paperless_api admin "$PAPERLESS_URL/api/documents/$id/?full_perms=true" > "$phase-direct.json"
  jq -e --argjson id "$id" --argjson owner "$owner" --arg title "$title" --arg query "$query" '
    .id==$id and .owner==$owner and .title==$title and
    (.content|type)=="string" and (.content|contains($query))' "$phase-direct.json"
  paperless_api admin "$PAPERLESS_URL/api/documents/$id/download/?original=true" > "$phase-readback.pdf"
  cmp "$phase.pdf" "$phase-readback.pdf"
  printf '%s\n' "$id" > "$phase-id"
  cp "$phase-direct.json" "$phase-document.json"
  shasum -a 256 "$phase.pdf" > "$phase.sha256"
  observation=$(mktemp -d "$PAPERLESS_CLIENT/$phase-search-observation.XXXXXX")
  deadline=$((SECONDS + 600))
  while :; do
    remaining=$((deadline - SECONDS))
    if (( remaining <= 0 )); then
      printf 'Search qualification deadline exceeded; evidence: %s\n' "$observation" >&2
      return 1
    fi
    attempt=$((attempt + 1))
    date -u '+%Y-%m-%dT%H:%M:%SZ' > "$observation/$attempt.timestamp"
    : > "$observation/$attempt.body"
    rc=0
    paperless_api admin --max-time "$remaining" --get --data-urlencode "query=$query" \
      -o "$observation/$attempt.body" -w '%{http_code}' \
      "$PAPERLESS_URL/api/documents/" > "$observation/$attempt.http" \
      2> "$observation/$attempt.stderr" || rc=$?
    printf '%s\n' "$rc" > "$observation/$attempt.exit"
    test "$rc" = 0
    test "$(cat "$observation/$attempt.http")" = 200
    jq -e --slurpfile expected "$phase-direct.json" '
      type=="object" and (.count|type)=="number" and .next==null and
      (.results|type)=="array" and .count==(.results|length) and
      all(.results[]; {id,title,content,owner} ==
        ($expected[0]|{id,title,content,owner})) and .count<=1' "$observation/$attempt.body"
    if jq -e '.count==1' "$observation/$attempt.body" > /dev/null; then
      test "$SECONDS" -le "$deadline"
      cp "$observation/$attempt.body" "$phase-search.json"
      return 0
    fi
    remaining=$((deadline - SECONDS))
    (( remaining > 0 )) || continue
    if (( remaining > 5 )); then sleep 5; else sleep "$remaining"; fi
  done
}
```

Search observation has a finite **600-second qualification budget**, starting after direct document/byte verification; this is not a runtime SLA or a service configuration. Each attempt retains its UTC timestamp, HTTP code, raw body, curl exit code and stderr in a new protected `*-search-observation.*` directory. Only a valid HTTP 200 response missing the expected document permits another read, with each request bounded by the remaining budget. Invalid JSON/schema, HTTP/transport failure, an unexpected identity, title, content or owner, and deadline exhaustion stop the proof with evidence retained. Do not re-upload, reindex, restart or regenerate tokens to make it pass. Keep the existing input files and all receipts until the dependent readback and authorized cleanup are complete.

### Create Paperless documents

Run once from the workstation against B, with source captures paused, to prepare two small PDFs and upload the baseline:

```bash
for phase in baseline recovered; do
  body="BT /F1 18 Tf 50 750 Td (BARTL${phase^^} synthetic document) Tj ET"
  length=$(printf '%s' "$body" | wc -c)
  objects=(
    '<< /Type /Catalog /Pages 2 0 R >>'
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>'
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>'
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
    "$(printf '<< /Length %s >>\nstream\n%s\nendstream' "$length" "$body")"
  )
  printf '%%PDF-1.4\n' > "$phase.pdf"
  offsets=()
  for index in "${!objects[@]}"; do
    offsets+=("$(wc -c < "$phase.pdf")")
    printf '%s 0 obj\n%s\nendobj\n' "$((index+1))" "${objects[$index]}" >> "$phase.pdf"
  done
  xref=$(wc -c < "$phase.pdf")
  {
    printf 'xref\n0 6\n0000000000 65535 f \n'
    printf '%010d 00000 n \n' "${offsets[@]}"
    printf 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n%s\n%%%%EOF\n' "$xref"
  } >> "$phase.pdf"
done
paperless_api admin -F document=@baseline.pdf -F 'title=Synthetic Baseline' \
  "$PAPERLESS_URL/api/documents/post_document/" > baseline-task.json
TASK_ID=$(jq -er 'select(type=="string")' baseline-task.json)
paperless_api admin --get --data-urlencode "task_id=$TASK_ID" "$PAPERLESS_URL/api/tasks/"
```

Wait for successful consumption in the native task result/browser before continuing; an accepted upload is not a processed document. Diagnose a failed task rather than re-uploading it. The read-only helper retains the settled native receipt and derives the document ID only from its matching successful task, then verifies direct metadata, content, owner and original bytes before observing independent search visibility. It uses the [v3.3.1 task serializer](https://github.com/paperless-ngx/paperless-ngx/blob/c4d1b0c7325ea8782d87c64b6738ac39d313df2e/src/documents/serialisers.py) and [paginated v10 task endpoint](https://github.com/paperless-ngx/paperless-ngx/blob/c4d1b0c7325ea8782d87c64b6738ac39d313df2e/src/documents/views.py), with lowercase `success` and `result_data.document_id`.

```bash
set -euo pipefail
set +x
paperless_prove_consumed baseline 'Synthetic Baseline' BARTLBASELINE
DOC_ID=$(cat baseline-id)
paperless_api admin "$PAPERLESS_URL/api/users/?page_size=1000" > users.json
READER_ID=$(jq -er --arg name "$PAPERLESS_READER" '.results |
  map(select(.username==$name)) |
  if length==1 then .[0].id else error("Expected the selected reader") end' users.json)
paperless_api admin --request PATCH --json "$(jq -nc --argjson reader "$READER_ID" \
  '{set_permissions:{view:{users:[$reader],groups:[]},change:{users:[],groups:[]}}}')" \
  "$PAPERLESS_URL/api/documents/$DOC_ID/" > baseline-grant.json
printf '%s\n' "$DOC_ID" > baseline-id
paperless_api admin "$PAPERLESS_URL/api/documents/$DOC_ID/?full_perms=true" |
  jq '{id,title,content,owner,permissions,tags}' > baseline-document.json
jq --arg reader "$PAPERLESS_READER" --arg denied "$PAPERLESS_DENIED" '.results |
  map(select(.username==$reader or .username==$denied) |
    {id,username,is_active,is_staff,is_superuser,groups,user_permissions}) | sort_by(.id)' \
  users.json > baseline-users.json
jq -e 'length==2 and all(.[]; .is_active and (.is_staff|not) and (.is_superuser|not))' baseline-users.json
```

Run the next read/permission checks now and again after reconstruction with the retained tokens. They compare the restored service, not cached client files.

### Paperless retained-data checks

In the workstation test terminal, resume workstation fixture inputs and [Paperless fixture access](#resume-paperless-fixture-access) before running the comparisons.

```bash
set -euo pipefail
set +x
cd "$REFERENCE_DIR/paperless"
DOC_ID=$(cat baseline-id)
paperless_api admin "$PAPERLESS_URL/api/documents/$DOC_ID/?full_perms=true" |
  jq -S '{id,title,content,owner,permissions,tags}' > current-document.json
jq -S . baseline-document.json > expected-document.json
cmp expected-document.json current-document.json
paperless_api admin "$PAPERLESS_URL/api/users/?page_size=1000" |
  jq -S --arg reader "$PAPERLESS_READER" --arg denied "$PAPERLESS_DENIED" '.results |
    map(select(.username==$reader or .username==$denied) |
      {id,username,is_active,is_staff,is_superuser,groups,user_permissions}) | sort_by(.id)' \
  > current-users.json
jq -S . baseline-users.json > expected-users.json
cmp expected-users.json current-users.json
paperless_api reader "$PAPERLESS_URL/api/documents/$DOC_ID/download/?original=true" > original-readback.pdf
cmp baseline.pdf original-readback.pdf
paperless_api reader --get --data-urlencode 'query=BARTLBASELINE' "$PAPERLESS_URL/api/documents/" |
  jq -e --argjson id "$DOC_ID" '.results | map(.id) == [$id]'
paperless_api denied "$PAPERLESS_URL/api/documents/" | jq -e '.count == 0'
status=$(paperless_api denied -o /dev/null -w '%{http_code}' \
  "$PAPERLESS_URL/api/documents/$DOC_ID/download/?original=true" || test "$?" = 22)
test "$status" = 403
status=$(paperless_api reader --request PATCH --json '{"title":"Synthetic Unauthorized"}' \
  -o /dev/null -w '%{http_code}' "$PAPERLESS_URL/api/documents/$DOC_ID/" || test "$?" = 22)
test "$status" = 403
paperless_api admin "$PAPERLESS_URL/api/documents/$DOC_ID/" |
  jq -e '.title=="Synthetic Baseline"'
```

In a fresh browser session verify reader OIDC login, visible baseline content, search and original download without document modification or administrator access. Confirm the denied account cannot see the document. Before source retirement, restore source schedules below and continue with [Lifecycle and recovery](recovery.md). After reconstruction, return directly to its Paperless checkpoint; do not restore source schedules on behalf of a restricted replacement.

### Restore source schedules after acceptance

Only after all source browser, data and permission checks pass, return to each source's retained deployment in its own package terminal and restore that deployment's saved schedule:

```bash
set -euo pipefail
export BACKUP_SCHEDULE
BACKUP_SCHEDULE=$(cat "$INSTALL_DIR/backup-schedule-before-acceptance")
yq -i '.services[strenv(INSTANCE)].backup.schedule = strenv(BACKUP_SCHEDULE)' "$VALUES"
```

Apply the change and current-generation readiness checks through the same package-owned configuration procedure used to pause it. Compare the effective schedule and save the pre-observation backup status for this test:

```bash
test "$(kubectl --context "$KUBE_CONTEXT" -n "$NS" get "${INSTANCE}application/$INSTANCE" -o jsonpath='{.spec.backup.schedule}')" = "$BACKUP_SCHEDULE"
kubectl --context "$KUBE_CONTEXT" -n "$NS" get "${INSTANCE}application/$INSTANCE" -o json |
  jq '.status.backup' > "$INSTALL_DIR/backup-before-schedule-resume.json"
```

Observe a subsequent successful scheduled capture for each source through its package status commands, with a new request and full snapshot identity compared with `backup-before-schedule-resume.json`. Then remove those two temporary inputs from each source directory. Do not treat the restored schedule field or an earlier completed capture as proof that scheduling resumed.

### Paperless new work after recovery

Only on accepted C under restricted access, resume workstation fixture inputs and [Paperless fixture access](#resume-paperless-fixture-access) in the test terminal:

```bash
set -euo pipefail
set +x
cd "$REFERENCE_DIR/paperless"
paperless_api admin -F document=@recovered.pdf -F 'title=Synthetic Recovered' \
  "$PAPERLESS_URL/api/documents/post_document/" > recovered-task.json
TASK_ID=$(jq -er 'select(type=="string")' recovered-task.json)
paperless_api admin --get --data-urlencode "task_id=$TASK_ID" "$PAPERLESS_URL/api/tasks/"
```

Wait for native consumption to complete, then verify new content and bytes with the same read-only proof:

```bash
set -euo pipefail
set +x
paperless_prove_consumed recovered 'Synthetic Recovered' BARTLRECOVERED
NEW_ID=$(cat recovered-id)
```

Return to the package terminal and let the recovery coordinator request the subsequent capture. Keep ordinary access closed until its independent backup-readback check passes.

## Dispose of qualification clients and fixtures

After the final readback and scheduled-capture checks, retain only the compact result described above. If teardown is authorized before full qualification, record the missing cases rather than marking them passed or retaining the test workspace indefinitely. Then dispose of the run's test material within the authorized cleanup scope:

1. Close run-owned browser sessions, SSH sessions, dedicated test shells and port forwards. Dispose of temporary browser data through the browser's procedure; preserve reusable browser trust and workstation preparation.
2. Remove run-owned fixture keys, synthetic API tokens, comparison files and plaintext restore trees under `evidence/reference/` on the workstation. Revoke test tokens through native administration if retaining the applications. No client credentials or fixture directory are installed on A.
3. Remove temporary comparison/receipt files under `evidence/`, plus the package-local test schedule and status files named in these checks. Preserve the reusable CA bundle outside the installation. Keep configuration and protected inputs until resource removal is verified; the final [installation cleanup](README.md#cleanup) then deletes both sibling repositories.

Return to [installation cleanup](README.md#cleanup).
