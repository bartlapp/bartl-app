<a id="operator-workstation"></a>

# Operator manual

For an existing installation, start with [daily operation](#daily-operation). Prepare a new workstation once through [Tools](#tools), [Install and configure](#install-and-configure), [operating identity](#select-the-operating-identity), [native SSH setup](#native-installation-ssh) and [workstation checks](#check-the-workstation). Retrieve retained [repositories](#retrieve-installation-repositories) and [protected inputs](#retrieve-protected-inputs) only where the installation uses them.

Use [Add a service](#add-a-service) for a new service, whether it is the installation's first or fifth deployment. Use [package operation](#package-operation) for an existing deployment and [operation and handover](#operate-and-hand-over-an-installation) for the cross-application sequence. Supplied native cluster access and credential files remain independent alternatives to a `pass` store or installation repository; providers and package READMEs own their additional prerequisites.

## Daily operation

After the one-time workstation setup below, open an ordinary Bash terminal and enter the installation's actual local directory (replace the example path). Review selectors before first `direnv allow` and again before approving changes; no separate operating shell or manual access export is needed.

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

Check the marked context and namespace; an empty namespace means `default`. Native `kubectx`/`kubens` use fzf. A new public-profile session offers contexts without guessing an active cluster; `kubectl` fails locally until selection. For independently supplied kubeconfigs, use the [native access alternative](#use-supplied-cluster-access).

Public-profile context and namespace selections survive installation subdirectory changes and unchanged reloads; package selectors do not override them. To inspect another recorded context without switching:

```bash
read -r -p 'Recorded context to inspect: ' TARGET_CONTEXT
kubectl --context "$TARGET_CONTEXT" get nodes
kubectl --context "$TARGET_CONTEXT" get pods -A
```

Each interactive terminal has its own selection. Use separate prepared terminals for simultaneous targets. Changed installation/access inputs reset selection; re-entering the same unchanged installation can retain it. Always check the target.

For a retained guest alias, use ordinary SSH after the [one-time native setup](#native-installation-ssh):

```bash
ssh c1n1
```

Use the intended VM's recorded alias (`c1n1` means cluster 1, node 1). SSH uses your authorized SSH agent independently of Kubernetes authentication. Unknown or unselected aliases fail closed, not through DNS. Run `exit` in the VM shell to return to the workstation.

Missing access or denied decryption disables Kubernetes visibly, without falling back to personal configuration. Entry never provisions resources, downloads charts or issues/rotates credentials.

Leave installation scope when finished:

```bash
cd "$HOME"
```

At the next prompt, direnv restores the previous environment, which need not be empty. Leaving does not erase retained files or revoke running clients' credentials.

## Add a service

Start with a [prepared workstation](#check-the-workstation), the existing `WORK_DIR`/`installation.yaml` and usable cluster access. Keep the same installation repository and sibling encrypted store for the [local two-repository route](#retain-local-repositories); do not initialize them again. Standalone package use with supplied protected files remains independent of Git, `pass` and the company Customer Journey.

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

Keep the selected cluster instead of copying the README's example `cd`. Use its native stable acquisition once and retain the resolved version and matching release procedure. Replace its example assignments with your choices once; its new-instance checks refuse occupied deployment and service keys before writing. The package records configuration, artifact and deployment choices in the same inventory and creates the selector.

For the local two-repository route, retain required protected inputs through [Retain a protected input](#retain-a-protected-input) as they are supplied or issued, before their first use. Reuse the installation's existing inventory bindings and encrypted store.

Follow that release procedure through declared dependencies, including TLS when required, native `helm install` and useful acceptance through the real access path. Prepare providers before consumers: if a selected Bartl provider is missing, repeat Add a service for it first, then continue the consumer through its retained package inputs. Compatible external dependencies need no additional Bartl service.

Return with retained configuration/selectors, independently usable protected inputs and useful application behavior. For the local two-repository route, [review and commit changes in those same repositories](#retain-local-repositories) and read back newly required protected entries through their retained references without printing credentials. No fresh-clone acceptance is repeated for each addition. Continue with [package operation](#package-operation); successor retrieval belongs to [handover](#operate-and-hand-over-an-installation).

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

This URL convention applies to the Bartl packages published from `bartlapp` to GHCR. For another package source, use the procedure retained with that exact artifact. Do not select `main`, a newer release or a second version list for an existing deployment. Use the README's resumption, status, stop/start, capture, configuration, recovery or removal procedure as appropriate. Ordinary runtime control does not require downloading a chart; acquire artifacts only when its procedure requires them. For replacement, select the destination release explicitly and follow [the service sequence](#operate-and-hand-over-an-installation).

After interruption, use the owner's status/retry procedure with recorded choices. Preserve partial resource identities and credentials until reconciliation or authorized disposal; do not rebootstrap or replace a target to hide uncertain progress. The [state and execution boundary](application-contract.md#state-and-execution) distinguishes an operation failure from damaged application state.

Use package commands with their explicit `--context "$KUBE_CONTEXT"` and namespace targets. Confirm useful application behavior over the real access path, not just readiness. Base [working selectors](https://github.com/bartlapp/base-k3s/blob/main/README.md#reconstruct-working-selectors) own directory layout and metadata; machine administration uses the selected provider procedure and retained `base/` selector.

## Tools

Prepare these tools once per workstation; select only the dependencies needed by the installation's access path.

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

For interactive public-profile access, install `kubectx` (which includes `kubens`) and `fzf` (`brew install kubectx fzf` on macOS). Configure the following once in the interactive Bash startup (`~/.bashrc`, also sourced by `~/.bash_profile` for login Bash). For pass-backed access, configure `GNUPGHOME` there to the actual authorized keyring selected below. The shell identifier must be initialized before the normal direnv hook:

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

Open an ordinary terminal after workstation setup. Base's direnv loader selects installation and deployment access, replaces personal Kubernetes/store selection and clears inherited native Helm and Hetzner target/authentication overrides. It preserves your configured GPG keyring and SSH agent. No clean-shell command or daily environment reset is required. Enter the selected machine's `base/` directory for provider administration: Base obtains that provider's recorded credential and reselects it on reload. Ordinary Kubernetes and SSH scopes do not load provider credentials. Missing provider access fails visibly without using an inherited token; leaving restores the previous environment.

For a `pass` store, prepare your own GPG identity once and configure its `GNUPGHOME` in the same Bash startup. Each authorized operator needs the recipient public keys and their own usable private key; never share private keys. Directory entry selects the installation's store from `credentials.passStore`, checks decryption and refuses missing access rather than using a personal store. On macOS, configure a terminal-independent prompt with `pinentry-program` in that keyring's `gpg-agent.conf`, using the actual installed path (commonly `/opt/homebrew/bin/pinentry-mac` on Apple Silicon), then reload that dedicated agent. A sandbox needs access to its selected keyring and agent sockets, not another operator's personal keyring.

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

Keep the matching private SSH key in your own custody, available through your authorized agent (inspect loaded identities with `ssh-add -l`). Base owns the [generated alias bindings](https://github.com/bartlapp/base-k3s/blob/main/README.md#native-ssh-and-public-trust). Rebind absolute paths through its access preparation when moving workstation; do not weaken host-key verification. The reviewed loader selects the installation's `ssh.config`; without it, the fallback prevents `cNnM` aliases from resolving through DNS or another installation. Other hostnames retain ordinary SSH behavior.

After entering the installation and waiting for direnv, inspect effective configuration before connecting:

```bash
ssh -G c1n1 | grep -E '^(hostname|user|identityfile|userknownhostsfile|stricthostkeychecking|proxycommand) '
env -u BARTL_SSH_CONFIG ssh -G c1n1 | grep -E '^(hostname|proxycommand) '
ssh c1n1
```

The selected alias must show its intended host, user, public identity, ordinary per-user known_hosts and `StrictHostKeyChecking ask`. The unselected check must show `installation-alias-unavailable.invalid` and `/usr/bin/false`; stop if it does not. For every installation, SSH uses Trust on First Use (TOFU): on the first interactive connection, match the selected endpoint and resource with the intended target, then accept the first presented host key at the ordinary SSH prompt. No independent console or fingerprint channel is required. TOFU does not exclude a man-in-the-middle attack on that initial connection. OpenSSH retains trust in your `~/.ssh/known_hosts`; a changed-key warning must stop the connection. Never automatically remove or reset an existing entry, disable checking or blindly accept a key. Establish this trust before running checks with `BatchMode=yes` and `StrictHostKeyChecking=yes`. This applies to Proxmox, every VM and application SSH such as Forgejo, not only the reference installation. Authentication-key and GPG identity verification remain unchanged. Do not export host keys or maintain installation-specific known_hosts copies. Alias numbering is installation-local, not a global machine identity.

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

For interactive public-profile access, also check `command -v kubectx`, `command -v kubens` and `command -v fzf`, then perform [daily context selection and API checks](#daily-operation).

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

After these checks, prepare [supplied native access](#use-supplied-cluster-access) or [retrieve retained repositories](#retrieve-installation-repositories), then verify the access required by the operation. Supplied protected files can continue directly through the selected package's access procedure.

Never commit plaintext tokens or secret-bearing kubeconfigs to Git. Reviewed public access may be retained with installation configuration. Keep supplied native credential files protected with restricted permissions, and preserve independently needed inputs before any authorized disposal.

## Working files and context

For an existing installation, use its retained absolute `WORK_DIR`; the loader derives `VALUES="$WORK_DIR/installation.yaml"`. A new standalone Base installation selects `WORK_DIR_ROOT` (default `$HOME/bartl`) and creates `$WORK_DIR_ROOT/$CUSTOMER_ID/${INSTALLATION_ID}-installation`. Neither working files nor supplied credentials require a Git repository.

Retain `installation.yaml`, reviewed root/cluster/deployment selectors and, for Base machine administration, `base/.envrc`. Preserve protected access independently of the covered failure. Base owns [selector reconstruction](https://github.com/bartlapp/base-k3s/blob/main/README.md#reconstruct-working-selectors), [loader behavior](https://github.com/bartlapp/base-k3s/blob/main/README.md#selection-reload-and-failures) and [native SSH derivation](https://github.com/bartlapp/base-k3s/blob/main/README.md#native-ssh-and-public-trust); use those procedures to prepare missing local files, not to recreate infrastructure.

For package work, [select the retained deployment](#package-operation). `CHART` is a disposable unpacked cache at `packages/<package>/<version>`: acquire the exact recorded artifact only when the package procedure requires it. Ordinary runtime control needs no chart. Rendered connections and native access files are derived working copies, not competing configuration or durable custody. Git-backed installations track reviewed selectors but exclude plaintext credentials and disposable runtime files.

### Retain local repositories

For the local Git/pass operating route, retain the installation as a local Git repository and its encrypted `pass` store as a separate sibling Git repository selected by `credentials.passStore`. Both must exist before provisioning; neither needs an `origin`, another Git remote or `repositoryLocations`. Other operators may use the independently supplied-input paths documented here and in the packages.

Review and commit the required nonsecret installation configuration and encrypted inputs locally before relying on them. Native `pass` operations may already commit store changes; verify both repositories contain the intended committed inputs, without plaintext credentials, private keys or disposable working files. Reconcile and commit new resource observations as the owning procedure records them. A local commit is not an upload: publishing or synchronizing either repository is a separate authorized operation and may be arranged later.

Use [fresh local retrieval](#retrieve-local-repositories) to check retained commits and decryption. Custody and backup must independently satisfy the installation's agreed failure and data-loss boundary; a second directory or Git history on the same host is not an independent backup. No particular remote service or backup destination follows from this local operating route.

### Optional pass-backed public profiles

Use Base's [Enable public Kubernetes profiles](https://github.com/bartlapp/base-k3s/blob/main/README.md#enable-public-kubernetes-profiles) once to retain public cluster access and encrypted authentication, then follow [daily operation](#daily-operation). Review the recorded server, CA and credential references before approval: they determine where credentials are sent. Base owns the access schema, generated files, authentication binding and failure behavior.

This mode is optional. The [supplied-kubeconfig path](#use-supplied-cluster-access) remains independent of `pass`.

## Use supplied cluster access

Use this path to prepare local access to a compatible existing cluster, without provisioning or adopting its infrastructure. Obtain its native kubeconfig from the cluster administrator and the public context loader through [Get the Base recipe](https://github.com/bartlapp/base-k3s/blob/main/README.md#get-the-base-recipe), stopping after the checkout sets `BASE_REPO`. The cluster administrator supplies the selected packages' runtime, storage, ingress, TLS, capacity and installation permissions. Kubernetes access does not imply provider access or infrastructure-administration authority.

In direnv-hooked Bash, select the installation directory, cluster key and supplied access file:

```bash
export WORK_DIR="$HOME/bartl/acme/acme-installation"
export TARGET_CLUSTER=cluster-1
export SUPPLIED_KUBECONFIG=/protected/supplied-kubeconfig
```

### Register a supplied cluster

Use this for a new cluster entry. If you already have a complete `installation.yaml` with the cluster and matching kubeconfig context recorded, skip to [Prepare supplied native access](#prepare-supplied-native-access). Do not reconstruct or replace an existing entry.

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

The entry retains access only. Its context name derives from customer, installation and cluster key, so independent supplied contexts named `default` do not collide. The supplied original is unchanged; only the protected working copy below is renamed. Existing services, deployments, providers and other clusters remain unchanged. Validate the record with the [installation validator](https://github.com/bartlapp/bartl-app#validate-an-installation-record), then continue below.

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

At the next prompt, prepare the new cluster selector and retain only the selected context from the supplied kubeconfig. Native flattening embeds referenced certificate/key files so that access does not depend on their original locations. For a complete supplied record, the source context already has its recorded name; registration above retains the chosen `SUPPLIED_CONTEXT` until this copy is prepared. This is a new selector, not an overwrite procedure:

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

At the next prompt, check the supplied cluster through its protected native working copy. Until retention, the installation's public profile may contain only its other clusters, not this new context:

```bash
kubectl --kubeconfig "$CLUSTER_WORK_DIR/kubeconfig" --context "$KUBE_CONTEXT" get --raw=/readyz
kubectl --kubeconfig "$CLUSTER_WORK_DIR/kubeconfig" --context "$KUBE_CONTEXT" get nodes,storageclass
```

For already prepared native access, enter its retained cluster directory and run those checks; do not repeat preparation. For retained pass-backed access, use [daily operation](#daily-operation) instead, without recreating a plaintext kubeconfig. Continue with the selected package's prerequisites. Its ingress must preserve real client addresses wherever application admission uses source-IP allowlists. The cluster administrator owns provisioning, provider networking and removal. No machine selector or provider credentials are needed here.

For the local two-repository handover, prepare the approved sibling store through [Select the operating identity](#select-the-operating-identity), then follow Base's [Retain first or existing native access](https://github.com/bartlapp/base-k3s/blob/main/README.md#retain-first-or-existing-native-access) with `SOURCE_KUBECONFIG="$CLUSTER_WORK_DIR/kubeconfig"`. It derives public CA trust/namespace from this same selected context and pairs it with encrypted token or client-certificate/key authentication. Verify daily access before removing the disposable plaintext copy, then [retain both local repositories](#retain-local-repositories). No provider operation is part of this handoff. Unsupported plugin-only authentication stops here until the administrator supplies supported access.

The standalone alternative remains the complete supplied installation record and protected native kubeconfig, without `pass` or Git. Retain the reviewed selectors and complete protected access independently. Do not remove that native kubeconfig unless another supported access path has been retained and verified.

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

For a working handover or day-2 acceptance, go directly to [Local operational checkout](#local-operational-checkout) or [Remote operational checkout](#remote-operational-checkout), then [Verify the operational checkout](#verify-the-operational-checkout). Retrieve and check that one operational pair; no preliminary `CHECK` copies are required. The inspection-only path below is for checking retained bytes without activating the delivered code.

### Inspection-only retrieval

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

For inspection only, create fresh copies with independent Git objects, not local hardlinks, and remove the clone-created `origin` so the result does not imply a synchronization arrangement. If you need a working installation, skip this block and use [Local operational checkout](#local-operational-checkout) instead:

```bash
[[ "$INSTALLATION_SOURCE" = /* && "$SECRETS_SOURCE" = /* ]] &&
CHECK=$(mktemp -d) &&
git clone --no-local --branch "$INSTALLATION_BRANCH" --single-branch "$INSTALLATION_SOURCE" "$CHECK/installation" &&
git -C "$CHECK/installation" remote remove origin &&
git clone --no-local --branch "$SECRETS_BRANCH" --single-branch "$SECRETS_SOURCE" "$CHECK/secrets" &&
git -C "$CHECK/secrets" remote remove origin
```

Continue only after both copies succeed, then perform the [commit, recipient and decryption checks](#retrieve-installation-repositories) above. This tests retrieval of committed inputs, not recovery after losing the source host. Deliver complete repositories through the authorized custody channel when another host or operator needs them, with decryption independently available through their own keyring.

#### Local operational checkout

For a working installation, select an absent absolute `WORK_DIR` and the supplied absolute `INSTALLATION_SOURCE`, `SECRETS_SOURCE` and their explicit branches. Start here directly, without creating inspection copies. The inventory selects the sibling store name, not a remote:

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

For inspection only, clone the supplied branches into a fresh directory. If you need a working installation, skip this block and use [Remote operational checkout](#remote-operational-checkout) instead:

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

#### Remote operational checkout

For a working installation, select an absent absolute `WORK_DIR` and use the handover's `INSTALLATION_REMOTE` and `INSTALLATION_BRANCH`. Start here directly, without creating inspection copies. This derives the sibling store and its remote/branch from the retrieved inventory:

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

Continue only after both clones succeed, then [verify this operational checkout](#verify-the-operational-checkout). Existing destinations are not overwritten or adopted; inspect them before deciding how to resume, preserving any successful clone if a later step failed. Independently retained repositories, artifacts, backup history, keys and access must survive the covered failure; remotes on the installation's own host do not establish host-loss protection.

### Verify the operational checkout

Use the same `WORK_DIR` and exported `PASSWORD_STORE_DIR` just retrieved above. Handover supplies the full expected `EXPECTED_INSTALLATION_REVISION` and `EXPECTED_SECRETS_REVISION`, the approved public recipient file as `APPROVED_RECIPIENTS_FILE`, and the protected input references needed for the intended operation. For verification of newly retained local inputs, take the revisions and recipient file from those exact source repositories. Use your selected usable `GNUPGHOME`; do not activate the loader until these checks succeed.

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

Review the retained root loader and inventory access bindings, then approve this checkout:

```bash
cd "$WORK_DIR"
cat .envrc
direnv allow
```

At the next prompt, use [daily operation](#daily-operation) in this same `WORK_DIR` to select the intended retained context/namespace and check its actual nodes and workloads. Use [package operation](#package-operation) for the agreed service checks and [scoped protected-input retrieval](#retrieve-protected-inputs) where that operation needs native files. Base activation derives public access files; [reconstruct working selectors](https://github.com/bartlapp/base-k3s/blob/main/README.md#reconstruct-working-selectors) from YAML if they were not retained, without provisioning anything. No second clone or change of custody is part of this acceptance path. Keep plaintext working files out of both repositories.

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
