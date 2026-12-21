# Installation access

For daily operation on a prepared workstation, use the [Operator manual](operator-workstation.md); package READMEs own service operation.

## Working files and context

Use the retained absolute `WORK_DIR`; the loader derives `VALUES="$WORK_DIR/installation.yaml"`. Base owns [initial directory/record creation](https://github.com/bartlapp/base-k3s/blob/main/README.md#create-a-new-installation), [missing-context-file reconstruction](https://github.com/bartlapp/base-k3s/blob/main/README.md#reconstruct-direnv-context-files), [loader behavior](https://github.com/bartlapp/base-k3s/blob/main/README.md#selection-reload-and-failures) and [native SSH derivation](https://github.com/bartlapp/base-k3s/blob/main/README.md#native-ssh-and-public-trust).

Retain `installation.yaml`, the reviewed delivery code needed to activate it, and required native repository/store metadata. The current delivery includes the root loader and cluster/administration/deployment direnv context files (`.envrc`); these may select recorded IDs but MUST NOT maintain separate installation values. Rendered connections, generated access configuration and package caches remain reconstructible working copies; OpenSSH's local `known_hosts` is preserved, not reconstructed or retained in Git. A customer README provides entry points and links, not supplemental configuration.

### Retain local repositories

For local Git/pass operation, retain the installation and its encrypted `pass` store as separate sibling Git repositories, with the store selected by `credentials.passStore`. Both must exist before provisioning; neither needs a remote or `repositoryLocations`. Independently supplied inputs remain an alternative.

After an input-producing operation, review the changes against the [installation-input contract](installation-contract.md#authoritative-records-and-scope). Commit only required inputs recorded in their canonical fields, their referenced encrypted entries, and required changes to reviewed delivery code or repository metadata. Retain resource observations only when they become inputs to a later operation. Native responses, working copies and progress notes are not additional configuration. Native `pass` operations may already commit store changes; verify both repositories contain the intended committed inputs without plaintext credentials, private keys or disposable working files. Publishing or synchronizing either repository requires separate authorization.

At handover, verify both repositories through [repository retrieval](#retrieve-installation-repositories), using the agreed local or remote source. Custody and backup must satisfy the agreed failure and data-loss boundary; another directory or Git history on the same host is not an independent backup.

### Optional pass-backed public profiles

Optionally follow Base's [Enable public Kubernetes profiles](https://github.com/bartlapp/base-k3s/blob/main/README.md#enable-public-kubernetes-profiles) once to retain public access and encrypted authentication, then use [daily operation](operator-workstation.md#daily-operation). Before approval, review the server, CA and credential references: they determine where credentials are sent. Base owns the schema, generated files, authentication binding and failure behavior. The [supplied-kubeconfig path](#use-supplied-cluster-access) does not require `pass`.

## Use supplied cluster access

For a compatible existing cluster, obtain the administrator's native kubeconfig and [Base loader](https://github.com/bartlapp/base-k3s/blob/main/README.md#get-the-base-recipe), stopping once `BASE_REPO` is set. Do not provision or adopt infrastructure: runtime, storage, ingress/TLS, capacity and installation permissions remain with the administrator; Kubernetes access grants no provider authority.

In direnv-hooked Bash, select the installation directory, cluster key and supplied access file:

```bash
export WORK_DIR="$HOME/bartl/acme/acme-installation"
export TARGET_CLUSTER=cluster-1
export SUPPLIED_KUBECONFIG=/protected/supplied-kubeconfig
```

### Register a supplied cluster

For a complete existing cluster/context record, skip to [native access preparation](#prepare-supplied-native-access). Otherwise register a new entry below. Create the initial record only for a new installation, using its chosen identities and authorized DNS suffix; keep an existing record and skip this block:

```bash
set -euo pipefail
umask 077
export CUSTOMER_ID=acme
export INSTALLATION_ID="$CUSTOMER_ID"
export BASE_DOMAIN=lab.example.org
test ! -L "$WORK_DIR"
test ! -e "$WORK_DIR/installation.yaml" && test ! -L "$WORK_DIR/installation.yaml" || exit 1
mkdir -p "$WORK_DIR"
yq -n '
  .schemaVersion = 1 |
  .customer = strenv(CUSTOMER_ID) |
  .installation = strenv(INSTALLATION_ID) |
  .dns.root = strenv(BASE_DOMAIN)
' > "$WORK_DIR/installation.yaml"
```

Inspect the supplied contexts, then choose one. Registration reads its endpoint and public CA trust without inferring infrastructure. It supports token or certificate/key authentication; unsupported authentication, impersonation, proxy and TLS overrides stop before record changes. Request supported access from the administrator:

```bash
kubectl --kubeconfig "$SUPPLIED_KUBECONFIG" config get-contexts
export SUPPLIED_CONTEXT=administrator-context
```

```bash
set -euo pipefail
export VALUES="$WORK_DIR/installation.yaml"
test ! -L "$WORK_DIR" && test -f "$VALUES" && test ! -L "$VALUES" || exit 1
export SUPPLIED_PUBLIC
SUPPLIED_PUBLIC=$(kubectl --kubeconfig "$SUPPLIED_KUBECONFIG" --context "$SUPPLIED_CONTEXT" \
  config view --raw --flatten --minify -o json |
  jq -ce '
    .clusters[0].cluster as $cluster | .users[0].user as $user |
    select(.["current-context"] | type == "string" and length > 0) |
    select($cluster.server | type == "string" and startswith("https://")) |
    select(($cluster | keys - ["server","certificate-authority-data"] | length) == 0) |
    select($cluster["certificate-authority-data"] | type == "string" and length > 0) |
    select(($user | keys - ["token","client-certificate-data","client-key-data"] | length) == 0) |
    select(($user | has("client-certificate-data")) == ($user | has("client-key-data"))) |
    select(($user.token | type == "string" and length > 0) or
      (($user["client-certificate-data"] | type == "string" and length > 0) and
       ($user["client-key-data"] | type == "string" and length > 0))) |
    {context:.["current-context"],endpoint:$cluster.server,
     certificateAuthorityData:$cluster["certificate-authority-data"]}')
export RETAINED_CONTEXT
RETAINED_CONTEXT=$(yq -er '.customer + "-" + .installation + "-" + strenv(TARGET_CLUSTER)' "$VALUES")
yq -e '[.clusters[] | select(.kubeconfig.context == strenv(RETAINED_CONTEXT))] | length == 0' "$VALUES" >/dev/null
yq -e '.clusters[strenv(TARGET_CLUSTER)] == null' "$VALUES" >/dev/null
yq -i '
  .clusters[strenv(TARGET_CLUSTER)] = {
    "management":"external", "ownership":"external",
    "kubeconfig":{"context":strenv(RETAINED_CONTEXT)},
    "observed":{"api":{"endpoint":(strenv(SUPPLIED_PUBLIC) | from_json | .endpoint)}}
  }
' "$VALUES"
unset SUPPLIED_PUBLIC
```

Derived context names avoid collisions between supplied `default` contexts; original access and unrelated inventory entries remain unchanged. Run the [installation validator](../README.md#validate-an-installation-record).

### Prepare supplied native access

For an installation not yet prepared on this workstation, copy the loader once. If its retained `.envrc` is already present, keep it instead:

```bash
set -euo pipefail
test -d "$WORK_DIR" && test ! -L "$WORK_DIR" || exit 1
test ! -e "$WORK_DIR/.envrc" && test ! -L "$WORK_DIR/.envrc" || exit 1
cp "$BASE_REPO/installation.envrc" "$WORK_DIR/.envrc"
printf '/ssh.config\n/known_hosts\n' >> "$WORK_DIR/.gitignore"
```

Review and approve the installation context:

```bash
cd "$WORK_DIR"
cat .envrc
direnv allow
```

At the next prompt, create the cluster context file and flatten the selected context into a protected working copy, embedding referenced certificates/keys. Registration retains `SUPPLIED_CONTEXT`; otherwise the source already uses its recorded name. Existing context files/access copies are refused:

```bash
set -euo pipefail
umask 077
export CLUSTER_ID="$TARGET_CLUSTER"
KUBE_CONTEXT=$(yq -er '.clusters[strenv(CLUSTER_ID)].kubeconfig.context' "$VALUES")
test ! -L "$WORK_DIR"
test ! -L "$WORK_DIR/clusters"
test ! -L "$WORK_DIR/clusters/$TARGET_CLUSTER"
test ! -L "$WORK_DIR/clusters/$TARGET_CLUSTER/base"
test ! -e "$WORK_DIR/clusters/$TARGET_CLUSTER/.envrc" &&
  test ! -L "$WORK_DIR/clusters/$TARGET_CLUSTER/.envrc" || exit 1
test ! -e "$WORK_DIR/clusters/$TARGET_CLUSTER/base/kubeconfig" &&
  test ! -L "$WORK_DIR/clusters/$TARGET_CLUSTER/base/kubeconfig" || exit 1
mkdir -p "$WORK_DIR/clusters/$TARGET_CLUSTER/base"
SOURCE_CONTEXT="${SUPPLIED_CONTEXT:-$KUBE_CONTEXT}"
kubectl --kubeconfig "$SUPPLIED_KUBECONFIG" --context "$SOURCE_CONTEXT" \
  config view --raw --flatten --minify -o json \
  > "$WORK_DIR/clusters/$TARGET_CLUSTER/base/kubeconfig"
if [ "$SOURCE_CONTEXT" != "$KUBE_CONTEXT" ]; then
  kubectl --kubeconfig "$WORK_DIR/clusters/$TARGET_CLUSTER/base/kubeconfig" \
    config rename-context "$SOURCE_CONTEXT" "$KUBE_CONTEXT"
fi
unset SUPPLIED_CONTEXT
printf 'source_env ../../.envrc\nload_cluster "${PWD##*/}"\n' \
  > "$WORK_DIR/clusters/$TARGET_CLUSTER/.envrc"
cat "$WORK_DIR/clusters/$TARGET_CLUSTER/.envrc"
direnv allow "$WORK_DIR/clusters/$TARGET_CLUSTER"
cd "$WORK_DIR/clusters/$TARGET_CLUSTER"
```

At the next prompt, check the native copy explicitly (the public profile may not yet include this cluster):

```bash
kubectl --kubeconfig "$CLUSTER_WORK_DIR/kubeconfig" --context "$KUBE_CONTEXT" get --raw=/readyz
kubectl --kubeconfig "$CLUSTER_WORK_DIR/kubeconfig" --context "$KUBE_CONTEXT" get nodes,storageclass
```

For prepared native access, enter its cluster directory and run these checks without repeating preparation. For retained pass-backed access use [daily operation](operator-workstation.md#daily-operation), not a recreated plaintext kubeconfig. Continue with package prerequisites, including preservation of real client addresses for source-IP allowlists. Provisioning/networking/removal remain with the administrator.

For local two-repository handover, use the [prepared sibling store/keyring](operator-workstation.md#select-the-operating-identity) and Base's [native-access retention](https://github.com/bartlapp/base-k3s/blob/main/README.md#retain-first-or-existing-native-access) with `SOURCE_KUBECONFIG="$CLUSTER_WORK_DIR/kubeconfig"`. Verify daily access before removing the disposable plaintext copy and [retaining both repositories](#retain-local-repositories).

For standalone operation without Git/`pass`, retain the supplied record, reviewed context files and protected native kubeconfig. Keep that kubeconfig until a supported replacement is retained and verified.

## Retain a protected input

Declare the package's complete required input set before preparing credentials or changing resources. Provider/cluster credentials stay at their canonical owners and public CA bundles belong in `certificateAuthorities`. Bind genuinely new secrets before generating them; import externally supplied files without replacing their values.

Before declaring or generating an input, classify its owner and lifetime under the [installation contract's protected-input boundary](installation-contract.md#protected-inputs). This procedure is only for package-declared inputs and explicitly approved installation-owned shared credentials. Personal user credentials and temporary acceptance credentials MUST NOT be added to `protectedInputs` or an installation secrets store. Use the named user's own credential store or a disposable acceptance identity instead. Approval to create a native user does not authorize credential retention or repository changes.

In the installation's direnv-hooked Bash, select the binding, existing owner, purpose, explicit pass entry and absolute working-file destination. The file may be absent. First confirm approved recipients and usable decryption with the [selected store/keyring](operator-workstation.md#select-the-operating-identity). For each input selected directly here, run the following selection block afresh. If the calling package supplies all six `INPUT_*` variables, skip this selection block and continue with binding validation below:

```bash
set +x
set -euo pipefail
read -r -p 'Binding ID: ' INPUT_ID
read -r -p 'Owner kind (provider, vm, cluster, service, deployment): ' INPUT_OWNER_KIND
read -r -p 'Existing owner ID: ' INPUT_OWNER_ID
read -r -p 'Purpose: ' INPUT_PURPOSE
read -r -p 'Pass entry (without .gpg): ' INPUT_ENTRY
read -r -p 'Protected working file (absolute path, may be absent): ' INPUT_FILE
```

Validate the selected binding and retain it before generating or importing its credential:

```bash
set +x
set -euo pipefail
test -n "$INPUT_ID" && test -n "$INPUT_PURPOSE" && test -n "$INPUT_ENTRY" || exit 1
OWNER_SECTION=$(jq -nr --arg kind "$INPUT_OWNER_KIND" \
  '{provider:"providers",vm:"vms",cluster:"clusters",service:"services",deployment:"deployments"}[$kind] // empty')
test -n "$OWNER_SECTION"
yq -o=json '.' "$VALUES" | jq -e --arg section "$OWNER_SECTION" \
  --arg id "$INPUT_OWNER_ID" '.[$section] | has($id)' >/dev/null
case "$INPUT_FILE" in "$WORK_DIR"/*) ;; *) exit 1 ;; esac
case "/${INPUT_FILE#"$WORK_DIR"/}/" in */../*|*/./*|*//*) exit 1 ;; esac
case "$INPUT_ENTRY" in /*|*/|*.gpg|'') exit 1 ;; esac
case "/$INPUT_ENTRY/" in */../*|*/./*|*//*) exit 1 ;; esac
test ! -L "$INPUT_FILE"
if [ -e "$INPUT_FILE" ]; then test -f "$INPUT_FILE"; fi
PARENT=$(dirname "$INPUT_FILE")
while [ "$PARENT" != "$WORK_DIR" ]; do
  test "$PARENT" != / && test ! -L "$PARENT" || exit 1
  PARENT=$(dirname "$PARENT")
done
STORE=$(yq -er '.credentials.passStore' "$VALUES")
test "$PASSWORD_STORE_DIR" = "$(dirname "$WORK_DIR")/$STORE"
test -d "$PASSWORD_STORE_DIR" && test ! -L "$PASSWORD_STORE_DIR" || exit 1
PARENT=$(dirname "$PASSWORD_STORE_DIR/$INPUT_ENTRY")
while [ "$PARENT" != "$PASSWORD_STORE_DIR" ]; do
  test "$PARENT" != / && test ! -L "$PARENT" || exit 1
  PARENT=$(dirname "$PARENT")
done
export INPUT_ID INPUT_BINDING
INPUT_BINDING=$(jq -nc --arg kind "$INPUT_OWNER_KIND" --arg id "$INPUT_OWNER_ID" \
  --arg purpose "$INPUT_PURPOSE" --arg entry "$INPUT_ENTRY" \
  --arg file "${INPUT_FILE#"$WORK_DIR"/}" \
  '{owner:{kind:$kind,id:$id},purpose:$purpose,credential:{passEntry:$entry},destination:{file:$file}}')
# Preserve matching retained bindings (including consumers); stop on conflicts.
yq -o=json '.' "$VALUES" | jq -e --arg id "$INPUT_ID" --argjson binding "$INPUT_BINDING" '
  .protectedInputs[$id] | . == null or ({owner,purpose,credential,destination} == $binding)' >/dev/null
if ! INPUT="$INPUT_ID" yq -e '.protectedInputs | has(strenv(INPUT))' "$VALUES" >/dev/null; then
  yq -i '.protectedInputs[strenv(INPUT_ID)] = env(INPUT_BINDING)' "$VALUES"
fi
unset INPUT_BINDING
```

Run the [validator](../README.md#validate-an-installation-record); invalid owners, paths or references block retention/use. Add `consumers` only for actual additional users. Repeat for the package's required inputs, not every file in a directory.

### Generate a genuinely new secret

Only for a new credential, after declaring and validating its binding above. Recovered history always uses its retained encryption key. Read the selected entry from the binding, not a directory convention. `SECRET_FORMAT` defaults to `hex` (64 lowercase hex characters); callers requiring unpadded base64url select `base64url` (43 characters). Both encode exactly 32 random bytes, without a plaintext file or trailing newline:

```bash
set +x
set -euo pipefail
ENTRY=$(INPUT="$INPUT_ID" yq -er '.protectedInputs[strenv(INPUT)].credential.passEntry' "$VALUES")
STORE=$(yq -er '.credentials.passStore' "$VALUES")
test "$PASSWORD_STORE_DIR" = "$(dirname "$WORK_DIR")/$STORE"
test ! -e "$PASSWORD_STORE_DIR/$ENTRY.gpg" && test ! -L "$PASSWORD_STORE_DIR/$ENTRY.gpg" || exit 1
# Check explicitly: native pass may accept overwrite prompts on piped input.
(
  unset NEW_SECRET
  case "${SECRET_FORMAT:-hex}" in
    hex)
      NEW_SECRET=$(openssl rand -hex 32) || exit 1
      [[ "$NEW_SECRET" =~ ^[0-9a-f]{64}$ ]] || exit 1
      ;;
    base64url)
      NEW_SECRET=$(openssl rand -base64 32 | tr '+/' '-_' | tr -d '=\n') || exit 1
      [[ "$NEW_SECRET" =~ ^[A-Za-z0-9_-]{43}$ ]] || exit 1
      ;;
    *) exit 1 ;;
  esac
  trap 'unset NEW_SECRET' EXIT
  printf '%s' "$NEW_SECRET" | pass insert --multiline "$ENTRY" > /dev/null
  pass show "$ENTRY" | cmp -s <(printf '%s' "$NEW_SECRET") -
)
```

Failed generation or decryption blocks use. Retain the encrypted entry and binding before [retrieving the selected input](#retrieve-protected-inputs) into its declared working file. Do not retry by overwriting an existing entry; retrieve it or resolve the conflicting selection. Do not generate deterministic usernames, certificates or externally supplied values.

### Retain a supplied secret

Use the already declared and validated `INPUT_ID` binding for a value returned by a native provider command, such as Keycloak's actual OIDC client secret. The calling package preselects the same six `INPUT_*` binding variables, skips the generic selection prompts, and binds before fetching. With tracing disabled, **unset `INPUT_VALUE` before assignment** to remove any inherited export attribute, then assign the provider result to the unexported shell variable. Do not generate a substitute, export the value, pass it as an external command argument, print it or require a persistent plaintext staging file. Shell variables cannot retain NUL bytes; command substitution strips trailing newlines, so the provider's extraction command must return the credential string, not an arbitrary binary file.

After the caller sets `INPUT_VALUE`, run:

```bash
set +x
set -euo pipefail
test "${INPUT_VALUE+x}" = x && test -n "$INPUT_VALUE"
export -n INPUT_VALUE
ENTRY=$(INPUT="$INPUT_ID" yq -er '.protectedInputs[strenv(INPUT)].credential.passEntry' "$VALUES")
STORE=$(yq -er '.credentials.passStore' "$VALUES")
test "$PASSWORD_STORE_DIR" = "$(dirname "$WORK_DIR")/$STORE"
test ! -L "$PASSWORD_STORE_DIR/$ENTRY.gpg"
if [ -e "$PASSWORD_STORE_DIR/$ENTRY.gpg" ]; then
  # Existing custody must match; failed decryption or mismatch never rotates it.
  pass show "$ENTRY" | cmp -s <(printf '%s' "$INPUT_VALUE") -
else
  printf '%s' "$INPUT_VALUE" | pass insert --multiline "$ENTRY" > /dev/null
  pass show "$ENTRY" | cmp -s <(printf '%s' "$INPUT_VALUE") -
fi
unset INPUT_VALUE
```

Unset `INPUT_VALUE` after a failed attempt too, before resolving the failure. Only successful exact readback permits [retrieval](#retrieve-protected-inputs) into the consumer's declared runtime working file. File import below and standalone operation without `pass` remain separate supported paths.

### Import an existing protected file

For a file-destination binding whose protected working file already exists:

```bash
set +x
set -euo pipefail
test -n "$INPUT_ID"
ENTRY=$(INPUT="$INPUT_ID" yq -er '.protectedInputs[strenv(INPUT)].credential.passEntry' "$VALUES")
RELATIVE_FILE=$(INPUT="$INPUT_ID" yq -er '.protectedInputs[strenv(INPUT)].destination.file' "$VALUES")
STORE=$(yq -er '.credentials.passStore' "$VALUES")
test "$PASSWORD_STORE_DIR" = "$(dirname "$WORK_DIR")/$STORE"
FILE="$WORK_DIR/$RELATIVE_FILE"
test -f "$FILE" && test ! -L "$FILE" || exit 1
PARENT=$(dirname "$FILE")
while [ "$PARENT" != "$WORK_DIR" ]; do
  test "$PARENT" != / && test ! -L "$PARENT" || exit 1
  PARENT=$(dirname "$PARENT")
done
test ! -L "$PASSWORD_STORE_DIR/$ENTRY.gpg"
if [ -e "$PASSWORD_STORE_DIR/$ENTRY.gpg" ]; then
  # Failed decryption or differing bytes stops retention; never overwrite/rotate.
  pass show "$ENTRY" | cmp -s "$FILE" -
else
  pass insert --multiline "$ENTRY" < "$FILE"
  pass show "$ENTRY" | cmp -s "$FILE" -
fi
```

For environment-only inputs, pipe the native producer into `pass insert --multiline` and compare against the source silently. Remove unneeded plaintext only after comparison and the custody decision; retention neither rotates credentials nor authorizes publication.

## Retrieve protected inputs

Select the package operation's complete required set of named `protectedInputs` from `installation.yaml`. Missing bindings block use; an empty selection or pass-directory listing cannot establish completeness. Provider/cluster credentials stay at their canonical owners.

Run the [read-only validator](../README.md#validate-an-installation-record) for references and safe destinations; it cannot establish package input completeness. Use the [prepared keyring and selected store](operator-workstation.md#select-the-operating-identity); never print decrypted values to terminal, logs or Git. Check all required names before retrieving any:

```bash
set +x
set -euo pipefail
if ! declare -p REQUIRED_INPUTS >/dev/null 2>&1; then
  REQUIRED_INPUTS=(keycloak-admin-username keycloak-admin-password)
fi
test "${#REQUIRED_INPUTS[@]}" -gt 0
for INPUT in "${REQUIRED_INPUTS[@]}"; do
  export INPUT
  yq -e '.protectedInputs[strenv(INPUT)] |
    select(.owner != null) | select(.purpose != null) | select(.credential != null)' "$VALUES" >/dev/null || exit 1
done
```

To find candidate names, match the owner/consumer and compare with the package's required set before selecting:

```bash
export INPUT_OWNER_KIND=service INPUT_OWNER_ID=keycloak
yq -o=json '.protectedInputs' "$VALUES" |
  jq -r --arg kind "$INPUT_OWNER_KIND" --arg id "$INPUT_OWNER_ID" '
    to_entries[] | select(.value.owner == {kind:$kind,id:$id} or
      any(.value.consumers[]?; .kind == $kind and .id == $id)) | .key'
```

For each required file binding, select its name as `INPUT` and read its recorded source and destination:

```bash
set -euo pipefail
export INPUT="${INPUT:-keycloak-admin-password}"
ENTRY=$(yq -er '.protectedInputs[strenv(INPUT)].credential.passEntry' "$VALUES")
RELATIVE_FILE=$(yq -er '.protectedInputs[strenv(INPUT)].destination.file' "$VALUES")
case "${RELATIVE_FILE,,}" in ssh.config|ssh.config/*|known_hosts|known_hosts/*) exit 1 ;; esac
STORE=$(yq -er '.credentials.passStore' "$VALUES")
test "$PASSWORD_STORE_DIR" = "$(dirname "$WORK_DIR")/$STORE"
FILE="$WORK_DIR/$RELATIVE_FILE"
# Refuse symlink traversal, including existing parent components.
PARENT=$(dirname "$FILE")
while [ "$PARENT" != "$WORK_DIR" ]; do
  test "$PARENT" != / && test ! -L "$PARENT" || exit 1
  PARENT=$(dirname "$PARENT")
done
```

Run this Bash block. It verifies and reuses an existing regular file only when it matches the retained bytes, refuses directories/symlinks and publishes only a completed decryption for a missing working file:

```bash
(
  set +x
  set -euo pipefail
  umask 077
  test -n "$PASSWORD_STORE_DIR" && test -d "$PASSWORD_STORE_DIR" || exit 1
  test -n "$ENTRY" && test -n "$FILE" || exit 1
  test ! -L "$FILE" || exit 1
  if [ -e "$FILE" ]; then
    test -f "$FILE" || exit 1
    PASSWORD_STORE_DIR="$PASSWORD_STORE_DIR" pass show "$ENTRY" | cmp -s "$FILE" - || exit 1
    exit 0
  fi
  mkdir -p "$(dirname "$FILE")" || exit 1
  TEMP_FILE=$(mktemp "$FILE.partial.XXXXXX") || exit 1
  trap 'rm -f "$TEMP_FILE"' EXIT
  PASSWORD_STORE_DIR="$PASSWORD_STORE_DIR" pass show "$ENTRY" > "$TEMP_FILE" || exit 1
  ln "$TEMP_FILE" "$FILE" || exit 1
)
```

Repeat only for the selected required file bindings. For an environment binding, read the destination and decrypt into that variable without displaying it:

```bash
set +x
set -euo pipefail
export INPUT=dns-administration
ENTRY=$(yq -er '.protectedInputs[strenv(INPUT)].credential.passEntry' "$VALUES")
DESTINATION=$(yq -er '.protectedInputs[strenv(INPUT)].destination.environment' "$VALUES")
STORE=$(yq -er '.credentials.passStore' "$VALUES")
test "$PASSWORD_STORE_DIR" = "$(dirname "$WORK_DIR")/$STORE"
SECRET_VALUE=$(PASSWORD_STORE_DIR="$PASSWORD_STORE_DIR" pass show "$ENTRY") || exit 1
printf -v "$DESTINATION" '%s' "$SECRET_VALUE"
export "$DESTINATION"
unset SECRET_VALUE
```

Unset the destination variable after use. Bindings without destinations are administrator/recovery inputs consumed through their owning interface, not guessed working files. For file/environment credential references or standalone operation, obtain the package's declared protected inputs from their custodian rather than assuming `pass`.

Continue only on success. Failed decryption leaves no partial target; differing existing copies need an explicit replacement/disposal decision. Verify required files through the package without printing them; leaving direnv does not delete them.

In [public-profile mode](#optional-pass-backed-public-profiles), Kubernetes invokes `pass` directly: do not decrypt ExecCredential entries into kubeconfig files. Base derives public CA trust files without secret retrieval; [native SSH setup](operator-workstation.md#native-installation-ssh) selects root `ssh.config` and preserves root `known_hosts`. Exclude both from installation Git.

## Retrieve installation repositories

Handover supplies sources, branches, full expected revisions, approved recipient identities and required input references; do not infer them from forge namespaces or default branches. Retrieve one sibling pair through the local or optional remote path below, then [verify it](#verify-the-operational-checkout) before activation. Retrieval authorizes neither provisioning nor remote writes.

### Retrieve local repositories

Select the supplied absolute `INSTALLATION_SOURCE`/`SECRETS_SOURCE`, explicit `INSTALLATION_BRANCH`/`SECRETS_BRANCH`, and an absent absolute destination `WORK_DIR`. Sources need complete committed inputs, not remotes or `repositoryLocations`. When preparing a local handover, capture source revisions and recipients before retrieval:

```bash
set -euo pipefail
EXPECTED_INSTALLATION_REVISION=$(git -C "$INSTALLATION_SOURCE" rev-parse "${INSTALLATION_BRANCH}^{commit}")
EXPECTED_SECRETS_REVISION=$(git -C "$SECRETS_SOURCE" rev-parse "${SECRETS_BRANCH}^{commit}")
APPROVED_RECIPIENTS_FILE="$SECRETS_SOURCE/.gpg-id"
```

#### Local operational checkout

Clone independent Git objects, remove clone-created remotes and derive the sibling store name from the copied inventory:

```bash
[[ "$WORK_DIR" = /* && "$INSTALLATION_SOURCE" = /* && "$SECRETS_SOURCE" = /* ]] &&
test ! -e "$WORK_DIR" && test ! -L "$WORK_DIR" &&
git clone --no-local --branch "$INSTALLATION_BRANCH" --single-branch "$INSTALLATION_SOURCE" "$WORK_DIR" &&
git -C "$WORK_DIR" remote remove origin &&
STORE_NAME=$(yq -er '.credentials.passStore | select(. != "")' "$WORK_DIR/installation.yaml") &&
[[ "$STORE_NAME" =~ ^[A-Za-z0-9][A-Za-z0-9._-]*$ ]] &&
PASSWORD_STORE_DIR="$(dirname "$WORK_DIR")/$STORE_NAME" &&
test ! -e "$PASSWORD_STORE_DIR" && test ! -L "$PASSWORD_STORE_DIR" &&
git clone --no-local --branch "$SECRETS_BRANCH" --single-branch "$SECRETS_SOURCE" "$PASSWORD_STORE_DIR" &&
git -C "$PASSWORD_STORE_DIR" remote remove origin &&
export PASSWORD_STORE_DIR
```

After both copies succeed, [verify the operational checkout](#verify-the-operational-checkout). Preserve successful copies if a later step fails.

### Retrieve remote repositories

For optional remote retrieval, handover supplies the authorized `INSTALLATION_REMOTE` and `INSTALLATION_BRANCH`; inventory must retain matching `repositoryLocations.installation` and `repositoryLocations.secrets`, each with an exact `url` and `branch`. Authenticate with your own authorized Git identity. A mismatched location, unavailable selected remote or missing branch stops this path; do not substitute another source.

#### Remote operational checkout

Select an absent absolute `WORK_DIR`. Use the supplied installation remote/branch and derive the sibling store and its remote/branch from the retrieved inventory:

```bash
[[ "$WORK_DIR" = /* ]] &&
test ! -e "$WORK_DIR" && test ! -L "$WORK_DIR" &&
git clone --branch "$INSTALLATION_BRANCH" --single-branch "$INSTALLATION_REMOTE" "$WORK_DIR" &&
test "$(yq -er '.repositoryLocations.installation.url' "$WORK_DIR/installation.yaml")" = "$INSTALLATION_REMOTE" &&
test "$(yq -er '.repositoryLocations.installation.branch' "$WORK_DIR/installation.yaml")" = "$INSTALLATION_BRANCH" &&
SECRETS_REMOTE=$(yq -er '.repositoryLocations.secrets.url' "$WORK_DIR/installation.yaml") &&
SECRETS_BRANCH=$(yq -er '.repositoryLocations.secrets.branch' "$WORK_DIR/installation.yaml") &&
STORE_NAME=$(yq -er '.credentials.passStore | select(. != "")' "$WORK_DIR/installation.yaml") &&
[[ "$STORE_NAME" =~ ^[A-Za-z0-9][A-Za-z0-9._-]*$ ]] &&
PASSWORD_STORE_DIR="$(dirname "$WORK_DIR")/$STORE_NAME" &&
test ! -e "$PASSWORD_STORE_DIR" && test ! -L "$PASSWORD_STORE_DIR" &&
git clone --branch "$SECRETS_BRANCH" --single-branch "$SECRETS_REMOTE" "$PASSWORD_STORE_DIR" &&
export PASSWORD_STORE_DIR
```

After both clones succeed, [verify the operational checkout](#verify-the-operational-checkout). Preserve successful copies on failure. Neither path overwrites or adopts existing destinations; same-host clones or remotes do not protect against losing that host.

### Verify the operational checkout

Keep this `WORK_DIR` and exported `PASSWORD_STORE_DIR`. Set the handover's full `EXPECTED_INSTALLATION_REVISION`, `EXPECTED_SECRETS_REVISION` and public `APPROVED_RECIPIENTS_FILE`, or use the local source values captured above. Use your prepared `GNUPGHOME`; do not activate the loader until revisions, recipients and required decryption have passed:

```bash
set +x
set -euo pipefail
export VALUES="$WORK_DIR/installation.yaml"
test "$(git -C "$WORK_DIR" rev-parse HEAD)" = "$EXPECTED_INSTALLATION_REVISION"
test "$(git -C "$PASSWORD_STORE_DIR" rev-parse HEAD)" = "$EXPECTED_SECRETS_REVISION"
cmp -- "$APPROVED_RECIPIENTS_FILE" "$PASSWORD_STORE_DIR/.gpg-id"
```

Set `ENTRY` from each credential reference required for the intended operation and decrypt from this operational store without printing it:

```bash
set +x
set -euo pipefail
PASSWORD_STORE_DIR="$PASSWORD_STORE_DIR" pass show "$ENTRY" >/dev/null
```

Verify each backed-up service's recovery reachability through its package's backup procedure before relying on restore: with this checkout's credentials, its backup repository is reachable and the expected latest complete point is present. Unreachable or missing backup history does not block unrelated daily access, but it MUST block relying on [restore on startup](application-contract.md#how-the-application-starts) or a planned replacement until resolved; record the observed point, or the confirmed absence of a configured store, with the handover.

Review the root loader and inventory access bindings, then approve this same checkout:

```bash
cd "$WORK_DIR"
cat .envrc
direnv allow
```

At the next prompt, follow [daily operation](operator-workstation.md#daily-operation) for actual node/workload checks, [work with the service](operator-workstation.md#work-with-a-service) for agreed service acceptance and use [protected-input retrieval](#retrieve-protected-inputs) where native files are required. If context files were not retained, use Base's [local reconstruction](https://github.com/bartlapp/base-k3s/blob/main/README.md#reconstruct-direnv-context-files), not provisioning.

## Change an operator's access

Obtain authorization for the exact grant or revocation and its installation/store scope first. Git repository permissions, GPG recipients and live service identities are separate grants; changing one does not change the others. Keep the remaining operator's independently usable private key and recovery access in their own custody. Before changing recipients, select the intended `PASSWORD_STORE_DIR` and `GNUPGHOME` and decrypt a required retained `ENTRY` without printing it:

```bash
pass show "$ENTRY" >/dev/null
```

For a newly accepted recipient key or a changed fingerprint, complete [operating-identity setup](operator-workstation.md#select-the-operating-identity) first. Reuse an unchanged key already verified in this keyring. Set `RECIPIENT_FILE="$PASSWORD_STORE_DIR/.gpg-id"` and edit only approved additions/revocations, preserving all other full recipient fingerprints. At least one remaining recipient must have demonstrated usable private-key access.

On the selected store's authorized work branch, re-encrypt through native `pass`; it may create local Git commits:

```bash
RECIPIENTS=($(cat "$RECIPIENT_FILE"))
test "${#RECIPIENTS[@]}" -gt 0 && pass init "${RECIPIENTS[@]}"
```

Continue only after re-encryption succeeds. If the store has nested `.gpg-id` files, review their separate grants too: they override the root recipients. For an approved nested change, read that scope's recipient file into the array and use `pass init --path "$PASS_SCOPE" "${RECIPIENTS[@]}"`, with `PASS_SCOPE` the store-relative directory. Do not silently replace separate scoped grants with the root grant.

Verify the remaining operator can still decrypt required entries and retain the changed encrypted store through its established authorized repository procedure. For an actual operator transfer, grant Git access separately and have the successor perform [independent retrieval](#retrieve-installation-repositories), decryption with their own keyring and the selected package's useful acceptance before revoking outgoing access.

Removing a GPG recipient or Git grant cannot revoke plaintext or old encrypted history already received. Revoke outgoing live identities and rotate affected credentials/keys through their owning procedures as authorized; account for retained clones, backups and running clients. Preserve decryption keys needed by retained backup history.
