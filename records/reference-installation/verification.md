# Reference qualification: setup, fixtures and service checks

Use the [reference plan](README.md#selected-test-objectives) for the order of work. The matching package releases own ordinary runtime, HTTPS, repository and Git acceptance. Run the extra fixtures and comparisons below on the prepared workstation. Use the named deployment terminal for package commands and the dedicated Bash test terminal for fixtures.

Keep receipts, plaintext fixture inputs and comparisons in the protected, temporary `evidence/` workspace until the checks and authorized cleanup are complete.

## Prepare the qualification workstation

Start with the [operator workstation](../../docs/operator-manual.md#one-time-workstation-preparation). The full fixture and comparison procedures need the following additional clients. On backup host A, the negative probes need only existing SSH and curl, not Restic, Git fixtures or staged credentials.

Use Bash 5 or later for arrays and uppercase expansion (not macOS system Bash 3.2), Restic, Git with Git LFS 3.x, SQLite 3 with read-only CLI support, and PostgreSQL 17 client tools. `pg_restore` must read the selected Paperless dump. On Apple Silicon select macOS arm64 binaries, not Linux amd64. On macOS with Homebrew:

```bash
brew install bash restic git git-lfs sqlite libpq@17
export PATH="$(brew --prefix libpq@17)/bin:$(brew --prefix sqlite)/bin:$PATH"
bash --version
curl --version
restic version
git --version
git lfs version
sqlite3 --version
pg_restore --version
```

If a formula does not meet the requirements, use an official distribution. Start the prepared Bash explicitly (`/opt/homebrew/bin/bash` on Apple Silicon), with the direnv hook. Run `git lfs install --local` only in run-owned clones, not globally. The reference uses `shasum -a 256` and `base64 | tr -d '\n'` on both macOS and Linux.

### Staging TLS test clients

For Let's Encrypt staging qualification, prepare trust once on the test workstation. Refresh it when the public or staging roots change, not for each installation. Fetch the [public roots distributed by curl](https://curl.se/docs/caextract.html) and the [Let's Encrypt staging roots](https://letsencrypt.org/docs/staging-environment/#root-cas) over verified HTTPS:

```bash
set -euo pipefail
TRUST_DIR="$HOME/.local/share/bartl/test-trust"
mkdir -p "$TRUST_DIR"
curl --fail --silent --show-error https://curl.se/ca/cacert.pem -o "$TRUST_DIR/public.pem"
curl --fail --silent --show-error https://letsencrypt.org/certs/staging/letsencrypt-stg-root-x1.pem -o "$TRUST_DIR/x1.pem"
curl --fail --silent --show-error https://letsencrypt.org/certs/staging/letsencrypt-stg-root-x2.pem -o "$TRUST_DIR/x2.pem"
curl --fail --silent --show-error https://letsencrypt.org/certs/staging/gen-y/root-ye.pem -o "$TRUST_DIR/ye.pem"
curl --fail --silent --show-error https://letsencrypt.org/certs/staging/gen-y/root-yr.pem -o "$TRUST_DIR/yr.pem"
for root in x1 x2 ye yr; do
  openssl x509 -in "$TRUST_DIR/$root.pem" -noout -subject -dates
done
awk '/-----BEGIN CERTIFICATE-----/,/-----END CERTIFICATE-----/' \
  "$TRUST_DIR/public.pem" "$TRUST_DIR/x1.pem" "$TRUST_DIR/x2.pem" \
  "$TRUST_DIR/ye.pem" "$TRUST_DIR/yr.pem" > "$TRUST_DIR/ca-bundle.pem"
openssl crl2pkcs7 -nocrl -certfile "$TRUST_DIR/ca-bundle.pem" -outform DER >/dev/null
```

Verify the prepared bundle:

```bash
curl --fail --silent --show-error --cacert "$TRUST_DIR/ca-bundle.pem" \
  https://valid.x1.staging-test-certs.letsencrypt.org/ --output /dev/null
```

Use the test browser's workstation procedure to trust the staging roots without changing ordinary browser or OS trust. A separate profile alone does not isolate the CA store. Open the same test URL in that browser and require a valid connection without an exception or an HTTPS-error bypass. Reuse this trust configuration for disposable test sessions.

## Prepare test client trust

After [preparing the staging clients](#staging-tls-test-clients), select the reusable bundle for curl and Git in the installation's Bash test terminal. It includes public roots for provider APIs and downloads:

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

Supply the bundle as the custom client CA to new [Paperless](https://github.com/bartlapp/bartl-paperless/blob/main/README.md#custom-client-ca-trust), [Forgejo](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#custom-client-ca-trust) and [Restic](https://github.com/bartlapp/bartl-restic/blob/main/README.md#prepare-the-endpoint-certificate) deployments. Keep certificate and hostname verification enabled. Do not repeat the workstation or browser import.

## Verify a repository

Use the [prepared native clients](#prepare-the-qualification-workstation). In Restic's deployment terminal, select `REPOSITORY` at the package checkpoint. If working files are missing, use Restic's [retained bindings](https://github.com/bartlapp/bartl-restic/blob/main/README.md#prepare-repository-inputs) and [protected-input retrieval](../../docs/operator-manual.md#retrieve-protected-inputs). Keep the retained keys and declared username; do not generate replacements or use a personal store.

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

With these variables, run Restic's [client check](https://github.com/bartlapp/bartl-restic/blob/main/README.md#verify-repository-access-from-a-client) on the workstation. Require authenticated backup and a byte-identical restore over HTTPS using the same append-only account. Only the public CA is copied. Do not copy credentials to A, read its volume or grant the client endpoint administration. Repeat only when a later checkpoint calls for it.

## Prepare workstation fixture inputs

After all four source declarations exist, run this in the dedicated Bash test terminal at the installation root. Rerun it on resumption instead of saving an endpoint file:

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

Keep the source declarations unchanged for the target endpoint and SSH trust comparisons; use `VALUES` for placement, protected-input references and teardown.

## Pause source captures for acceptance

In each consumer's own direnv-hooked deployment terminal, use its package status checks to finish any admitted capture/publication before pausing the schedule. Do not cancel active work or replay an uncertain write. Save the actual schedule before pausing new scheduled admission:

```bash
set -euo pipefail
umask 077
if [ ! -e "$INSTALL_DIR/backup-schedule-before-acceptance" ]; then
  (set -o noclobber; yq -r '.services[strenv(INSTANCE)].backup.schedule // ""' "$VALUES" \
    > "$INSTALL_DIR/backup-schedule-before-acceptance")
fi
yq -i '.services[strenv(INSTANCE)].backup.schedule = ""' "$VALUES"
```

Apply through [Forgejo's static configuration](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#apply-static-configuration) or [Paperless's running-deployment change](https://github.com/bartlapp/bartl-paperless/blob/main/README.md#apply-changes-to-a-running-deployment), using the matching releases, chart-backed preparation and current-generation status/drain checks. Verify the effective schedule:

```bash
test -z "$(kubectl --context "$KUBE_CONTEXT" -n "$NS" get "${INSTANCE}application/$INSTANCE" -o jsonpath='{.spec.backup.schedule}')"
```

Once both schedules are empty and both consumers have drained capture/publication work, continue with [browser access](#verify-browser-access). Keep the saved schedules until [source acceptance finishes](#restore-source-schedules-after-acceptance).

## Verify browser access

Start only after both [consumer schedules are paused](#pause-source-captures-for-acceptance).

In Keycloak's declared realm, use native administration to create the enabled synthetic user `reference-user` with verified email `reference-user@example.invalid`, a retained password and no pending required action. Save the realm/user/client IDs under `evidence/` for the recovery comparison, without passwords or tokens.

At `https://$FORGEJO_HOST`, choose “Sign in with keycloak”. Verify that `reference-user` gets a distinct nonadministrator account, then log out and sign in again over HTTPS. Do not link by email. Separately verify local administrator login with the retained bootstrap username and password. Continue with [Forgejo fixture access](#prepare-forgejo-fixture-access).

## Prepare Forgejo fixture access

After ordinary Forgejo acceptance, use [protected-input retrieval](../../docs/operator-manual.md#retrieve-protected-inputs) to retrieve the current administrator password to its retained `protectedInputs` destination. For this unchanged synthetic administrator, that is the original bootstrap password. Keep the package-created username and email; editing bootstrap files does not reset a restored administrator. Resolve missing or rotated credentials through the current binding.

In the workstation test terminal, [read fixture inputs](#prepare-workstation-fixture-inputs), then run this block again whenever you resume Forgejo checks:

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

Continue with [source data creation](#create-data-before-recovery) on the first run. Its `repository.json` supplies the canonical owner for later sessions.

## Create data before recovery

Follow Forgejo's [DNS, TLS and SSH exposure](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#dns-tls-and-ssh-exposure). Require a free host port for the default K3s ServiceLB SSH Service, serving endpoints and workstation resolution of the declared SSH hostname to B's public node address. Admit **only the verified workstation/administrator public IPv4 `/32`** to the declared Git SSH port. Keep HTTP/HTTPS and VM administration rules unchanged.

Stay in the installation's direnv scope. Under the [Operator manual's prepared SSH policy](../../docs/operator-manual.md#native-installation-ssh), the selected installation-root SSH configuration stores trust in `$WORK_DIR/known_hosts`.

At the first prompt, match `$FORGEJO_SSH_HOST:$FORGEJO_SSH_PORT` to the retained declaration before you accept the first presented host key. Later commands require that entry without prompting. Do not export keys or copy trust into the fixture directory.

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

Before creating API artifacts, require a nonempty, non-mirror repository with admin access, pull requests enabled and both branches present:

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

The private route must work when authenticated and deny anonymous access. A 404 may conceal the repository; a server error is not denial. If a write fails, inspect the HTTP status and native state with the responsible operator before deciding whether any write remains necessary. Do not retry blindly.

In a fresh browser session as `reference-user`, verify the collaborator can read the private repository without admin or write rights. Continue with [Paperless source acceptance](#paperless-source-acceptance).

## Paperless source acceptance

Sign in at `https://$PAPERLESS_HOST` through Keycloak as `reference-user`. In native Paperless administration select the resulting account, not an email match. Grant the [native reader permissions](https://github.com/bartlapp/bartl-paperless/blob/main/README.md#oidc-mfa-and-token-recovery), without staff/superuser status or document-change permission. Create active `reference-denied` with the same model permissions and no document grant.

When switching roles, use a clean browser profile or close old pages and clear all origin storage. Clearing cookies alone can leave document titles from the previous reader.

In the resumed source Paperless deployment terminal, use its own `KUBE_CONTEXT` and `NS`. The block reads the retained administrator name and selects the two fixture usernames:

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

In the workstation test terminal, rerun [fixture inputs](#prepare-workstation-fixture-inputs), then load this [native API client](https://github.com/paperless-ngx/paperless-ngx/blob/c4d1b0c7325ea8782d87c64b6738ac39d313df2e/docs/api.md) and its read-only proof helper. Repeat on C with the original tokens; do not recreate tokens or source uploads.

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

After task, direct document and byte verification, search has **600 seconds** to return the same document. This is a qualification budget, not an SLA or service setting. Only HTTP 200 with a valid empty result permits another read. Invalid responses, unexpected data, HTTP or transport errors and deadline exhaustion stop the proof; do not re-upload, reindex, restart or regenerate tokens. Keep each attempt's UTC timestamp, HTTP code, raw body, curl exit code and stderr in its protected `*-search-observation.*` directory through readback and authorized cleanup.

### Create Paperless documents

Run once in the workstation test terminal against B with source captures paused. Generate both PDFs, but upload only the baseline:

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

Wait for the native task/browser to show successful consumption; an accepted upload is not a processed document. Diagnose failure without re-uploading. The helper uses the matching task's lowercase `success` and `result_data.document_id` as defined by the [v3.3.1 serializer](https://github.com/paperless-ngx/paperless-ngx/blob/c4d1b0c7325ea8782d87c64b6738ac39d313df2e/src/documents/serialisers.py) and [paginated v10 endpoint](https://github.com/paperless-ngx/paperless-ngx/blob/c4d1b0c7325ea8782d87c64b6738ac39d313df2e/src/documents/views.py). It saves that receipt, checks direct metadata, content, owner and original bytes, then checks search independently.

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

Run the permission checks below now. Repeat them after reconstruction with the original tokens.

### Paperless retained-data checks

In the workstation test terminal, [resume Paperless fixture access](#resume-paperless-fixture-access).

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

In a fresh browser, verify the reader can sign in through OIDC, view and search for the baseline and download the original, but cannot modify it or administer Paperless. Verify the denied user cannot see it. At initial source acceptance only, [restore the source schedules](#restore-source-schedules-after-acceptance). During the source restart or restricted recovery exercise, return to its calling checkpoint without changing schedules.

### Restore source schedules after acceptance

After all source browser, data and permission checks pass, restore each consumer's saved schedule in its own source deployment terminal:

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

Require a successful scheduled capture with a new request and full point ID for each consumer, compared with `backup-before-schedule-resume.json`. Then remove both temporary inputs from each source directory and start [lifecycle and recovery](recovery.md).

### Paperless new work after recovery

On accepted C, with ordinary access still closed, [resume Paperless fixture access](#resume-paperless-fixture-access) in the workstation test terminal. Upload the second PDF once:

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

Return to [Paperless restricted acceptance](recovery.md#recover-paperless-before-forgejo) for the subsequent capture and independent readback.

## Verify the same data after recovery

In restricted acceptance on C, after hostname takeover and target endpoint comparison, resume [Forgejo fixture access](#prepare-forgejo-fixture-access). Use allowed workstation HTTPS and Git SSH with independent VM administration. Clone fresh copies; old clients do not prove recovery.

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

Use the pre-recovery `$WORK_DIR/known_hosts` entry. The SSH clone must authenticate the same Forgejo key without prompting; do not accept a replacement key.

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

Clear old Forgejo and Keycloak browser cookies and sign in with Keycloak. Verify that `reference-user` can still read the private repository without write or admin rights. Compare realm/user/client IDs in native Keycloak administration. Keep ordinary access restricted. After the new write on C, switching back to B loses work.

Return to [Forgejo restricted acceptance](recovery.md#recover-forgejo-while-all-applications-remain-restricted) for the acceptance capture.

## Verify local retrieval

After [activation and scheduled captures](recovery.md#open-the-dependency-before-its-consumer), use [local repository retrieval](../../docs/operator-manual.md#retrieve-local-repositories) in a separate workstation terminal to obtain a fresh sibling pair. Use the committed run revisions and recipients, and [verify the operational checkout](../../docs/operator-manual.md#verify-the-operational-checkout) with its own references, recovered working files and trust. Do not borrow the original checkout's working files or administrator fixture key.

Verify actual SSH and Kubernetes access to A and C, the four service contexts, authentication and useful data, and ordinary-user private Forgejo clone/fetch and native LFS transfer with an empty cache. Do not contact B. This is retrieval on the prepared workstation, not recovery after losing it. Keep both pairs until [cleanup](README.md#cleanup).

## Record the qualification result

Before teardown, retain a compact, secret-free result outside the run-owned repositories: exact versions, cases exercised, outcomes and untested limits. Link it from the [qualification record](README.md#qualification) under the [release/integration policy](../../docs/how-to-bartlize.md#keep-the-evidence-with-the-release), or link an existing result with these details instead of writing another report. For authorized early teardown, mark omitted cases as untested. Do not retain credentials, database restores or log dumps as the result.

## Dispose of qualification clients and fixtures

After the result is safe and the checks that use these files are complete, dispose of test material within the authorized cleanup scope:

1. Close run-owned browser sessions, SSH sessions, dedicated test shells and port forwards. Dispose of temporary browser data through the browser's procedure; preserve reusable browser trust and workstation preparation.
2. Remove run-owned fixture keys, synthetic API tokens, comparison files and plaintext restore trees under `evidence/reference/` on the workstation. Revoke test tokens through native administration if retaining the applications. No client credentials or fixture directory are installed on A.
3. Remove temporary receipts and comparisons under `evidence/` and the package-local schedule and status files named in these checks. Preserve the reusable CA bundle, installation configuration and protected inputs until resource removal is verified.

Return to [installation cleanup](README.md#cleanup) for cluster removal and deletion of the sibling repositories.
