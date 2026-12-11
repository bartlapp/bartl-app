# Operator manual

For an existing installation, use [daily operation](#daily-operation), [Add a service](#add-a-service) or [package operation](#package-operation). Prepare a workstation [once](#one-time-workstation-preparation); retrieve [repositories](#retrieve-installation-repositories) and [protected inputs](#retrieve-protected-inputs) only when needed.

Supplied cluster access and credential files remain independent alternatives to Git and `pass`. Providers and package READMEs own their prerequisites and resource-changing procedures; [operation and handover](#operate-and-hand-over-an-installation) coordinates them.

## Daily operation

In an ordinary Bash terminal on a prepared workstation, enter the installation's actual directory. Review selectors before first `direnv allow` and before approving changes:

```bash
cd /actual/path/to/customer-installation
```

Wait for the next prompt so direnv activates the installation. It checks the retained Kubernetes credentials; unlock your prepared GPG identity through Pinentry if prompted. With [public profiles prepared](#optional-pass-backed-public-profiles), choose the interactive cluster and namespace:

```bash
kubectx
kubens
kubectl config get-contexts
kubectl get nodes
kubectl get pods
kubectl get pods -A
```

Check the marked context and namespace (empty means `default`). Native `kubectx`/`kubens` use fzf; no cluster is selected in a new public-profile session. For supplied kubeconfigs, use [native access](#use-supplied-cluster-access).

Public-profile selections survive subdirectory changes and unchanged reloads independently of package selectors. To inspect another recorded context without switching:

```bash
read -r -p 'Recorded context to inspect: ' TARGET_CONTEXT
kubectl --context "$TARGET_CONTEXT" get nodes
kubectl --context "$TARGET_CONTEXT" get pods -A
```

Each interactive terminal has its own selection; use two prepared terminals for simultaneous targets. Changed installation/access inputs reset selection, while unchanged re-entry can retain it. Always check the target.

For a retained guest alias, use ordinary SSH after the [one-time native setup](#native-installation-ssh):

```bash
ssh c1n1
```

Use the recorded VM alias (`c1n1` means cluster 1, node 1) and `exit` to return. SSH uses your authorized agent independently of Kubernetes authentication; unknown or unselected aliases fail closed rather than through DNS.

Missing access or denied decryption disables Kubernetes without falling back to personal configuration. Directory entry changes local context only; it never provisions resources, downloads charts or issues credentials.

Leave installation scope when finished:

```bash
cd "$HOME"
```

At the next prompt direnv restores the previous environment. Leaving neither deletes working files nor revokes running clients' credentials.

## Add a service

For a first or additional service, start with a [prepared workstation](#check-the-workstation), existing `WORK_DIR`/`installation.yaml` and usable cluster access. Reuse the same installation repository and sibling encrypted store on the [local two-repository route](#retain-local-repositories); do not initialize them again. Standalone supplied-input operation remains independent of Git, `pass` and the company Customer Journey.

Enter the actual installation root in direnv-hooked Bash, as in [daily operation](#daily-operation), and wait for the next prompt. List its recorded clusters and choose the intended target once:

```bash
yq -r '.clusters | keys | .[]' "$VALUES"
read -r -p 'Cluster key for the new service: ' TARGET_CLUSTER
export TARGET_CLUSTER
```

Resolve only that recorded cluster's prepared selector; a missing cluster or selector stops locally without creating anything:

```bash
TARGET_DIR=$(
  yq -e '.clusters[strenv(TARGET_CLUSTER)] != null' "$VALUES" >/dev/null || exit 1
  TARGET_DIR="$WORK_DIR/clusters/$TARGET_CLUSTER"
  test -f "$TARGET_DIR/.envrc" || exit 1
  printf '%s\n' "$TARGET_DIR"
) && cd "$TARGET_DIR"
```

Wait for the next prompt, then check `printf 'cluster=%s context=%s\n' "$CLUSTER_ID" "$KUBE_CONTEXT"` and `kubectl --context "$KUBE_CONTEXT" get nodes,storageclass`. Confirm the selected package's supported cluster profile, not just API access.

For a missing or incompatible cluster, prepare [supplied cluster access](#use-supplied-cluster-access) or authorized new infrastructure through the public [Base installation](https://github.com/bartlapp/base-k3s/blob/main/README.md). Preserve the existing record/store and unrelated entries, skipping new-installation initialization. Return with the chosen cluster recorded and its selector/access usable.

Choose the service's owning new-installation procedure:

| Service   | Package entry point                                                                                                                                          |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Keycloak  | [Install a new deployment](https://github.com/bartlapp/bartl-keycloak/blob/main/README.md#install-a-new-deployment)                                          |
| Restic    | [Prerequisites and release](https://github.com/bartlapp/bartl-restic/blob/main/README.md#prerequisites-and-release)                                          |
| Paperless | [Select cluster access and obtain the release](https://github.com/bartlapp/bartl-paperless/blob/main/README.md#select-cluster-access-and-obtain-the-release) |
| Forgejo   | [Supported profile and release](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#supported-profile-and-release)                                 |

Keep the selected cluster instead of copying the README's example `cd`. Resolve its native stable release once and use that matching release procedure. Replace example assignments with your choices; its checks refuse occupied service/deployment keys before writing configuration and selectors.

On the local two-repository route, [retain protected inputs](#retain-a-protected-input) as supplied or issued, before first use.

Follow the package through dependencies, TLS when required, native `helm install` and useful acceptance through the real access path. Prepare providers before consumers: add a missing selected Bartl provider first, then resume its consumer. Compatible external dependencies need no Bartl service.

On the local route, [review and commit changes in those same repositories](#retain-local-repositories), and read back newly required protected entries without printing credentials. Do not repeat fresh-clone acceptance for each addition. Continue with [package operation](#package-operation); independent successor retrieval belongs to [handover](#operate-and-hand-over-an-installation).

## Package operation

Enter the retained installation root as in [daily operation](#daily-operation) and wait for the next prompt. Package commands use explicit deployment targets; no interactive `kubectx`/`kubens` selection is required. List deployment keys from the inventory and choose one:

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

For these GHCR-published Bartl packages, open the printed exact-version README, not `main` or a newer release. For other sources use the procedure retained with that artifact. Follow its status, stop/start, capture, configuration, recovery or removal entry. Ordinary runtime control needs no chart download; acquire artifacts only when required. For replacement, select the destination release explicitly and follow [the service sequence](#operate-and-hand-over-an-installation).

After interruption, use the owner's status/retry procedure with recorded choices. Preserve partial resource identities and credentials until reconciliation or authorized disposal; do not rebootstrap or replace a target to hide uncertain progress. The [state and execution boundary](application-contract.md#state-and-execution) distinguishes an operation failure from damaged application state.

Use explicit package context/namespace targets and verify useful behavior over the real access path. Missing selectors are prepared through Base's [reconstruction procedure](https://github.com/bartlapp/base-k3s/blob/main/README.md#reconstruct-working-selectors), without provisioning; machine administration uses the provider procedure and retained `base/` selector.

## One-time workstation preparation

Follow tools, shell configuration, identity, SSH (when used) and checks below. Existing qualified workstations start at daily or package operation, not here.

### Tools

Install only the dependencies needed by the selected access path.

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

### Install and configure

Use the platform package manager or official distributions. On macOS with Homebrew, install missing tools without blindly upgrading a qualified toolchain:

```bash
brew install bash direnv yq jq kubernetes-cli
```

This command does not pin versions. Select [Helm 4.3.2](https://github.com/helm/helm/releases/tag/v4.3.2) and a [kubectl version compatible with the target cluster](https://kubernetes.io/docs/tasks/tools/) explicitly. macOS supplies SSH, curl, dig and LibreSSL. On Linux, use distribution packages where they meet the requirements, otherwise use official release binaries.

For Git-backed operations, install Git (`brew install git`) and check `git --version`; for SSH connections, check `ssh -V`. For Hetzner resource operations, install `hcloud` (`brew install hcloud`). For a `pass` store, install `pass`, GnuPG and a usable pinentry (`brew install pass gnupg pinentry-mac` on macOS).

For interactive public-profile access, install `kubectx` (which includes `kubens`) and `fzf` (`brew install kubectx fzf` on macOS). Configure the following once in the interactive Bash startup (`~/.bashrc`, also sourced by `~/.bash_profile` for login Bash). For pass-backed access, configure `GNUPGHOME` there to the actual authorized keyring selected below. The shell identifier must be initialized before the normal direnv hook:

```bash
if [[ $- == *i* ]]; then
  export BARTL_SHELL_SESSION="$$-$(openssl rand -hex 16)"
  eval "$(direnv hook bash)"
fi
```

Keep this initialization before the direnv hook, never inside `.envrc`. On managed workstations update the authoritative shell configuration, not generated dotfiles. Start a new Bash or tmux pane; existing sessions need not be terminated.

For GitHub, install `gh` if missing (`brew install gh` on macOS). Supply `GH_TOKEN`/`GITHUB_TOKEN`, or authenticate with `gh auth login --hostname github.com`.

On macOS, if the supplied `openssl` fails the capability checks below, install and select Homebrew's OpenSSL:

```bash
brew install openssl@3
export PATH="$(brew --prefix openssl@3)/bin:$PATH"
```

### Verification and recovery clients

Install native Restic only on a host selected for manual repository inspection or file recovery. The reference walkthrough [prepares that client on A](reference-installation/applications.md#prepare-the-verification-client-on-a), not on the workstation; application capture/reconstruction uses the packages.

### Select the operating identity

Base replaces personal Kubernetes/store selection and inherited Helm/Hetzner target overrides while preserving your GPG keyring and SSH agent. Provider administration requires the selected machine's `base/` scope; ordinary Kubernetes and SSH scopes do not load provider credentials. Missing provider access stops without an inherited-token fallback. No daily environment reset is needed.

For `pass`, configure your own usable `GNUPGHOME` in Bash startup and obtain approved recipient public keys. Never share private keys. On macOS, set `pinentry-program` in that keyring's `gpg-agent.conf` to the installed terminal-independent prompt (commonly `/opt/homebrew/bin/pinentry-mac`), then reload its dedicated agent. A sandbox needs this keyring and its sockets, not another operator's keyring.

The loader selects the sibling store from `credentials.passStore`; use retained `passEntry` references, not personal-store defaults. Keep private GPG/SSH keys outside both repositories and application data/backups on their designated storage.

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

### Native installation SSH

Base derives root `ssh.config` and public identities from recorded `sshAccess` bindings. Review the inventory, generated config, `Match exec` commands and referenced files before inclusion: OpenSSH configuration can execute outside direnv scope. Do not Include unchecked globs or optional environment variables (OpenSSH expands them even in inactive `Match`).

Add the reviewed absolute installation path and alias fallback to `~/.ssh/config`, before generic `Host *` defaults (OpenSSH uses the first value):

```sshconfig
Include /home/operator/bartl/acme/acme-installation/ssh.config

Match originalhost c*n* exec "printf '%%s' '%n' | grep -Eq '^c[0-9]+n[0-9]+$'"
    HostName installation-alias-unavailable.invalid
    ProxyCommand /usr/bin/false
Match all
```

Keep your private key in your authorized agent (`ssh-add -l`). Base owns [alias generation and path rebinding](https://github.com/bartlapp/base-k3s/blob/main/README.md#native-ssh-and-public-trust) when moving workstation. The loader selects its reviewed config; without it `cNnM` aliases must fail closed. Other hostnames retain ordinary SSH behavior.

After entering the installation and waiting for direnv, inspect effective configuration before connecting:

```bash
ssh -G c1n1 | grep -E '^(hostname|user|identityfile|userknownhostsfile|stricthostkeychecking|proxycommand) '
env -u BARTL_SSH_CONFIG ssh -G c1n1 | grep -E '^(hostname|proxycommand) '
ssh c1n1
```

Require the intended host/user/public identity, ordinary per-user known_hosts and `StrictHostKeyChecking ask`; the unselected check must show `installation-alias-unavailable.invalid` and `/usr/bin/false`. Stop on mismatch. For first interactive contact, match the endpoint/resource with the intended target and accept its first presented key at the native prompt (TOFU). No separate fingerprint channel is required; initial man-in-the-middle risk remains. A changed-key warning stops connection: never reset entries, disable checking or blindly accept keys. Establish first contact before `BatchMode=yes`/`StrictHostKeyChecking=yes` checks. This applies to providers, VMs and application SSH such as Forgejo. Trust stays in ordinary `~/.ssh/known_hosts`, not inventory or exported copies; GPG/authentication-key identity checks are unchanged.

### Check the workstation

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

For interactive public-profile access, also check `command -v kubectx`, `command -v kubens` and `command -v fzf`, then perform [daily context selection and API checks](#daily-operation).

#### Hetzner operations

Before creating or administering Hetzner resources:

```bash
command -v hcloud || exit 1
hcloud version
```

#### Encrypted pass store

Only when retaining or retrieving credentials through `pass`:

```bash
for tool in pass gpg gpg-agent; do
  command -v "$tool" || exit 1
done
```

Select the authorized store and keyring as above. Verify actual decryption through the installation's access procedure; binary availability does not prove access to the private key or a working pinentry.

#### GitHub repository administration

Only when creating or administering GitHub repositories (not for anonymous chart downloads):

```bash
gh --version
gh api user --jq .login
```

After these checks, prepare [supplied native access](#use-supplied-cluster-access) or [retrieve retained repositories](#retrieve-installation-repositories), then verify the access required by the operation. Supplied protected files can continue directly through the selected package's access procedure.

Never commit plaintext tokens or secret-bearing kubeconfigs to Git. Reviewed public access may be retained with installation configuration. Keep supplied native credential files protected with restricted permissions, and preserve independently needed inputs before any authorized disposal.

## Working files and context

Use the retained absolute `WORK_DIR`; the loader derives `VALUES="$WORK_DIR/installation.yaml"`. Base's [new-installation procedure](https://github.com/bartlapp/base-k3s/blob/main/README.md#create-a-new-installation) owns initial directory/record creation.

Retain the record and reviewed root/cluster/deployment selectors, plus `base/.envrc` for machine administration. Base owns [missing-selector reconstruction](https://github.com/bartlapp/base-k3s/blob/main/README.md#reconstruct-working-selectors), [loader behavior](https://github.com/bartlapp/base-k3s/blob/main/README.md#selection-reload-and-failures) and [native SSH derivation](https://github.com/bartlapp/base-k3s/blob/main/README.md#native-ssh-and-public-trust). Rendered connections, native access files and `packages/<package>/<version>` caches are disposable working copies; keep plaintext credentials and generated files out of installation Git.

### Retain local repositories

For the local Git/pass operating route, retain the installation as a local Git repository and its encrypted `pass` store as a separate sibling Git repository selected by `credentials.passStore`. Both must exist before provisioning; neither needs an `origin`, another Git remote or `repositoryLocations`. Other operators may use the independently supplied-input paths documented here and in the packages.

Review and commit the required nonsecret installation configuration and encrypted inputs locally before relying on them. Native `pass` operations may already commit store changes; verify both repositories contain the intended committed inputs, without plaintext credentials, private keys or disposable working files. Reconcile and commit new resource observations as the owning procedure records them. A local commit is not an upload: publishing or synchronizing either repository is a separate authorized operation and may be arranged later.

Use [fresh local retrieval](#retrieve-local-repositories) to check retained commits and decryption. Custody and backup must independently satisfy the installation's agreed failure and data-loss boundary; a second directory or Git history on the same host is not an independent backup. No particular remote service or backup destination follows from this local operating route.

### Optional pass-backed public profiles

Use Base's [Enable public Kubernetes profiles](https://github.com/bartlapp/base-k3s/blob/main/README.md#enable-public-kubernetes-profiles) once to retain public cluster access and encrypted authentication, then follow [daily operation](#daily-operation). Review the recorded server, CA and credential references before approval: they determine where credentials are sent. Base owns the access schema, generated files, authentication binding and failure behavior.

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

For prepared native access, enter its cluster directory and run these checks without repeating preparation. For retained pass-backed access use [daily operation](#daily-operation), not a recreated plaintext kubeconfig. Continue with package prerequisites, including preservation of real client addresses for source-IP allowlists. Provisioning/networking/removal remain with the external administrator.

For local two-repository handover, use the [prepared sibling store/keyring](#select-the-operating-identity) and Base's [native-access retention](https://github.com/bartlapp/base-k3s/blob/main/README.md#retain-first-or-existing-native-access) with `SOURCE_KUBECONFIG="$CLUSTER_WORK_DIR/kubeconfig"`. Verify daily access before removing that disposable plaintext copy and [retaining both repositories](#retain-local-repositories). Unsupported authentication requires administrator-supplied supported access, not a provider operation.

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

Run the [read-only validator](../README.md#validate-an-installation-record) for references and safe destinations; it cannot establish package input completeness. Use the [prepared keyring and selected store](#select-the-operating-identity); never print decrypted values to terminal, logs or Git. Choose required names once and check all before retrieving any:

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

In [public-profile mode](#optional-pass-backed-public-profiles), Kubernetes invokes `pass` directly: do not decrypt ExecCredential entries into kubeconfig files. Base derives public CA trust files without secret retrieval; SSH uses ordinary known_hosts through [native setup](#native-installation-ssh).

## Retrieve installation repositories

Choose [local retrieval](#retrieve-local-repositories) or explicitly authorized [remote retrieval](#retrieve-remote-repositories). Handover supplies sources, branches, full expected revisions, approved recipient identities and required input references; do not infer them from forge namespaces or default branches.

Retrieve one sibling pair and [verify it](#verify-the-operational-checkout) before activation. Inspection-only checks use this same path but stop before loader approval; no separate check-clone procedure is needed. Cloning and checking retained bytes never authorizes provisioning or remote writes.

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

For inspection only, stop here without approving or entering the cloned loader. Compare required bytes silently if needed; retain the copies until inspection is complete. For operation, review the root loader and inventory access bindings, then approve this same checkout:

```bash
cd "$WORK_DIR"
cat .envrc
direnv allow
```

At the next prompt, follow [daily operation](#daily-operation) for actual node/workload checks, [package operation](#package-operation) for agreed service acceptance and [protected-input retrieval](#retrieve-protected-inputs) where native files are required. If selectors were not retained, use Base's [local reconstruction](https://github.com/bartlapp/base-k3s/blob/main/README.md#reconstruct-working-selectors), not provisioning. No second clone is required.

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

Establish Base or [supplied cluster access](#use-supplied-cluster-access), then [add selected services](#add-a-service) in dependency order. The [reference walkthrough](reference-installation/README.md) is a worked composition, not a mandatory service list.

During operation, check application health, certificates, backup outcomes/age, required independent replication and storage/staging capacity. Assign alert delivery/response through a path surviving the covered failure. Configure authorized retention/maintenance through the backup owner's procedure; chart installation alone supplies neither monitoring nor qualified automatic retention.

For a planned replacement upgrade, select the deployment through [package operation](#package-operation) and open its exact-version recovery/replacement procedure. Package READMEs own executable capture, target preparation, acceptance, interruption and removal commands. Coordinate them in this order:

1. Select the destination release and supported target; preserve configuration, compatible artifacts and independently usable recovery inputs. Confirm capacity, permitted interruption and data loss.
2. Close production access and quiesce source writers/background work through the package. Keep capture prerequisites (including the database) available until final consistent backup verification; then leave the source ordinarily stopped without briefly resuming writers.
3. Install the independent target from that point and verify data, identity, dependencies and useful behavior with production access withheld.
4. Establish source exclusion and activate production through the package's documented access controls. DNS changes or unreachability alone do not retire a source. Perform new work through production access and produce another usable backup.
5. Remove the stopped predecessor only under its data-retention decision and supported package procedure; infrastructure/DNS teardown is separate.

For source loss, use the same target procedure with independently retained inputs, without source access. [Source isolation and activation](application-contract.md#service-authority-and-promotion) remain operator-owned; unsafe activation stays blocked, not target reconstruction. After interruption inspect actual state before resuming. Never automatically reactivate a source if the target may have accepted work/effects, or clear markers to hide an ambiguous transition. Abandonment before such effects uses the package's target-stop and explicit source-start procedure, not source uninstall.

For stop/removal, require confirmed drainage and dedicated-component stop, not merely requested intent. Keep finalization machinery alive until its owned work ends; do not stop external/shared services. Retain or destroy data only under explicit customer authorization. Retained-state reinstall requires its own supported package procedure.

A successor receives administrative control, effective configuration, usable artifacts/licenses, backup history, protected inputs and operating procedures. Confirm continued backups/scheduling and replacement monitoring, stop outgoing automation and [change access](#change-an-operators-access). For Git-backed handover, supply both complete repositories at exact commits/branches and recipients usable through the successor's own keyring; include URLs/`repositoryLocations` only for selected remote retrieval. Have the successor [retrieve and verify](#retrieve-installation-repositories) required inputs and useful service behavior. Git access alone is insufficient.
