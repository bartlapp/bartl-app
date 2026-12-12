# Reference qualification: setup, fixtures and service checks

For the [full composed qualification](README.md#selected-test-objectives), prepare staging trust before endpoint acceptance and A before Restic client acceptance. Export endpoint fixtures after source declarations exist, then pause captures, exercise fresh browser access and create service data. Keep plaintext fixtures, scoped credentials and comparison files protected on A and the workstation.

Use each package's selected deployment terminal and matching release procedure at its checkpoints.

## Prepare test client trust

Use a dedicated test shell with the retained installation's `WORK_DIR` and `VALUES`. Before staging acceptance, obtain the [Mozilla public roots distributed by curl](https://curl.se/docs/caextract.html) and the four roots linked by [LE's staging documentation](https://letsencrypt.org/docs/staging-environment/#root-cas). Fetch with ordinary verified HTTPS before selecting test trust:

```bash
set -euo pipefail
set +x
set +o history
umask 077
mkdir -p "$WORK_DIR/evidence"
TRUST_DIR="$WORK_DIR/test-trust"
mkdir "$TRUST_DIR"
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

Keep the downloaded source files unchanged. On resumption reuse this run's certificate-only bundle. Select it in each dedicated workstation test terminal; its public roots are required for provider APIs and artifact downloads:

```bash
export TEST_CA_BUNDLE="$WORK_DIR/test-trust/ca-bundle.pem"
export CURL_CA_BUNDLE="$TEST_CA_BUNDLE" GIT_SSL_CAINFO="$TEST_CA_BUNDLE"
curl --fail --silent --show-error https://valid.x1.staging-test-certs.letsencrypt.org/ --output /dev/null
```

Use this bundle as the custom client CA input to [Paperless](https://github.com/bartlapp/bartl-paperless/blob/main/README.md#custom-client-ca-trust), [Forgejo](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#custom-client-ca-trust) and [Restic](https://github.com/bartlapp/bartl-restic/blob/main/README.md#prepare-the-endpoint-certificate). A receives its own client copy below.

Use the operator's existing supported browser/profile procedure to prepare an isolated test profile with native CA trust. Import this run's `x1.pem`, `x2.pem`, `ye.pem` and `yr.pem` only into its isolated trust store; preserve ordinary browser and OS trust. Stop if the selected browser cannot provide that isolation. Keep certificate and hostname verification enabled, including in browser automation.

Open `https://valid.x1.staging-test-certs.letsencrypt.org/` and require normal verified access without a warning exception or HTTPS-error bypass before real browser acceptance. Reuse this run's isolated profile on resumption. Close the owned test browser and dedicated shells after the exercise.

## Prepare the verification client on A

A is the operator-controlled client for native repository checks as well as the backup host. Prepare it before Restic acceptance, using Base's verified SSH access. From the workstation, for a fresh client directory:

```bash
ssh -F "$WORK_DIR/clusters/cluster-1/base/ssh.config" cluster-1-node1 bash -s <<'REMOTE'
set -euo pipefail
umask 077
apt-get update
apt-get install -y jq git git-lfs bzip2 sqlite3 postgresql-client-17
mkdir -p /root/bartl-reference
cd /root/bartl-reference
test ! -e restic
curl -fL -o restic.bz2 https://github.com/restic/restic/releases/download/v0.19.1/restic_0.19.1_linux_amd64.bz2
printf 'f415415624dcc452f2a02b8c33641791a8c6d6d3b65bbb3543fcf9a25151585c  restic.bz2\n' | sha256sum --check
bzip2 -d restic.bz2
chmod 700 restic
./restic version
REMOTE
```

Copy this run's complete CA bundle without modifying A's system trust:

```bash
ssh -F "$WORK_DIR/clusters/cluster-1/base/ssh.config" cluster-1-node1 \
  'umask 077; cat > /root/bartl-reference/ca-bundle.pem' \
  < "$WORK_DIR/test-trust/ca-bundle.pem"
```

On resumption, keep the existing verified binary and check its version instead of downloading over it. Later Forgejo and Paperless readback checks reuse this client. Workstation Restic and its cache are not needed. A's continued availability is part of this B→C exercise, not evidence of backup-host-loss recovery.

## Verify a repository from A

Start in the workstation's selected Restic deployment after that repository is admitted. For each newly selected repository, supply only its scoped verification inputs to A. Choose `REPOSITORY` once; subsequent checks derive its URL from Restic's declaration:

```bash
export REPOSITORY=keycloak
CLIENT_SSH="$WORK_DIR/clusters/cluster-1/base/ssh.config"
CLIENT_DIR="/root/bartl-reference/repositories/$REPOSITORY/client"
REPOSITORY_URL=$(yq -er '.backup.providers[strenv(INSTANCE)].repositories[strenv(REPOSITORY)].repository' \
  "$INSTALL_DIR/restic-connections.yaml")
ssh -F "$CLIENT_SSH" cluster-1-node1 "umask 077; mkdir -p '$CLIENT_DIR'"
for key in password username restPassword; do
  ssh -F "$CLIENT_SSH" cluster-1-node1 "umask 077; cat > '$CLIENT_DIR/$key'" \
    < "$INSTALL_DIR/protected/repositories/$REPOSITORY/$key"
done
ssh -F "$CLIENT_SSH" cluster-1-node1 "umask 077; cat > '$CLIENT_DIR/ca.crt'" \
  < "$INSTALL_DIR/protected/ca.crt"
{
  printf 'export REPOSITORY_URL=%q\nexport REPOSITORY_INPUTS=%q\n' "$REPOSITORY_URL" "$CLIENT_DIR"
  printf '%s\n' 'export PATH="/root/bartl-reference:$PATH"'
  printf '%s\n' 'export CURL_CA_BUNDLE=/root/bartl-reference/ca-bundle.pem GIT_SSL_CAINFO=/root/bartl-reference/ca-bundle.pem RESTIC_CACERT=/root/bartl-reference/ca-bundle.pem'
} | ssh -F "$CLIENT_SSH" cluster-1-node1 "umask 077; cat > '$CLIENT_DIR/client.env'"
ssh -F "$CLIENT_SSH" -t cluster-1-node1 "cd '$CLIENT_DIR' && exec bash"
```

The new prompt is on A in the selected repository's client directory. Load the supplied inputs:

```bash
set -euo pipefail
set +x
source ./client.env
```

Execute only the round-trip block from Restic's [Verify repository access from a client](https://github.com/bartlapp/bartl-restic/blob/main/README.md#verify-repository-access-from-a-client), keeping these supplied variables. Require authenticated backup, restore with the same append-only account and byte equality over HTTPS. Do not read the backend volume or disable certificate verification. Then run `exit` to return to the workstation deployment.

For later checks, reuse the retained client files: enter the existing client directory on A and load `client.env`. No `htpasswd` or cluster-administrator access is handed to the recovery client. The workstation's HTTPS/401 check remains a separate reachability check.

## Prepare Forgejo test inputs on A

Enter this checkpoint once the installed Forgejo is Ready and its HTTPS checks pass. A is the selected Git client for package acceptance: complete the browser and Git fixture checks below instead of the package's workstation Git probes. They verify private HTTP/SSH clone and push, permissions and retained SSH identity before recovery.

Use the [test client on A](#prepare-the-verification-client-on-a). On the workstation, stream Forgejo's retained bootstrap files to A; keep the package-created username and email rather than overriding application identity for the probe:

```bash
SOURCE_DIR="$WORK_DIR/clusters/cluster-2/applications/forgejo"
ssh -F "$WORK_DIR/clusters/cluster-1/base/ssh.config" cluster-1-node1 \
  'umask 077; mkdir -p /root/bartl-reference/forgejo/bootstrap'
for key in username email password; do
  ssh -F "$WORK_DIR/clusters/cluster-1/base/ssh.config" cluster-1-node1 \
    "cat > /root/bartl-reference/forgejo/bootstrap/$key" < "$SOURCE_DIR/protected/bootstrap/$key"
done
```

Once all four source declarations exist, publish nonsecret test-client endpoint exports from the workstation:

```bash
RESTIC_CONNECTIONS="$WORK_DIR/clusters/cluster-1/applications/restic/restic-connections.yaml"
KC_CONNECTIONS="$WORK_DIR/clusters/cluster-2/applications/keycloak/connections.yaml"
FORGEJO_CONNECTIONS="$WORK_DIR/clusters/cluster-2/applications/forgejo/forgejo-connections.yaml"
PAPERLESS_CONNECTIONS="$WORK_DIR/clusters/cluster-2/applications/paperless/paperless-connections.yaml"
BACKUP_HOST=$(yq -er '.services.restic.endpoints.https.hostname' "$RESTIC_CONNECTIONS")
KC_HOST=$(yq -er '.services.keycloak.endpoints.https.hostname' "$KC_CONNECTIONS")
KC_ISSUER=$(yq -er '.services.keycloak.oidc.issuer' "$KC_CONNECTIONS")
FORGEJO_HOST=$(yq -er '.services.forgejo.endpoints.https.hostname' "$FORGEJO_CONNECTIONS")
FORGEJO_SSH_HOST=$(yq -er '.services.forgejo.endpoints.ssh.hostname' "$FORGEJO_CONNECTIONS")
FORGEJO_SSH_PORT=$(yq -er '.services.forgejo.endpoints.ssh.port' "$FORGEJO_CONNECTIONS")
PAPERLESS_HOST=$(yq -er '.services.paperless.endpoints.https.hostname' "$PAPERLESS_CONNECTIONS")
{
  printf 'BACKUP_HOST=%q\n' "$BACKUP_HOST"
  printf 'KC_HOST=%q\n' "$KC_HOST"
  printf 'KC_ISSUER=%q\n' "$KC_ISSUER"
  printf 'FORGEJO_HOST=%q\n' "$FORGEJO_HOST"
  printf 'FORGEJO_SSH_HOST=%q\n' "$FORGEJO_SSH_HOST"
  printf 'FORGEJO_SSH_PORT=%q\n' "$FORGEJO_SSH_PORT"
  printf 'PAPERLESS_HOST=%q\n' "$PAPERLESS_HOST"
  printf 'INSTALLATION_ID=%q\n' "$(yq -er '.installation' "$VALUES")"
  printf '%s\n' 'export CURL_CA_BUNDLE=/root/bartl-reference/ca-bundle.pem GIT_SSL_CAINFO=/root/bartl-reference/ca-bundle.pem RESTIC_CACERT=/root/bartl-reference/ca-bundle.pem'
} | ssh -F "$WORK_DIR/clusters/cluster-1/base/ssh.config" cluster-1-node1 \
  'umask 077; mkdir -p /root/bartl-reference; cat > /root/bartl-reference/installation.env'
```

Continue to read workstation `VALUES` for configuration, placement, package selection and teardown. Keep the source declaration and A's endpoint exports unchanged through recovery so retained SSH trust is checked against the same advertised hostname and port.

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

## Prepare the remote test client

Open an SSH session from the workstation:

```bash
ssh -F "$WORK_DIR/clusters/cluster-1/base/ssh.config" cluster-1-node1
```

Run the following on A:

```bash
set -euo pipefail
set +x
source /root/bartl-reference/installation.env
cd /root/bartl-reference/forgejo
umask 077
cat > client.env <<'ENV'
source /root/bartl-reference/installation.env
export FORGEJO_URL="https://$FORGEJO_HOST"
export CLIENT=/root/bartl-reference/forgejo
FORGEJO_ADMIN=$(cat "$CLIENT/bootstrap/username")
FORGEJO_EMAIL=$(cat "$CLIENT/bootstrap/email")
export FORGEJO_ADMIN FORGEJO_EMAIL
test -n "$FORGEJO_ADMIN"
test -n "$FORGEJO_EMAIL"
forgejo_api() {
  printf 'user = "%s:%s"\n' "$FORGEJO_ADMIN" "$(cat "$CLIENT/bootstrap/password")" |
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
export GIT_CONFIG_VALUE_0="Authorization: Basic $(printf '%s:%s' "$FORGEJO_ADMIN" "$(cat "$CLIENT/bootstrap/password")" | base64 -w0)"
export GIT_AUTHOR_NAME='Reference operator' GIT_AUTHOR_EMAIL="$FORGEJO_EMAIL"
export GIT_COMMITTER_NAME="$GIT_AUTHOR_NAME" GIT_COMMITTER_EMAIL="$GIT_AUTHOR_EMAIL"
export GIT_TERMINAL_PROMPT=0
export GIT_SSH_COMMAND="ssh -i $CLIENT/client-key -o IdentitiesOnly=yes -o BatchMode=yes -o StrictHostKeyChecking=yes"
ENV
source client.env
```

The repository creation response below supplies the canonical `owner.login`. Reload `client.env` after creation to select it; later sessions read the same retained `repository.json`. Keep that source response unchanged through recovery and reinstall.

## Create data before recovery

Use K3s ServiceLB for the package's default SSH Service through Forgejo's [DNS, TLS and SSH exposure](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#dns-tls-and-ssh-exposure). Its host port must be free. After installation, verify serving endpoints and resolution of the declared SSH hostname to B's public node address from A. Admit **only A's verified public IPv4 `/32`** to the declared Git SSH port through the provider firewall; preserve the existing HTTP/HTTPS and VM administration rules.

The first SSH check below deliberately runs interactively. Match `$FORGEJO_SSH_HOST:$FORGEJO_SSH_PORT` with the retained source declaration, then accept the first presented host key using the [Operator manual's global TOFU procedure](../operator-workstation.md#native-installation-ssh). A stores trust only in its operator's normal `~/.ssh/known_hosts`; subsequent Git checks use batch mode and refuse unknown or changed keys. Do not copy host-key or known_hosts files into the test directory.

```bash
test ! -e repository.json
forgejo_api --json '{"name":"reference","private":true,"auto_init":false,"default_branch":"main"}' \
  "$FORGEJO_URL/api/v1/user/repos" > repository.json
source client.env
ssh-keygen -q -t ed25519 -N '' -C reference-client -f client-key
jq -n --rawfile key client-key.pub '{title:"Reference client",key:$key}' > client-key.json
forgejo_api --data-binary @client-key.json -H 'Content-Type: application/json' \
  "$FORGEJO_URL/api/v1/user/keys" > key-result.json
env -u GIT_SSH_COMMAND git -c core.sshCommand="ssh -i $CLIENT/client-key -o IdentitiesOnly=yes -o BatchMode=no -o StrictHostKeyChecking=ask" \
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
sha256sum payload.bin > ../payload.sha256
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

Exit the SSH session and complete [Paperless source acceptance](#paperless-source-acceptance) below before continuing with [Lifecycle and recovery](recovery.md). Return to the relevant recovered-data checkpoints when directed there.

## Verify the same data after recovery

At the recovery chapter's restricted-acceptance checkpoint, after controlled hostname takeover and the target endpoint comparison but **before** either package's open/activate step, open a new session with `ssh -F "$WORK_DIR/clusters/cluster-1/base/ssh.config" cluster-1-node1`. Keep A and the administrator allowed through HTTPS restrictions, but only A through Forgejo Git SSH restrictions. Independent VM administrator SSH/API access remains unchanged. The checks use fresh working copies: old client data cannot prove recovery.

```bash
set -euo pipefail
set +x
cd /root/bartl-reference/forgejo
source client.env
GIT_LFS_SKIP_SMUDGE=1 git clone "$FORGEJO_URL/$FORGEJO_OWNER/reference.git" recovered-http
cd recovered-http
git lfs install --local
git lfs pull
sha256sum --check ../payload.sha256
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

Use A's previously accepted ordinary known_hosts entry; do not accept a new key after recovery. The SSH clone below must authenticate the preserved Forgejo server identity without a prompt or any exported host-key comparison file.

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

Exit the SSH session and resume [Lifecycle and recovery](recovery.md) on the workstation.

## Paperless source acceptance

In the administrator's browser, log in to `https://$PAPERLESS_HOST` through Keycloak as the synthetic `reference-user`. In native Paperless administration select the resulting account; do not link accounts merely by matching email. Grant the [package's native reader permissions](https://github.com/bartlapp/bartl-paperless/blob/main/README.md#oidc-mfa-and-token-recovery), without staff/superuser status or document-change permission. Create a second synthetic active account `reference-denied` with the same model-level reader permissions but no document grants. The document grant below distinguishes the two.

Use a clean browser profile when changing test roles, or close prior pages and clear all origin storage before the next login. Clearing cookies alone can leave the previous reader's open-document titles in client state; that is not evidence from a fresh denied-user session.

In the resumed source Paperless deployment terminal on the workstation, select their actual native usernames. Its loader supplies `KUBE_CONTEXT` and `NS`; do not borrow another package's context. The administrator name comes from the retained bootstrap input:

```bash
export PL_SOURCE_DIR="$WORK_DIR/clusters/cluster-2/applications/paperless"
PAPERLESS_ADMIN=$(cat "$PL_SOURCE_DIR/protected/bootstrap-user")
export PAPERLESS_READER=reference-user
export PAPERLESS_DENIED=reference-denied
printf 'PAPERLESS_ADMIN=%q\nPAPERLESS_READER=%q\nPAPERLESS_DENIED=%q\n' \
  "$PAPERLESS_ADMIN" "$PAPERLESS_READER" "$PAPERLESS_DENIED" \
  > "$PL_SOURCE_DIR/paperless-users.env"
CLIENT_SSH="$WORK_DIR/clusters/cluster-1/base/ssh.config"
ssh -F "$CLIENT_SSH" cluster-1-node1 'umask 077; mkdir -p /root/bartl-reference/paperless/tokens'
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
    ssh -F "$CLIENT_SSH" cluster-1-node1 "umask 077; cat > /root/bartl-reference/paperless/tokens/$actor"
done
ssh -F "$CLIENT_SSH" cluster-1-node1 \
  'umask 077; cat > /root/bartl-reference/paperless/users.env' < "$PL_SOURCE_DIR/paperless-users.env"
ssh -F "$CLIENT_SSH" cluster-1-node1
```

At A's new prompt, prepare the [native API client](https://github.com/paperless-ngx/paperless-ngx/blob/c4d1b0c7325ea8782d87c64b6738ac39d313df2e/docs/api.md) and two small PDFs:

```bash
set -euo pipefail
set +x
cd /root/bartl-reference/paperless
umask 077
cat > client.env <<'ENV'
source /root/bartl-reference/installation.env
source /root/bartl-reference/paperless/users.env
export PAPERLESS_URL="https://$PAPERLESS_HOST"
export PAPERLESS_CLIENT=/root/bartl-reference/paperless
paperless_api() {
  local actor=$1
  shift
  printf 'header = "Authorization: Token %s"\n' "$(cat "$PAPERLESS_CLIENT/tokens/$actor")" |
    curl --config - --fail-with-body --silent --show-error "$@"
}
ENV
source client.env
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

Wait for successful consumption in the native task result/browser before continuing; an accepted upload is not a processed document. Diagnose a failed task rather than re-uploading it. Once settled, query the library and grant the selected reader access:

```bash
paperless_api admin --get --data-urlencode 'query=BARTLBASELINE' \
  "$PAPERLESS_URL/api/documents/" > baseline-search.json
DOC_ID=$(jq -er '.results | map(select(.title=="Synthetic Baseline")) |
  if length==1 then .[0].id else error("Expected one processed baseline") end' baseline-search.json)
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

If not already on A, open `ssh -F "$WORK_DIR/clusters/cluster-1/base/ssh.config" cluster-1-node1` from the workstation. Run at A's prompt:

```bash
set -euo pipefail
set +x
cd /root/bartl-reference/paperless
source client.env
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

In a fresh browser session verify reader OIDC login, visible baseline content, search and original download without document modification or administrator access. Confirm the denied account cannot see the document. Exit the SSH session. Before source retirement, restore source schedules below and continue with [Lifecycle and recovery](recovery.md). After reconstruction, return directly to its Paperless checkpoint; do not restore source schedules on behalf of a restricted replacement.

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

Only on accepted C under restricted access, open A from the workstation:

```bash
ssh -F "$WORK_DIR/clusters/cluster-1/base/ssh.config" cluster-1-node1
```

Run at A's new prompt:

```bash
set -euo pipefail
set +x
cd /root/bartl-reference/paperless
source client.env
paperless_api admin -F document=@recovered.pdf -F 'title=Synthetic Recovered' \
  "$PAPERLESS_URL/api/documents/post_document/" > recovered-task.json
TASK_ID=$(jq -er 'select(type=="string")' recovered-task.json)
paperless_api admin --get --data-urlencode "task_id=$TASK_ID" "$PAPERLESS_URL/api/tasks/"
```

Wait for native consumption to complete, then verify new content and bytes:

```bash
paperless_api admin --get --data-urlencode 'query=BARTLRECOVERED' "$PAPERLESS_URL/api/documents/" |
  jq -e '.results | map(select(.title=="Synthetic Recovered")) |
    if length==1 then .[0] else error("Expected one recovered write") end' > recovered-document.json
NEW_ID=$(jq -er .id recovered-document.json)
paperless_api admin "$PAPERLESS_URL/api/documents/$NEW_ID/download/?original=true" > recovered-readback.pdf
cmp recovered.pdf recovered-readback.pdf
sha256sum recovered.pdf > recovered.sha256
```

Exit to the workstation and let the recovery coordinator request the subsequent capture. Keep ordinary access closed until its independent backup-readback check passes.

## Dispose of qualification clients and fixtures

After the final readback and scheduled-capture checks, retain only the artifact versions, results and limitations needed for any qualification claim being kept. Then dispose of the run's test material:

1. Close the run-owned browser, SSH sessions, dedicated test shells and port forwards. Remove its isolated browser profile through the browser's profile procedure, preserving any supplied reusable template and the ordinary browser/OS trust stores.
2. Before removing A, delete its scoped test credentials, client keys, fixture files and plaintext restore trees under `/root/bartl-reference`.
3. On the workstation, remove run-owned `test-trust/` and temporary comparison/receipt files under `evidence/`, plus the package-local test schedule and status files named in these checks. Keep configuration and protected inputs until resource removal is verified; the final [installation cleanup](README.md#cleanup) then deletes both sibling repositories.

Return to [installation cleanup](README.md#cleanup).
