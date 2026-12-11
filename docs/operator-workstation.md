<a id="operator-workstation"></a>

# Operator manual

For an existing installation, start with [daily operation](#daily-operation). For a new workstation, prepare the common tools below, then [retrieve retained repositories](#retrieve-installation-repositories) if the installation uses them, review its selectors and access configuration, and retrieve only the [protected inputs](#retrieve-protected-inputs) needed for the operation. [Operation and handover](#operate-and-hand-over-an-installation) covers the cross-application sequence; each selected package owns its executable operating procedures.

Add only the tools needed for the selected provider, repository administration and credential storage. Supplied cluster access and protected credential files do not require Hetzner tools, a `pass` store or an installation repository. Installation records identify the actual providers and access arrangements; application packages retain their own supported deployment and recovery requirements.

## Tools

| Tool                                                     | Purpose                                                               | Requirement                                                                                  |
| -------------------------------------------------------- | --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Git                                                      | Obtain source or clone/synchronize configuration and encrypted stores | Only for Git-backed operations                                                               |
| OpenSSH                                                  | Access hosts or SSH Git remotes                                       | Only for those connections, with an authorized identity                                      |
| GitHub CLI (`gh`)                                        | Create private repositories and inspect access and repository rules   | Required for GitHub; authenticated as the authorized operator                                |
| Bash and standard Unix utilities                         | Run explicit access preparation and commissioning commands            | Bash, including when the interactive shell is Zsh                                            |
| direnv                                                   | Select installation and package context                               | Required for the Base recipe; use the [normal shell hook](https://direnv.net/docs/hook.html) |
| pass                                                     | Read, generate and update encrypted credentials                       | Only when using a `pass` store                                                               |
| GnuPG, gpg-agent and pinentry                            | Encrypt/decrypt entries and unlock the operator key                   | Only for GPG-backed custody; usable private key and local prompt                             |
| [Mike Farah yq](https://github.com/mikefarah/yq#install) | Read YAML inventory as JSON                                           | Go-based yq v4, not the Python tool of the same name                                         |
| jq                                                       | Query JSON and check operation results                                | jq 1.6 or later                                                                              |
| kubectl                                                  | Prepare access files and operate Kubernetes                           | Within one minor version of the target API server                                            |
| kubectx, kubens and fzf                                  | Select interactive Kubernetes context and namespace                   | For interactive public-profile access; native selectors with fuzzy selection                 |
| Helm                                                     | Install and operate application packages                              | Helm 4.x, minimum supported version 4.3.0; select 4.3.2 for new workstation installations    |
| OpenSSL / LibreSSL                                       | Generate credentials and backup endpoint password hashes              | `rand -hex` and `passwd -apr1 -stdin`                                                        |
| hcloud                                                   | Hetzner project operations                                            | Only when creating or administering Hetzner resources                                        |
| curl and dig                                             | HTTPS client calls and DNS checks                                     | Common package procedures; DNS administration uses the selected provider's interface         |

These recipes require Helm 4.3.0 or later and use its `--wait=legacy` syntax; Helm 3's boolean `--wait` is not compatible. This is a recipe compatibility constraint, not a technical minimum of Keycloak or K3s. Record the actual tool versions with an exercised installation.

## Install and configure

Agree new or replacement workstation dependencies with the affected operators before introducing them. Update this tool list, setup instructions and checks together; a new runtime is an operator prerequisite, not an invisible implementation detail.

Use the platform package manager or the tools' official distributions. On macOS with Homebrew, install missing tools rather than upgrading an existing qualified toolchain blindly:

```bash
brew install bash direnv yq jq kubernetes-cli
```

This command does not pin versions. Select [Helm 4.3.2](https://github.com/helm/helm/releases/tag/v4.3.2) and a [kubectl version compatible with the target cluster](https://kubernetes.io/docs/tasks/tools/) explicitly. macOS supplies SSH, curl, dig and LibreSSL. On Linux, use distribution packages where they meet the requirements, otherwise use official release binaries.

For Git-backed operations, install Git (`brew install git`) and check `git --version`; for SSH connections, check `ssh -V`. For Hetzner resource operations, install `hcloud` (`brew install hcloud`). For a `pass` store, install `pass`, GnuPG and a usable pinentry (`brew install pass gnupg pinentry-mac` on macOS).

For interactive public-profile access, install `kubectx` (which includes `kubens`) and `fzf` (`brew install kubectx fzf` on macOS). In the supported interactive Bash startup, initialize a nonsecret shell identifier before the normal direnv hook:

```bash
if [[ $- == *i* ]]; then
  export BARTL_SHELL_SESSION="$$-$(openssl rand -hex 16)"
  eval "$(direnv hook bash)"
fi
```

Each new interactive shell generates its own identifier; ordinary child processes inherit it. Do not generate it inside `.envrc`, whose exports direnv reverses before reloading. On a declaratively managed workstation, add this to its existing shell configuration rather than editing generated dotfiles. Start a new Bash or tmux pane after activation; do not terminate existing sessions to apply it. No credential wrapper, extra lifecycle hook or Kubernetes subshell is required.

For GitHub, install `gh` if missing (`brew install gh` on macOS). Supply `GH_TOKEN`/`GITHUB_TOKEN`, or authenticate with `gh auth login --hostname github.com`.

On macOS, if the supplied `openssl` fails the capability checks below, install and select Homebrew's OpenSSL:

```bash
brew install openssl@3
export PATH="$(brew --prefix openssl@3)/bin:$PATH"
```

### Verification and recovery clients

The operator workstation does not need a native Restic installation for the reference walkthrough. Its [client preparation](reference-installation/applications.md#prepare-the-verification-client-on-a) installs Restic on A before repository acceptance; later readback checks reuse it. Normal application capture/reconstruction and backend maintenance run in their packages.

Manual repository inspection or file recovery requires native Restic on the selected operator-controlled recovery host. A workstation may be selected deliberately for that purpose, but its binary and cache are not general onboarding prerequisites.

### Select the operating identity

Base and the package recipes use direnv to select retained installation and deployment context, including for externally supplied clusters. Use a dedicated shell without inherited provider tokens, Helm target overrides or personal Kubernetes configuration. Select the intended cluster context and the credentials required by the operation; supplied credential files need no password-store setup. Use `KUBECONFIG=/dev/null` until installation access is selected; public-profile mode then offers contexts without guessing an active cluster. For Hetzner operations, select the intended provider token and use `HCLOUD_CONFIG=/dev/null` to avoid a personal default. Leaving a direnv scope restores the previous environment, not necessarily an empty one.

When using a `pass` store, select `PASSWORD_STORE_DIR` explicitly (use `/dev/null` until selection succeeds). A missing store or failed decryption must stop the operation, not select a personal default. Use your own GPG identity and explicitly select its keyring. Each authorized operator needs the recipient public keys and their own usable private key; never share private keys. On macOS, a terminal-independent prompt can be selected with `pinentry-program /usr/local/bin/pinentry-mac` in the relevant keyring's `gpg-agent.conf` (use the actual installed path, commonly `/opt/homebrew/bin/pinentry-mac` on Apple Silicon). Reload that dedicated agent after configuration changes. An execution environment with a sandbox needs access to its own keyring and agent sockets, not another operator's personal keyring.

If the installation uses a sibling encrypted store, read its location from `credentials.passStore` and entries from the retained `passEntry` references. Instance-specific secrets retain their identity when applications move between clusters. Operator GPG and SSH private keys remain outside installation and secret repositories. Keep application data and backups on their designated volumes and backup targets, not in workstation working directories.

### Verify recipient identities

Only for GPG-backed custody: use the selected `GNUPGHOME` and approved `RECIPIENT_FILE`; for an existing password store, use its `.gpg-id`. Select your own certification key:

```bash
gpg --list-secret-keys --keyid-format long
read -r -p 'Your certification-key fingerprint: ' SIGNING_FINGERPRINT
RECIPIENTS=($(cat "$RECIPIENT_FILE"))
for fingerprint in "${RECIPIENTS[@]}"; do
  gpg --fingerprint "$fingerprint"
done
```

Compare the full recipient fingerprints with independently verified identities. Locally certify the verified keys:

```bash
for fingerprint in "${RECIPIENTS[@]}"; do
  if [ "$fingerprint" != "$SIGNING_FINGERPRINT" ]; then
    gpg --local-user "$SIGNING_FINGERPRINT" --quick-lsign-key "$fingerprint"
  fi
done
```

These certifications stay in the operator's keyring and are non-exportable. They establish recipient identity without assigning recipients ownertrust. Use ordinary `pass` encryption and verify decryption through the installation procedure; no `--trust-model always` override is needed.

## Working files and context

For an existing installation, select its actual absolute `WORK_DIR`; derive `VALUES="$WORK_DIR/installation.yaml"`. Do not reconstruct its location from customer names. For a new standalone installation, the Base recipe selects `WORK_DIR_ROOT` (default `$HOME/bartl`) and creates `$WORK_DIR_ROOT/$CUSTOMER_ID/${INSTALLATION_ID}-installation`. Neither the working directory nor a supplied credential file requires a Git repository.

Package procedures create deployment selectors under `clusters/<cluster>/applications/<instance>/`. A deployment whose key differs from its instance uses that directory's `deployments/<deployment>/` subdirectory. Namespace, release and artifact selection come from `installation.yaml`, not directory names.

The root `.envrc` supplies Base's `load_cluster` and `load_deployment` functions. Cluster selectors source it and select a cluster key; deployment selectors source their cluster selector and select a deployment key. The loader checks cluster membership and directory identity and exports package metadata, including `CLUSTER_ID`, `KUBE_CONTEXT`, `DEPLOYMENT`, `INSTANCE`, `NS`, `RELEASE`, `PACKAGE`, `PACKAGE_VERSION`, `CHART_REF`, `INSTALL_DIR` and `CHART`. These explicit package targets do not overwrite the interactive current-context or namespace in public-profile mode. For an external cluster, use [supplied cluster access](#use-supplied-cluster-access); no VM or provider credentials are needed. Machine administration instead enters `base/`, whose selector calls the matching `load_hetzner` or `load_proxmox`. Proxmox scope selects the retained node, SSH configuration/host and observed VMID. Return to cluster scope for shared K3s and application work.

Wait for the next shell prompt after changing directory so direnv activates the scope. Returning to cluster scope clears deployment metadata; installation scope clears package cluster selection. In public-profile mode, interactive context and namespace survive these directory changes within the installation; leaving restores the previous environment. Directory activation may create the nonsecret working configuration described below, but does not provision infrastructure, download charts or issue credentials. Other access paths prepare or restore protected files explicitly.

`CHART` names the disposable unpacked cache `packages/<package>/<version>`. The package procedure acquires the exact recorded artifact explicitly for installation, replacement or static configuration work and exposes it only after download completes. Ordinary runtime control needs no chart. Rendered connection declarations are derived working files, not competing configuration. Independently available release artifacts and recovery inputs remain necessary; a local cache is not their durable custody.

Retain `installation.yaml`, root/cluster/deployment selectors and, for Base machine administration, `base/.envrc`. Preserve protected access independently of the covered failure. On another workstation, retrieve these inputs through the installation's access procedure, review selectors before `direnv allow`, then resume through the package README rather than rerunning creation. Git-backed installations track selectors but exclude plaintext credentials and disposable runtime files.

### Retain local repositories

For the local Git/pass operating route, retain the installation as a local Git repository and its encrypted `pass` store as a separate sibling Git repository selected by `credentials.passStore`. Both must exist before provisioning; neither needs an `origin`, another Git remote or `repositoryLocations`. Other operators may use the independently supplied-input paths documented here and in the packages.

Review and commit the required nonsecret installation configuration and encrypted inputs locally before relying on them. Native `pass` operations may already commit store changes; verify both repositories contain the intended committed inputs, without plaintext credentials, private keys or disposable working files. Reconcile and commit new resource observations as the owning procedure records them. A local commit is not an upload: publishing or synchronizing either repository is a separate authorized operation and may be arranged later.

Use [fresh local retrieval](#retrieve-local-repositories) to check retained commits and decryption. Custody and backup must independently satisfy the installation's agreed failure and data-loss boundary; a second directory or Git history on the same host is not an independent backup. No particular remote service or backup destination follows from this local operating route.

### Optional pass-backed public profiles

Use Base's [Enable public Kubernetes profiles](https://github.com/bartlapp/base-k3s/blob/main/README.md#enable-public-kubernetes-profiles) procedure to prepare this mode. It is optional; the [supplied-kubeconfig path](#use-supplied-cluster-access) below remains independent of `pass`.

For each opted-in cluster, `clusters.<id>.kubeconfig.access` retains inline public `certificateAuthorityData`, optional `namespace` and `interactiveMode` (`Never` or `IfAvailable`); its existing `observed.api.endpoint` and `kubeconfig.context` retain server and context. `kubeconfig.credential.passEntry` identifies encrypted `client.authentication.k8s.io/v1` ExecCredential JSON, not a complete kubeconfig. Inline `access` and `credential.passEntry` must occur together. A context-only record is valid before bootstrap or for an independently supplied native kubeconfig; separate retained profile files and whole-kubeconfig credential references are unsupported.

Review these access inputs before allowing the loader: the server and CA determine where credentials are sent. The loader derives only native `exec.command: pass` authentication and binds the selected store's absolute `PASSWORD_STORE_DIR`, so changing a shell's store cannot redirect existing access to a personal default. Missing inputs or store selection stop access rather than fall back. The per-terminal mutable `KUBECONFIG` contains only public connection data and exec references, never a private client key or token. It is rebuildable, not a retained secret kubeconfig or another authoritative access file.

At installation root, this mode offers all configured installation contexts with no guessed active cluster. Each terminal has its own working configuration. At the next prompt after entry, select your interactive target:

```bash
kubectx
kubens
kubectl config get-contexts
kubectl get --raw=/readyz
```

`kubectx` and `kubens` use fzf for selection. Check the marked current context and namespace before operating; an empty namespace means `default`. Keep both visible in an existing Kubernetes-aware prompt if available. Package commands using `--context "$KUBE_CONTEXT" -n "$NS"` deliberately use the retained deployment target instead of that interactive choice.

Selecting a context reads public configuration; namespace listing and other API operations can request authentication. The Kubernetes client invokes `pass` directly, which decrypts the ExecCredential for that client without writing its private material to the working kubeconfig. GPG may prompt through pinentry or use its existing agent cache. Do not change the keyring's cache lifetime as part of this setup. Leaving the directory or expiry of the GPG cache does not revoke credentials already held by running clients; stop those clients and use the issuer's revocation or rotation procedure when access must end.

## Use supplied cluster access

Use this path to prepare local access to a compatible existing cluster, without provisioning or adopting its infrastructure. Supply its complete `installation.yaml` and kubeconfig. Obtain the public context loader through [Get the Base recipe](https://github.com/bartlapp/base-k3s/blob/main/README.md#get-the-base-recipe), stopping after the checkout sets `BASE_REPO`.

In direnv-hooked Bash, select the installation, its recorded cluster key and supplied access file:

```bash
export WORK_DIR="$HOME/bartl/acme/acme-installation"
export TARGET_CLUSTER=cluster-1
export SUPPLIED_KUBECONFIG=/protected/supplied-kubeconfig
```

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

At the next prompt, prepare the new cluster directory and retain its supplied kubeconfig:

```bash
mkdir -p "$WORK_DIR/clusters/$TARGET_CLUSTER/base"
printf 'source_env ../../.envrc\nload_cluster "${PWD##*/}"\n' \
  > "$WORK_DIR/clusters/$TARGET_CLUSTER/.envrc"
install -m 600 "$SUPPLIED_KUBECONFIG" "$WORK_DIR/clusters/$TARGET_CLUSTER/base/kubeconfig"
direnv allow "$WORK_DIR/clusters/$TARGET_CLUSTER"
cd "$WORK_DIR/clusters/$TARGET_CLUSTER"
```

At the next prompt, check the supplied cluster:

```bash
kubectl --context "$KUBE_CONTEXT" get --raw=/readyz
kubectl --context "$KUBE_CONTEXT" get nodes,storageclass
```

For already prepared access, enter its retained cluster directory and run those checks; do not repeat preparation. Retain the selectors and protected access independently, then continue with the selected package's prerequisites. Its ingress must preserve real client addresses wherever application admission uses source-IP allowlists. The cluster administrator owns provisioning, provider networking and removal. No Hetzner machine selector or provider credentials are needed here.

## Check the workstation

Run the common check below, then only the additional checks applicable to the operation. Standalone package use with supplied cluster access and credentials needs neither the Hetzner nor encrypted-store check. Do not print credential values.

```bash
for tool in bash direnv jq yq kubectl helm openssl curl dig; do
  command -v "$tool" || exit 1
done
yq --version
jq --version
helm version --short
kubectl version --client
openssl version
openssl rand -hex 32 >/dev/null
printf 'name: workstation-check\n' | yq -o=json '.' | jq -e '.name == "workstation-check"'
printf 'synthetic-check\n' | openssl passwd -apr1 -stdin >/dev/null
```

Verify the displayed yq implementation and major version, Helm version and kubectl compatibility against the table. These checks establish executable availability and parser/hash behavior, not provider authentication.

For interactive public-profile access, also check `command -v kubectx`, `command -v kubens` and `command -v fzf`, then perform the [context selection and API check](#optional-pass-backed-public-profiles).

### Hetzner operations

Before creating or administering Hetzner resources:

```bash
command -v hcloud || exit 1
hcloud version
```

### Encrypted pass store

Only when retaining or retrieving credentials through `pass`:

```bash
for tool in pass gpg gpg-agent; do
  command -v "$tool" || exit 1
done
```

Select the authorized store and keyring as above. Verify actual decryption through the installation's access procedure; binary availability does not prove access to the private key or a working pinentry.

### GitHub repository administration

Only when creating or administering GitHub repositories (not for anonymous chart downloads):

```bash
gh --version
gh api user --jq .login
```

For supplied cluster access and protected credential files, continue directly with the selected package's access procedure. For a Git-backed installation with an encrypted store, clone both repositories and follow its access-selection and decryption procedure. Then use the read-only provider or cluster checks required by the operation. Cluster access cannot exist before its credentials have been issued. With multiple clusters, select the target explicitly; never merge with personal kubeconfigs.

Application tokens and secret-bearing kubeconfigs must never enter Git in plaintext. Reviewed inline public access may be retained with installation configuration. Independently supplied native files require protected custody and restricted permissions; public-profile mode does not put private client keys or tokens in its generated working config. Ending the session does not erase retained files or revoke active clients. Preserve independently needed inputs before any authorized disposal. Credential creation, infrastructure provisioning and rotation are explicit operating steps, never side effects of directory entry.

## Daily operation

Use the installation's retained absolute `WORK_DIR` in a direnv-hooked Bash with the [intended operating identity](#select-the-operating-identity). Enter its root, review `.envrc` and the selectors it sources before first approval, then run `direnv allow`. Wait for the next prompt. Review changed selectors again before approving them; directory entry is not permission to provision or rotate anything.

For interactive Kubernetes work, select and check the [public-profile context and namespace](#optional-pass-backed-public-profiles), or enter the retained cluster directory for [supplied cluster access](#use-supplied-cluster-access). For package work, list deployment keys from the inventory and choose one:

```bash
yq -r '.deployments | keys | .[]' "$VALUES"
read -r -p 'Deployment key: ' TARGET_DEPLOYMENT
export TARGET_DEPLOYMENT
```

Resolve and enter its retained directory, including replacement targets whose deployment key differs from the instance:

```bash
TARGET_DIR=$(
  TARGET_CLUSTER=$(yq -er '.deployments[strenv(TARGET_DEPLOYMENT)].cluster | select(. != "")' "$VALUES") || exit 1
  TARGET_INSTANCE=$(yq -er '.deployments[strenv(TARGET_DEPLOYMENT)].instance | select(. != "")' "$VALUES") || exit 1
  TARGET_DIR="$WORK_DIR/clusters/$TARGET_CLUSTER/applications/$TARGET_INSTANCE"
  if [ "$TARGET_DEPLOYMENT" != "$TARGET_INSTANCE" ]; then
    TARGET_DIR="$TARGET_DIR/deployments/$TARGET_DEPLOYMENT"
  fi
  test -f "$TARGET_DIR/.envrc" || exit 1
  printf '%s\n' "$TARGET_DIR"
) && cd "$TARGET_DIR"
```

On first use review its selector and approve it with `direnv allow`. Wait for the next prompt so the loader selects the retained cluster, deployment and package. Check the target and open the exact recorded package's README:

```bash
printf 'deployment=%s context=%s namespace=%s release=%s\n' \
  "$DEPLOYMENT" "$KUBE_CONTEXT" "$NS" "$RELEASE"
printf 'https://github.com/%s/blob/v%s/README.md\n' \
  "${CHART_REF#oci://ghcr.io/}" "$PACKAGE_VERSION"
```

This URL convention applies to the Bartl packages published from `bartlapp` to GHCR. For another package source, use the procedure retained with that exact artifact. Do not select `main`, a newer release or a second version list for an existing deployment. Use the README's resumption, status, stop/start, capture, configuration, recovery or removal procedure as appropriate. Ordinary runtime control does not require downloading a chart; acquire artifacts only when its procedure requires them. For replacement, select the destination release explicitly and follow [the service sequence](#operate-and-hand-over-an-installation).

Use package commands with their explicit `--context "$KUBE_CONTEXT"` and namespace targets; these are independent of an interactive `kubectx`/`kubens` choice. Confirm useful application behavior over the real access path, not just readiness. Machine administration instead uses Base's selected provider procedure and the retained `base/` selector.

## Native installation SSH

OpenSSH can use the installation's root `ssh.config` directly; no wrapper, Nix configuration or particular operator's workstation is required. In the inventory-backed path Base derives this file and public identity files from explicit `sshAccess` bindings in `installation.yaml`. Host trust stays in the operator's ordinary `~/.ssh/known_hosts`, not the installation inventory or generated files. Review the inventory and generated native config, its `Match exec` commands and every referenced file before including it. An `Include` grants executable configuration trust even outside the installation's direnv scope. Do not include an unchecked glob of installation repositories or expand an optional environment variable in `Include`: OpenSSH expands it even in an inactive `Match`.

In your native `~/.ssh/config`, add explicit reviewed paths, followed by the alias fallback below. Place them before generic `Host *` defaults so those defaults do not win OpenSSH's first-value selection. Replace the example absolute installation path with the actual retained `WORK_DIR`; add another explicit Include only after reviewing that installation:

```sshconfig
Include /home/operator/bartl/acme/acme-installation/ssh.config

Match originalhost c*n* exec "printf '%%s' '%n' | grep -Eq '^c[0-9]+n[0-9]+$'"
    HostName installation-alias-unavailable.invalid
    ProxyCommand /usr/bin/false
Match all
```

The installation file scopes every alias to its own absolute configuration path. This generalized example shows the native semantics; use the actual address, login and authorized public identity retained by the Base access procedure, not these illustrative values:

```sshconfig
Match originalhost c1n1 exec "test \"$BARTL_SSH_CONFIG\" = \"/home/operator/bartl/acme/acme-installation/ssh.config\""
    HostName 192.0.2.10
    User debian
    IdentityFile /home/operator/bartl/acme/acme-installation/administrator.pub
    IdentitiesOnly yes
    AddKeysToAgent no
    StrictHostKeyChecking ask
    ProxyCommand none
Match all
```

Keep the matching private SSH key in your own custody, available through your agent; `administrator.pub` is public. Rebind absolute paths through the installation's access preparation when moving workstation; do not weaken host-key verification. The reviewed root loader exports `BARTL_SSH_CONFIG="$WORK_DIR/ssh.config"` while this installation is selected. Each alias's matching `ProxyCommand none` precedes the fallback; without the selected installation, `cNnM` cannot silently resolve through DNS or another installation. `Match all` ends each conditional scope. Other hostnames retain ordinary SSH behavior.

After entering the installation and waiting for direnv, inspect effective configuration before connecting:

```bash
ssh -G c1n1 | grep -E '^(hostname|user|identityfile|userknownhostsfile|stricthostkeychecking|proxycommand) '
env -u BARTL_SSH_CONFIG ssh -G c1n1 | grep -E '^(hostname|proxycommand) '
ssh c1n1
```

The selected alias must show its intended host, user, public identity, ordinary per-user known_hosts and `StrictHostKeyChecking ask`. The unselected check must show `installation-alias-unavailable.invalid` and `/usr/bin/false`; stop if it does not. For every installation, SSH uses Trust on First Use (TOFU): on the first interactive connection, match the selected endpoint and resource with the intended target, then accept the first presented host key at the ordinary SSH prompt. No independent console or fingerprint channel is required. TOFU does not exclude a man-in-the-middle attack on that initial connection. OpenSSH retains trust in your `~/.ssh/known_hosts`; a changed-key warning must stop the connection. Never automatically remove or reset an existing entry, disable checking or blindly accept a key. Establish this trust before running checks with `BatchMode=yes` and `StrictHostKeyChecking=yes`. This applies to Proxmox, every VM and application SSH such as Forgejo, not only the reference installation. Authentication-key and GPG identity verification remain unchanged. Do not export host keys or maintain installation-specific known_hosts copies. Alias numbering is installation-local, not a global machine identity.

## Retain a protected input

Run the selected package's input-preparation procedure first, stopping before those inputs are used to install or change resources. For each protected file it creates or asks you to supply, record one named binding below, then validate the record and retain the bytes before continuing. Existing provider and cluster references remain at their canonical owners. Keep public CA certificates in `certificateAuthorities`, not pass.

In the installation's direnv-hooked Bash, select an existing owner from the inventory, a purpose, a new binding ID, an explicit pass entry and the existing file's absolute destination. These are operating choices, not package-derived naming conventions:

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

Run the [central validator](../README.md#validate-an-installation-record) now; an invalid owner, unsafe path or incomplete reference blocks retention and use. Add optional `consumers` references in the inventory when another resource needs this input. Repeat for the package operation's documented required set, not every file in a directory. The inventory producer records references only; it neither generates nor rotates credentials.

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

For an environment-only input, use the same explicit binding and source variable through the native producer's pipe into `pass insert --multiline`; compare retained bytes against that source without printing them. Confirm store recipients and independently usable decryption under the installation's access grant before retaining inputs. Only after comparison succeeds may the installation's custody procedure remove an unneeded plaintext working copy. Retention does not rotate credentials or authorize publication of either repository.

## Retrieve protected inputs

For the two-store path, `installation.yaml` is the authority for every named `protectedInputs` binding: owner, purpose, optional consumers, credential reference and optional file or environment destination. Existing provider credentials and cluster access references stay at their existing owners; do not duplicate them. Record one concrete input per binding, never a pass prefix, guessed package path or README mapping. Use the selected package's input requirements to identify the complete set for the operation. Missing bindings block that operation; an empty selection is not evidence that no inputs are needed.

Validate the record with the [central validator](../README.md#validate-an-installation-record) before retrieval. It checks references and unsafe or ambiguous destinations, not whether the selected package's operation has all its required inputs. Select the store and your usable keyring under [operating identity](#select-the-operating-identity); disable shell tracing before handling secrets. Do not send decrypted values to terminal output, logs or Git.

Set the required binding names for this operation once, then check every name before retrieving any input. The example names are choices in the installation record, not entry-name conventions:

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

To select candidates for one owner/consumer, use its explicit reference, then compare the result with the package operation's required set above. This lists binding names only; it is not permission to retrieve every input owned by a service:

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

Unset that variable when the operation is finished. Bindings without destinations identify retained administrator/recovery inputs; use their explicit reference through the owning native interface, not a guessed working file. File/environment credential references retain the independently supplied-input path: obtain the declared protected file or variable from its custodian instead of assuming a pass entry.

For standalone operation without an installation repository or pass, supply the protected files and environment variables named by the selected package directly. The package's own procedure remains complete; no inventory binding, README fallback or two-store convention is required for that independent path.

Continue only after the block succeeds; a failed decryption leaves no partial target. Existing working copies require an explicit replacement/disposal decision, not an overwrite switch. Verify required files through the owning package without displaying their contents. Remove unneeded working copies under the installation's custody decision; leaving direnv does not delete them.

In [public-profile mode](#optional-pass-backed-public-profiles), do **not** retrieve an ExecCredential entry into a kubeconfig file: inline `kubeconfig.access` contains the public inputs, and Kubernetes invokes `pass` directly for authentication. Complete supplied kubeconfigs retain their independent supported path. Public `certificateAuthorities` bundles derive native TLS trust files through Base activation without decrypting secrets. SSH uses the operator's ordinary known_hosts as described in [Native installation SSH](#native-installation-ssh).

## Retrieve installation repositories

For Git-backed installations, choose either [local retrieval](#retrieve-local-repositories) from supplied complete repositories or [remote retrieval](#retrieve-remote-repositories) from selected remotes. Handover supplies the source paths or conditional remote URLs, explicit branches, expected revisions, approved recipient identities and required input names. Do not infer sources or branches from forge namespaces, default branches, README mappings or `.git/config`.

After fresh retrieval through either path, compare the copied commits with the handover's expected revisions and verify the store's `.gpg-id` against approved full recipient fingerprints. When checking newly retained local changes, compare with the exact source commits and recipient file instead:

```bash
test "$(git -C "$CHECK/installation" rev-parse HEAD)" = "$(git -C "$WORK_DIR" rev-parse HEAD)" &&
test "$(git -C "$CHECK/secrets" rev-parse HEAD)" = "$(git -C "$PASSWORD_STORE_DIR" rev-parse HEAD)" &&
cmp -- "$PASSWORD_STORE_DIR/.gpg-id" "$CHECK/secrets/.gpg-id"
```

With your selected `GNUPGHOME`, set `ENTRY` from a required retained credential reference and test the freshly retrieved store, suppressing decrypted output:

```bash
PASSWORD_STORE_DIR="$CHECK/secrets" pass show "$ENTRY" >/dev/null
```

Repeat for every protected input needed for the intended operation or handover; successful Git access, encryption or one decryptable entry does not prove complete access. Perform any required byte comparisons without printing values. Leave `CHECK` available for those comparisons, then remove only that disposable check directory when finished. Do not approve cloned `.envrc` files as part of this retention check.

### Retrieve local repositories

Select the supplied absolute `INSTALLATION_SOURCE` and `SECRETS_SOURCE` paths and explicit `INSTALLATION_BRANCH` and `SECRETS_BRANCH`. For a check of the current retained repositories, set `INSTALLATION_SOURCE="$WORK_DIR"` and `SECRETS_SOURCE="$PASSWORD_STORE_DIR"`; obtain the intended branch names from their custodian rather than assuming a default. Sources must contain the complete committed inputs and encrypted entries. They need no remote or `repositoryLocations`.

Create fresh copies with independent Git objects, not local hardlinks, and remove the clone-created `origin` so the result does not imply a synchronization arrangement:

```bash
[[ "$INSTALLATION_SOURCE" = /* && "$SECRETS_SOURCE" = /* ]] &&
CHECK=$(mktemp -d) &&
git clone --no-local --branch "$INSTALLATION_BRANCH" --single-branch "$INSTALLATION_SOURCE" "$CHECK/installation" &&
git -C "$CHECK/installation" remote remove origin &&
git clone --no-local --branch "$SECRETS_BRANCH" --single-branch "$SECRETS_SOURCE" "$CHECK/secrets" &&
git -C "$CHECK/secrets" remote remove origin
```

Continue only after both copies succeed, then perform the [commit, recipient and decryption checks](#retrieve-installation-repositories) above. This tests retrieval of committed inputs, not recovery after losing the source host. Deliver complete repositories through the authorized custody channel when another host or operator needs them, with decryption independently available through their own keyring.

For a permanent checkout, select an absent absolute `WORK_DIR` and use the same source paths and branches. The inventory selects the sibling store name, not a remote:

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

Verify expected commits, recipients and required decryption in the permanent copies too. Existing destinations are not overwritten or adopted; preserve successful copies if a later step fails. Review the retained loader before enabling it, then use [daily operation](#daily-operation) and [protected-input retrieval](#retrieve-protected-inputs).

### Retrieve remote repositories

Remote retrieval and synchronization are optional. If selected, handover supplies the authorized `INSTALLATION_REMOTE` and `INSTALLATION_BRANCH`; inventory must retain matching `repositoryLocations.installation` and `repositoryLocations.secrets`, each with an exact `url` and `branch`. Authenticate with your own authorized Git identity. A mismatched location, unavailable selected remote or missing branch stops this path; do not silently substitute a local repository or another remote.

To check remote retention, clone the supplied branches into a fresh directory:

```bash
CHECK=$(mktemp -d) &&
git clone --branch "$INSTALLATION_BRANCH" --single-branch "$INSTALLATION_REMOTE" "$CHECK/installation" &&
test "$(yq -er '.repositoryLocations.installation.url' "$CHECK/installation/installation.yaml")" = "$INSTALLATION_REMOTE" &&
test "$(yq -er '.repositoryLocations.installation.branch' "$CHECK/installation/installation.yaml")" = "$INSTALLATION_BRANCH" &&
SECRETS_REMOTE=$(yq -er '.repositoryLocations.secrets.url' "$CHECK/installation/installation.yaml") &&
SECRETS_BRANCH=$(yq -er '.repositoryLocations.secrets.branch' "$CHECK/installation/installation.yaml") &&
git clone --branch "$SECRETS_BRANCH" --single-branch "$SECRETS_REMOTE" "$CHECK/secrets"
```

Continue only after both clones succeed, then perform the [commit, recipient and decryption checks](#retrieve-installation-repositories) above.

For a permanent workstation checkout, select its actual absolute `WORK_DIR` and use the handover's same remote/branch variables. This clones into absent destinations and derives the sibling store from the retrieved inventory:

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

Continue only after both clones succeed. Existing destinations are not overwritten or adopted; inspect them before deciding how to resume, preserving any successful clone if a later step failed. Keep plaintext working files out of both repositories. Review the retained root loader and inventory access bindings before enabling them. Base activation derives public access files; [reconstruct working selectors](https://github.com/bartlapp/base-k3s/blob/main/README.md#reconstruct-working-selectors) from YAML if they were not retained, without provisioning anything. Then use [daily operation](#daily-operation) and [scoped protected-input retrieval](#retrieve-protected-inputs). Independently retained repositories, artifacts, backup history, keys and access must survive the covered failure; remotes on the installation's own host do not establish host-loss protection.

## Change an operator's access

Obtain authorization for the exact grant or revocation and its installation/store scope first. Git repository permissions, GPG recipients and live service identities are separate grants; changing one does not change the others. Keep the remaining operator's independently usable private key and recovery access in their own custody. Before changing recipients, select the intended `PASSWORD_STORE_DIR` and `GNUPGHOME` and decrypt a required retained `ENTRY` without printing it:

```bash
pass show "$ENTRY" >/dev/null
```

For a new recipient, obtain their public key through the agreed channel, set `RECIPIENT_PUBLIC_KEY_FILE` to that file and import it into your selected keyring:

```bash
gpg --import "$RECIPIENT_PUBLIC_KEY_FILE"
```

Verify the full fingerprint against an independently confirmed identity. Never transfer a private key. Select `RECIPIENT_FILE="$PASSWORD_STORE_DIR/.gpg-id"` and edit that file to add only approved full recipient fingerprints or remove only explicitly revoked ones, preserving all other recipients. Use [recipient-identity verification](#verify-recipient-identities) for newly supplied keys. At least one remaining recipient must have demonstrated usable private-key access.

On the selected store's authorized work branch, re-encrypt through native `pass`; it may create local Git commits:

```bash
RECIPIENTS=($(cat "$RECIPIENT_FILE"))
test "${#RECIPIENTS[@]}" -gt 0 && pass init "${RECIPIENTS[@]}"
```

Continue only after re-encryption succeeds. If the store has nested `.gpg-id` files, review their separate grants too: they override the root recipients. For an approved nested change, read that scope's recipient file into the array and use `pass init --path "$PASS_SCOPE" "${RECIPIENTS[@]}"`, with `PASS_SCOPE` the store-relative directory. Do not silently replace separate scoped grants with the root grant.

Verify the remaining operator can still decrypt required entries, retain the changed encrypted store through its established authorized repository procedure, and have the successor perform [independent retrieval](#retrieve-installation-repositories) and decryption with their own keyring. Grant their Git access separately. Confirm usable operational/alert responsibility and recovery access before revoking outgoing access.

Removing a GPG recipient or Git grant cannot revoke plaintext or old encrypted history already received. Revoke outgoing live identities and rotate affected credentials/keys through their owning package/provider procedures when required by the authorized access change. Account for retained clones, backups and running clients; do not claim cryptographic revocation from re-encryption alone.

Preserve the decryption keys needed by retained backup history.

## Operate and hand over an installation

Select the package releases and create complete installation values first. Establish the base and independently usable access, then only the selected services in their dependency order. Backup and identity providers are prerequisites only for consumers configured to use them; an installation may contain a base alone. Follow each selected package's installation and current-generation status checks, then verify the agreed useful behavior through the real access path. The [manual Restic/Keycloak/Paperless/Forgejo walkthrough](https://github.com/bartlapp/bartl-app/blob/main/docs/reference-installation/README.md) provides a worked composition using operator-supplied infrastructure, DNS and credentials, not a mandatory service selection. Its integration record owns the exact exercised revisions, results and remaining limits.

During operation, check scheduled and manual backup outcomes, capture age, independent replication where required, storage/staging capacity, certificate validity and application health. Assign alert delivery and response to an operator through a path that survives the covered failure. Configure retention and maintenance through the backup service's supported procedures with separate authority. Do not assume that installing a chart provides monitoring or qualified automatic retention; keep history until a safe supported retention procedure and sufficient capacity are established.

For a planned replacement upgrade, the operator follows this order through the owning package and infrastructure procedures:

1. Select the destination version and target; retain the effective static configuration, compatible artifacts and independently usable recovery inputs. Ensure capacity and required intermediate native-version artifacts are available.
2. Close production access and let the package quiesce source writes and background work. Keep the database and other native capture prerequisites available until capture is complete.
3. Create and verify the final consistent backup, without briefly resuming source writers, and leave the source ordinarily stopped. Install the independent target from that point; it automatically restores, then runs the same native startup and supported data migrations used with already-present data. It does not contact or retire the source.
4. Check data, identity, dependencies and agreed useful application behavior. Internal readiness and restore completion do not switch production routing and require no second technical restore-release command.
5. Activate production through the documented routing and authority controls, then remove the old installation under its retention decision. Account for every old access/write path and prevent unintended return; DNS changes alone are not retirement.
6. Perform new work through the production access path and produce another usable backup.

If the operator abandons the switch before any target production work or effects, confirm target termination and explicitly restart the intact source through its ordinary operating interface. Do not require source uninstall or a special cancellation/repair procedure as a prerequisite for target preparation. If data, execution or authority is genuinely uncertain, keep the affected operation blocked; do not infer safe resumption from a failed command alone.

A source-loss recovery uses independently preserved inputs and the same target reconstruction without access to the source. The human operator owns source isolation and production activation under the [service boundary](https://github.com/bartlapp/bartl-app/blob/main/docs/application-contract.md#service-authority-and-promotion); reconstruction must not require a predecessor-exclusion proof or package-owned fencing interface. If the operator cannot establish safe activation, keep production access closed. After an interrupted cutover, inspect actual service state before continuing; do not automatically reactivate the source if the replacement may have accepted writes or produced effects. Do not turn a failed or ambiguous application transition into success by deleting markers, changing status or rolling software back against migrated state.

For stop and removal, follow the selected release's supported procedure and confirm that owned work has drained or ended and dedicated components have actually stopped; a requested state alone is not confirmation. In this architecture, whole-application stop uses durable application-CR intent and includes the dedicated database, unlike setting only the serving component's replicas to zero. Neither stop changes external/shared database intent. Keep finalization machinery alive until it has drained owned work. Retain or destroy data only under the customer's explicit decision, then remove only identified infrastructure and DNS resources. Application removal and infrastructure teardown are separate operations. Replacement restores application data into independent target storage; it does not adopt an old CR, retained volume or controller state. Any retained-state reinstall needs its own supported and qualified procedure, not an inference from this replacement path.

A successor receives administrative control, effective installation configuration, usable release artifacts and licenses, backup history, protected inputs and the operating/acceptance procedures. Confirm that backups and necessary scheduling continue without our services; arrange replacement monitoring, stop old automation and revoke outgoing access. The successor may supply their own tools, but must not invent missing application procedures.

For Git-backed handover, deliver complete local installation and encrypted-store repositories at identified commits, with explicit branches and authorized decryption through the successor's own keyring. Supply URLs and matching `repositoryLocations` only when remote retrieval or synchronization is selected. Have the successor exercise the selected [fresh retrieval path](#retrieve-installation-repositories) and all required protected-input checks; Git access alone is insufficient.
