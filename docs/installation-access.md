# Installation access

Prepare or transfer an installation's access and retained inputs when needed. For a prepared workstation, start with the [Operator manual](operator-workstation.md); package READMEs own service operation.

## Working files and context

Use the retained absolute `WORK_DIR`; the loader derives `VALUES="$WORK_DIR/installation.yaml"`. Base's [new-installation procedure](https://github.com/bartlapp/base-k3s/blob/main/README.md#create-a-new-installation) owns initial directory/record creation.

Retain the record and reviewed root/cluster/deployment selectors, plus `base/.envrc` for machine administration. Base owns [missing-selector reconstruction](https://github.com/bartlapp/base-k3s/blob/main/README.md#reconstruct-working-selectors), [loader behavior](https://github.com/bartlapp/base-k3s/blob/main/README.md#selection-reload-and-failures) and [native SSH derivation](https://github.com/bartlapp/base-k3s/blob/main/README.md#native-ssh-and-public-trust). Rendered connections, native access files and `packages/<package>/<version>` caches are disposable working copies; keep plaintext credentials and generated files out of installation Git.

### Retain local repositories

For the local Git/pass operating route, retain the installation as a local Git repository and its encrypted `pass` store as a separate sibling Git repository selected by `credentials.passStore`. Both must exist before provisioning; neither needs an `origin`, another Git remote or `repositoryLocations`. Other operators may use the independently supplied-input paths documented here and in the packages.

Review and commit the required nonsecret installation configuration and encrypted inputs locally before relying on them. Native `pass` operations may already commit store changes; verify both repositories contain the intended committed inputs, without plaintext credentials, private keys or disposable working files. Reconcile and commit new resource observations as the owning procedure records them. A local commit is not an upload: publishing or synchronizing either repository is a separate authorized operation and may be arranged later.

Use [fresh local retrieval](#retrieve-local-repositories) to check retained commits and decryption. Custody and backup must independently satisfy the installation's agreed failure and data-loss boundary; a second directory or Git history on the same host is not an independent backup. No particular remote service or backup destination follows from this local operating route.

### Optional pass-backed public profiles

Use Base's [Enable public Kubernetes profiles](https://github.com/bartlapp/base-k3s/blob/main/README.md#enable-public-kubernetes-profiles) once to retain public cluster access and encrypted authentication, then follow [daily operation](operator-workstation.md#daily-operation). Review the recorded server, CA and credential references before approval: they determine where credentials are sent. Base owns the access schema, generated files, authentication binding and failure behavior.

This mode is optional. The [supplied-kubeconfig path](#use-supplied-cluster-access) remains independent of `pass`.

## Use supplied cluster access

Prepare access to a compatible existing cluster without provisioning or adopting its infrastructure. Obtain the administrator's native kubeconfig and [Base loader](https://github.com/bartlapp/base-k3s/blob/main/README.md#get-the-base-recipe), stopping once `BASE_REPO` is set. The administrator owns runtime, storage, ingress/TLS, capacity and installation permissions; Kubernetes access grants no provider authority.

In direnv-hooked Bash, select the installation directory, cluster key and supplied access file:

```bash
export WORK_DIR="$HOME/bartl/acme/acme-installation"
export TARGET_CLUSTER=cluster-1
export SUPPLIED_KUBECONFIG=/protected/supplied-kubeconfig
```

### Register a supplied cluster

For an existing complete cluster/context record, skip to [native access preparation](#prepare-supplied-native-access). The registration below adds a new entry only:

For a new installation only, select its customer/installation identities and authorized DNS suffix and create the initial record. For an existing installation, keep its record and skip this block:

```bash
set -euo pipefail
umask 077
export CUSTOMER_ID=acme
export INSTALLATION_ID="$CUSTOMER_ID"
export BASE_DOMAIN=lab.example.org
mkdir -p "$WORK_DIR"
test ! -e "$WORK_DIR/installation.yaml"
yq -n '
  .schemaVersion = 1 |
  .customer = strenv(CUSTOMER_ID) |
  .installation = strenv(INSTALLATION_ID) |
  .dns.root = strenv(BASE_DOMAIN)
' > "$WORK_DIR/installation.yaml"
```

Inspect the supplied contexts, then choose one once. Native kubectl reads the selected context, endpoint and public trust; no VM topology, distribution or cloud-provider metadata is inferred. This registration path supports public CA trust with a token or certificate/key. Unsupported authentication, impersonation, proxy and TLS overrides stop before changing the record. Request supported access from the administrator instead:

```bash
kubectl --kubeconfig "$SUPPLIED_KUBECONFIG" config get-contexts
export SUPPLIED_CONTEXT=administrator-context
```

```bash
set -euo pipefail
export VALUES="$WORK_DIR/installation.yaml"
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

Only access is recorded; derived context names avoid collisions between supplied `default` contexts. The original access and unrelated inventory entries remain unchanged. Run the [installation validator](../README.md#validate-an-installation-record), then continue below.

### Prepare supplied native access

For an installation not yet prepared on this workstation, copy the loader once. If its retained `.envrc` is already present, keep it instead:

```bash
cp "$BASE_REPO/installation.envrc" "$WORK_DIR/.envrc"
```

Review and approve the installation context:

```bash
cd "$WORK_DIR"
cat .envrc
direnv allow
```

At the next prompt, create the selector and flatten the selected context into a protected working copy, embedding referenced certificates/keys. Registration retains `SUPPLIED_CONTEXT`; otherwise the source already uses its recorded name. Existing selectors/access copies are refused:

```bash
set -euo pipefail
umask 077
export CLUSTER_ID="$TARGET_CLUSTER"
KUBE_CONTEXT=$(yq -er '.clusters[strenv(CLUSTER_ID)].kubeconfig.context' "$VALUES")
test ! -e "$WORK_DIR/clusters/$TARGET_CLUSTER/.envrc"
test ! -e "$WORK_DIR/clusters/$TARGET_CLUSTER/base/kubeconfig"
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

For prepared native access, enter its cluster directory and run these checks without repeating preparation. For retained pass-backed access use [daily operation](operator-workstation.md#daily-operation), not a recreated plaintext kubeconfig. Continue with package prerequisites, including preservation of real client addresses for source-IP allowlists. Provisioning/networking/removal remain with the external administrator.

For local two-repository handover, use the [prepared sibling store/keyring](operator-workstation.md#select-the-operating-identity) and Base's [native-access retention](https://github.com/bartlapp/base-k3s/blob/main/README.md#retain-first-or-existing-native-access) with `SOURCE_KUBECONFIG="$CLUSTER_WORK_DIR/kubeconfig"`. Verify daily access before removing that disposable plaintext copy and [retaining both repositories](#retain-local-repositories). Unsupported authentication requires administrator-supplied supported access, not a provider operation.

For standalone operation, independently retain the supplied record, reviewed selectors and protected native kubeconfig without Git/`pass`. Keep that kubeconfig until a supported replacement path is retained and verified.

## Retain a protected input

Run the package's input-preparation procedure, stopping before resource changes use those inputs. Record and retain each required file below before continuing. Provider/cluster credentials stay at their canonical owners; public CA bundles belong in `certificateAuthorities`.

In the installation's direnv-hooked Bash, choose the binding, existing owner, purpose, pass entry and existing file:

```bash
set +x
set -euo pipefail
read -r -p 'Binding ID: ' INPUT_ID
read -r -p 'Owner kind (provider, vm, cluster, service, deployment): ' INPUT_OWNER_KIND
read -r -p 'Existing owner ID: ' INPUT_OWNER_ID
read -r -p 'Purpose: ' INPUT_PURPOSE
read -r -p 'Pass entry (without .gpg): ' INPUT_ENTRY
read -r -p 'Existing protected file (absolute path): ' INPUT_FILE
test -n "$INPUT_ID" && test -n "$INPUT_PURPOSE" && test -n "$INPUT_ENTRY" || exit 1
OWNER_SECTION=$(jq -nr --arg kind "$INPUT_OWNER_KIND" \
  '{provider:"providers",vm:"vms",cluster:"clusters",service:"services",deployment:"deployments"}[$kind] // empty')
test -n "$OWNER_SECTION"
yq -o=json '.' "$VALUES" | jq -e --arg section "$OWNER_SECTION" \
  --arg id "$INPUT_OWNER_ID" '.[$section] | has($id)' >/dev/null
case "$INPUT_FILE" in "$WORK_DIR"/*) ;; *) exit 1 ;; esac
test -f "$INPUT_FILE" && test ! -L "$INPUT_FILE" || exit 1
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

For environment-only inputs, use the native producer's pipe into `pass insert --multiline` and compare against the source silently. Confirm approved recipients and usable decryption first. Remove unneeded plaintext only after comparison and the custody decision; retention neither rotates credentials nor authorizes publication.

## Retrieve protected inputs

Select the package operation's complete required set of named `protectedInputs` from `installation.yaml`, not a pass prefix or guessed package path. Missing bindings block use; an empty selection does not prove completeness. Provider/cluster credentials stay at their canonical owners.

Run the [read-only validator](../README.md#validate-an-installation-record) for references and safe destinations; it cannot establish package input completeness. Use the [prepared keyring and selected store](operator-workstation.md#select-the-operating-identity); never print decrypted values to terminal, logs or Git. Choose required names once and check all before retrieving any:

```bash
set +x
set -euo pipefail
REQUIRED_INPUTS=(keycloak-admin-username keycloak-admin-password)
test "${#REQUIRED_INPUTS[@]}" -gt 0
for INPUT in "${REQUIRED_INPUTS[@]}"; do
  export INPUT
  yq -e '.protectedInputs[strenv(INPUT)] |
    select(.owner != null) | select(.purpose != null) | select(.credential != null)' "$VALUES" >/dev/null || exit 1
done
```

To find candidate names for an owner/consumer, use its explicit reference and compare with the package's required set; this does not authorize retrieving all candidates:

```bash
export INPUT_OWNER_KIND=service INPUT_OWNER_ID=keycloak
yq -o=json '.protectedInputs' "$VALUES" |
  jq -r --arg kind "$INPUT_OWNER_KIND" --arg id "$INPUT_OWNER_ID" '
    to_entries[] | select(.value.owner == {kind:$kind,id:$id} or
      any(.value.consumers[]?; .kind == $kind and .id == $id)) | .key'
```

For each required file binding, select its name as `INPUT`. Read its explicit source and destination; neither may be inferred:

```bash
set -euo pipefail
export INPUT=keycloak-admin-password
ENTRY=$(yq -er '.protectedInputs[strenv(INPUT)].credential.passEntry' "$VALUES")
RELATIVE_FILE=$(yq -er '.protectedInputs[strenv(INPUT)].destination.file' "$VALUES")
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

Run this Bash block; it refuses an existing file, directory or symlink and publishes only a completed decryption:

```bash
(
  set +x
  umask 077
  test -n "$PASSWORD_STORE_DIR" && test -d "$PASSWORD_STORE_DIR" || exit 1
  test -n "$ENTRY" && test -n "$FILE" || exit 1
  test ! -e "$FILE" && test ! -L "$FILE" || exit 1
  mkdir -p "$(dirname "$FILE")" || exit 1
  TEMP_FILE=$(mktemp "$FILE.partial.XXXXXX") || exit 1
  trap 'rm -f "$TEMP_FILE"' EXIT
  PASSWORD_STORE_DIR="$PASSWORD_STORE_DIR" pass show "$ENTRY" > "$TEMP_FILE" || exit 1
  ln "$TEMP_FILE" "$FILE" || exit 1
)
```

Repeat the file block only for the operation's explicitly required named bindings. Do not enumerate a pass directory: that could retrieve unrelated inputs and cannot establish completeness. For an environment binding, read the destination and decrypt into that variable without displaying it:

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

Continue only on success. Failed decryption leaves no partial target; existing copies need an explicit replacement/disposal decision. Verify required files through the package without printing them; leaving direnv does not delete them.

In [public-profile mode](#optional-pass-backed-public-profiles), Kubernetes invokes `pass` directly: do not decrypt ExecCredential entries into kubeconfig files. Base derives public CA trust files without secret retrieval; SSH uses ordinary known_hosts through [native setup](operator-workstation.md#native-installation-ssh).

## Retrieve installation repositories

Choose [local retrieval](#retrieve-local-repositories) or explicitly authorized [remote retrieval](#retrieve-remote-repositories). Handover supplies sources, branches, full expected revisions, approved recipient identities and required input references; do not infer them from forge namespaces or default branches.

Retrieve one sibling pair and [verify it](#verify-the-operational-checkout) before activation. Cloning and checking retained bytes never authorizes provisioning or remote writes.

### Retrieve local repositories

Select the supplied absolute `INSTALLATION_SOURCE`/`SECRETS_SOURCE`, explicit `INSTALLATION_BRANCH`/`SECRETS_BRANCH`, and an absent absolute destination `WORK_DIR`. Sources need complete committed inputs, not `origin` or `repositoryLocations`. For checking newly retained changes (rather than a handover's supplied expectations), save exact source refs before retrieving:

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

Continue only after both copies succeed, then [verify this operational checkout](#verify-the-operational-checkout). Existing destinations are not overwritten or adopted; preserve successful copies if a later step fails.

### Retrieve remote repositories

Remote retrieval and synchronization are optional. If selected, handover supplies the authorized `INSTALLATION_REMOTE` and `INSTALLATION_BRANCH`; inventory must retain matching `repositoryLocations.installation` and `repositoryLocations.secrets`, each with an exact `url` and `branch`. Authenticate with your own authorized Git identity. A mismatched location, unavailable selected remote or missing branch stops this path; do not silently substitute a local repository or another remote.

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

Continue only after both clones succeed, then [verify this checkout](#verify-the-operational-checkout). Preserve successful copies on failure; never overwrite or adopt existing destinations. Same-host clones or remotes do not establish protection against losing that host.

### Verify the operational checkout

Keep this `WORK_DIR` and exported `PASSWORD_STORE_DIR`. Set the handover's full `EXPECTED_INSTALLATION_REVISION`, `EXPECTED_SECRETS_REVISION` and public `APPROVED_RECIPIENTS_FILE`. For newly retained local inputs use the exact source commits and recipient file instead. Use your prepared `GNUPGHOME`; do not activate the loader yet:

```bash
set +x
set -euo pipefail
export VALUES="$WORK_DIR/installation.yaml"
test "$(git -C "$WORK_DIR" rev-parse HEAD)" = "$EXPECTED_INSTALLATION_REVISION"
test "$(git -C "$PASSWORD_STORE_DIR" rev-parse HEAD)" = "$EXPECTED_SECRETS_REVISION"
cmp -- "$APPROVED_RECIPIENTS_FILE" "$PASSWORD_STORE_DIR/.gpg-id"
```

Set `ENTRY` from a required retained credential reference and decrypt from this same operational store without printing it. Repeat for every input needed for the intended operation; do not infer completeness from a single entry or directory listing:

```bash
set +x
set -euo pipefail
PASSWORD_STORE_DIR="$PASSWORD_STORE_DIR" pass show "$ENTRY" >/dev/null
```

Review the root loader and inventory access bindings, then approve this same checkout:

```bash
cd "$WORK_DIR"
cat .envrc
direnv allow
```

At the next prompt, follow [daily operation](operator-workstation.md#daily-operation) for actual node/workload checks, [find the selected package procedure](operator-workstation.md#find-a-package-procedure) for agreed service acceptance and use [protected-input retrieval](#retrieve-protected-inputs) where native files are required. If selectors were not retained, use Base's [local reconstruction](https://github.com/bartlapp/base-k3s/blob/main/README.md#reconstruct-working-selectors), not provisioning.

## Change an operator's access

Obtain authorization for the exact grant or revocation and its installation/store scope first. Git repository permissions, GPG recipients and live service identities are separate grants; changing one does not change the others. Keep the remaining operator's independently usable private key and recovery access in their own custody. Before changing recipients, select the intended `PASSWORD_STORE_DIR` and `GNUPGHOME` and decrypt a required retained `ENTRY` without printing it:

```bash
pass show "$ENTRY" >/dev/null
```

For a new recipient, obtain their public key through the agreed channel, set `RECIPIENT_PUBLIC_KEY_FILE` to that file and import it into your selected keyring:

```bash
gpg --import "$RECIPIENT_PUBLIC_KEY_FILE"
```

Verify the full fingerprint against an independently confirmed identity. Never transfer a private key. Select `RECIPIENT_FILE="$PASSWORD_STORE_DIR/.gpg-id"` and edit that file to add only approved full recipient fingerprints or remove only explicitly revoked ones, preserving all other recipients. Use [recipient-identity verification](operator-workstation.md#verify-recipient-identities) for newly supplied keys. At least one remaining recipient must have demonstrated usable private-key access.

On the selected store's authorized work branch, re-encrypt through native `pass`; it may create local Git commits:

```bash
RECIPIENTS=($(cat "$RECIPIENT_FILE"))
test "${#RECIPIENTS[@]}" -gt 0 && pass init "${RECIPIENTS[@]}"
```

Continue only after re-encryption succeeds. If the store has nested `.gpg-id` files, review their separate grants too: they override the root recipients. For an approved nested change, read that scope's recipient file into the array and use `pass init --path "$PASS_SCOPE" "${RECIPIENTS[@]}"`, with `PASS_SCOPE` the store-relative directory. Do not silently replace separate scoped grants with the root grant.

Verify the remaining operator can still decrypt required entries and retain the changed encrypted store through its established authorized repository procedure. For an actual operator transfer, grant Git access separately and have the successor perform [independent retrieval](#retrieve-installation-repositories), decryption with their own keyring and the selected package's useful acceptance before revoking outgoing access.

Removing a GPG recipient or Git grant cannot revoke plaintext or old encrypted history already received. Revoke outgoing live identities and rotate affected credentials/keys through their owning package/provider procedures when required by the authorized access change. Account for retained clones, backups and running clients; do not claim cryptographic revocation from re-encryption alone.

Preserve the decryption keys needed by retained backup history.
