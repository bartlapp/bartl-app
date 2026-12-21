# Operator manual

One manual for the operator workstation: daily operation, adding and working with a service, one-time preparation, supplied cluster access, protected inputs, retained repositories and access changes.

## Daily operation

In an ordinary Bash terminal on a prepared workstation, enter the installation's actual directory. Review direnv context files (`.envrc`) before first `direnv allow` and before approving changes:

```bash
cd /actual/path/to/customer-installation
```

Wait for the next prompt so direnv activates the installation. It checks the retained Kubernetes credentials; unlock your prepared GPG identity through Pinentry if prompted.

For [independently supplied kubeconfig access](#prepare-supplied-native-access), enter its already prepared cluster directory and wait for the next prompt before the Kubernetes commands below.

```bash
kubectx
kubens
kubectl config get-contexts
kubectl get nodes
kubectl get pods
kubectl get pods -A

ssh c1n1    # pattern is cNnM
exit       # return from SSH to the workstation
```

When a service supports scheduled capture, check its backup health through that package's backup procedure before leaving scope: the latest complete recovery point must be recent within the configured schedule. Healthy nodes and pods do not establish backup health; a stale or failed schedule is an operating failure to resolve through the package's procedure.

Leave installation scope when finished:

```bash
cd "$HOME"
```

At the next prompt direnv restores the previous environment. Leaving neither deletes working files nor revokes running clients' credentials.

## Add a service

Enter the installation root as in [daily operation](#daily-operation). At the next prompt, list its clusters and choose the target:

```bash
yq -r '.clusters | keys | .[]' "$VALUES"
read -r -p 'Cluster key for the new service: ' TARGET_CLUSTER
export TARGET_CLUSTER
```

Enter the selected cluster:

```bash
TARGET_DIR=$(
  yq -e '.clusters[strenv(TARGET_CLUSTER)] != null' "$VALUES" >/dev/null || exit 1
  TARGET_DIR="$WORK_DIR/clusters/$TARGET_CLUSTER"
  test -f "$TARGET_DIR/.envrc" || exit 1
  printf '%s\n' "$TARGET_DIR"
) && cd "$TARGET_DIR"
```

At the next prompt, check the selected context, nodes and storage against the package's cluster requirements:

```bash
printf 'cluster=%s context=%s\n' "$CLUSTER_ID" "$KUBE_CONTEXT"
kubectl --context "$KUBE_CONTEXT" get nodes,storageclass
```

Continue with the selected package's new-deployment procedure:

| Package   | New-service entry                                                                                                                                            |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Keycloak  | [Install a new deployment](https://github.com/bartlapp/bartl-keycloak/blob/main/README.md#install-a-new-deployment)                                          |
| Restic    | [Prerequisites and release](https://github.com/bartlapp/bartl-restic/blob/main/README.md#prerequisites-and-release)                                          |
| Paperless | [Select cluster access and obtain the release](https://github.com/bartlapp/bartl-paperless/blob/main/README.md#select-cluster-access-and-obtain-the-release) |
| Forgejo   | [Supported profile and release](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#supported-profile-and-release)                                 |
| Zammad    | [Install a new deployment](https://github.com/bartlapp/bartl-zammad/blob/main/README.md#install-a-new-deployment)                                            |

Continue from this selected cluster directory; the package entry preserves the installation and cluster selection.

Prepare providers before consumers. Continue with the resolved release's matching instructions. For a `pass`-backed installation, [retain its required protected inputs](#retain-a-protected-input) before first use; otherwise follow the package's independent custody procedure. For Git-backed operation, [commit the changed inputs locally](#retain-local-repositories).

Finish the package's acceptance over its real access path, then [work with the service](#work-with-a-service). Prepare [missing cluster access](#use-supplied-cluster-access) before installing.

## Work with a service

Enter the service's retained deployment directory in direnv-hooked Bash:

```bash
cd /actual/path/to/customer-installation/clusters/cluster-1/applications/service
```

Use the retained directory; replacements have their own `applications/<instance>/deployments/<deployment>` directory. Review the deployment context file before first `direnv allow`. At the next prompt, activation selects the recorded target and shows its exact-version instructions. Follow them for status, stop/start, capture, configuration, recovery or removal.

Package commands use the retained explicit context, namespace and release independently of daily `kubectx`/`kubens` selection. Rebuild missing context files through Base's [reconstruction procedure](https://github.com/bartlapp/base-k3s/blob/main/README.md#reconstruct-direnv-context-files).

## One-time workstation preparation

Prepare tools, shell configuration, identity and applicable SSH access once, then run the checks below.

### Tools

Install only the dependencies needed by the selected access path.

| Tool                                                     | Purpose                                                               | Requirement                                                                                                                                                                                    |
| -------------------------------------------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Git                                                      | Obtain source or clone/synchronize configuration and encrypted stores | Only for Git-backed operations                                                                                                                                                                 |
| OpenSSH                                                  | Access hosts or SSH Git remotes                                       | Only for those connections, with an authorized identity                                                                                                                                        |
| GitHub CLI (`gh`)                                        | Create private repositories and inspect access and repository rules   | Only for optional GitHub repository administration; cloning and using repositories needs Git, not `gh`                                                                                         |
| Bash and standard Unix utilities                         | Run explicit access preparation and commissioning commands            | Bash, including when the interactive shell is Zsh                                                                                                                                              |
| direnv                                                   | Select installation and package context                               | Required for the Base recipe; use the [normal shell hook](https://direnv.net/docs/hook.html)                                                                                                   |
| pass                                                     | Read, generate and update encrypted credentials                       | Only when using a `pass` store                                                                                                                                                                 |
| GnuPG, gpg-agent and pinentry                            | Encrypt/decrypt entries and unlock the operator key                   | Only for GPG-backed custody; usable private key and local prompt                                                                                                                               |
| [Mike Farah yq](https://github.com/mikefarah/yq#install) | Read YAML inventory as JSON                                           | Go-based yq v4, not the Python tool of the same name                                                                                                                                           |
| jq                                                       | Query JSON and check operation results                                | jq 1.6 or later                                                                                                                                                                                |
| Node.js and npm                                          | Run the offline installation validator                                | For [inventory validation](../README.md#validate-an-installation-record); satisfy the retained [package.json](../package.json) `engines.node` range, not the exact development/CI `.nvmrc` pin |
| kubectl                                                  | Prepare access files and operate Kubernetes                           | Within one minor version of the target API server                                                                                                                                              |
| kubectx, kubens and fzf                                  | Select interactive Kubernetes context and namespace                   | For interactive public-profile access; native selectors with fuzzy selection                                                                                                                   |
| Helm                                                     | Install and operate application packages                              | Helm 4.x, minimum supported version 4.3.0; select 4.3.2 for new workstation installations                                                                                                      |
| [cmctl](https://cert-manager.io/docs/reference/cmctl/)   | Administer cert-manager and request certificate renewal               | For cert-manager administration and deliberate renewal tests, including the full ACME reference qualification                                                                                  |
| OpenSSL / LibreSSL                                       | Generate credentials and inspect certificates                         | `rand -hex`, `x509` and `crl2pkcs7`                                                                                                                                                            |
| hcloud                                                   | Hetzner project operations                                            | Only when creating or administering Hetzner resources                                                                                                                                          |
| curl and dig                                             | HTTPS client calls and DNS checks                                     | `curl` 7.82 or later for `--json` and `--fail-with-body`; DNS administration uses the selected provider's interface                                                                            |

### Install and configure

Use the platform package manager or official distributions. On macOS with Homebrew, install missing tools without blindly upgrading a qualified toolchain:

```bash
brew install bash direnv yq jq kubernetes-cli
```

This command does not pin versions. Select [Helm 4.3.2](https://github.com/helm/helm/releases/tag/v4.3.2) and a [kubectl version compatible with the target cluster](https://kubernetes.io/docs/tasks/tools/) explicitly. macOS supplies SSH, curl, dig and LibreSSL. On Linux, use distribution packages where they meet the requirements, otherwise use official release binaries.

For Git-backed operations, install Git (`brew install git`) and check `git --version`; for SSH connections, check `ssh -V`. For Hetzner resource operations, install `hcloud` (`brew install hcloud`). For a `pass` store, install `pass`, GnuPG and a usable pinentry (`brew install pass gnupg pinentry-mac` on macOS).

For cert-manager administration and renewal tests, install `cmctl` once through the workstation's existing package management (`brew install cmctl` on Homebrew), then run the [client checks](#cert-manager-administration-and-renewal-tests). On a declaratively managed workstation, add it to that configuration rather than a separate Bartl tools directory. Ordinary automatic renewal is performed by cert-manager in the cluster and does not require this workstation client.

For interactive public-profile access, install `kubectx` (which includes `kubens`) and `fzf` (`brew install kubectx fzf` on macOS). Configure the following once in the interactive Bash startup (`~/.bashrc`, also sourced by `~/.bash_profile` for login Bash). For pass-backed access, configure `GNUPGHOME` there to the actual authorized keyring selected below. The shell identifier must be initialized before the normal direnv hook:

```bash
if [[ $- == *i* ]]; then
  export BARTL_SHELL_SESSION="$$-$(openssl rand -hex 16)"
  eval "$(direnv hook bash)"
fi
```

On managed workstations update the authoritative Bash startup, not generated dotfiles. Start a new Bash or tmux pane to load the configuration.

For optional GitHub repository administration, install `gh` if missing (`brew install gh` on macOS). Supply `GH_TOKEN`/`GITHUB_TOKEN`, or authenticate with `gh auth login --hostname github.com`.

On macOS, if the supplied `openssl` fails the capability checks below, install and select Homebrew's OpenSSL:

```bash
brew install openssl@3
export PATH="$(brew --prefix openssl@3)/bin:$PATH"
```

### Verification and recovery clients

Install native clients once on the operator workstation for the selected package's repository acceptance and the reference qualification's [additional fixtures and comparisons](../records/reference-installation/verification.md#prepare-workstation-fixture-inputs). A remains the reference backup host, not a second root client.

Install only the clients needed by the selected operation; the full reference uses all tools below. Use Bash 5 or later for the reference's arrays and uppercase expansion; macOS's system Bash 3.2 is insufficient. Use Restic, Git with Git LFS 3.x, SQLite 3 with read-only CLI support and PostgreSQL 17 client tools (`pg_restore` must read the selected Paperless and Zammad dump versions). Obtain native macOS arm64 distributions on Apple Silicon, not Linux amd64 binaries. On macOS, install missing tools:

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

Use an official distribution if the current Homebrew formula does not meet these requirements. Start the prepared Bash explicitly (`/opt/homebrew/bin/bash` on Apple Silicon), with the normal direnv hook. Use `git lfs install --local` only in run-owned clones, not a global Git configuration change. The reference uses portable `shasum -a 256` and `base64 | tr -d '\n'`, available on macOS and Linux, rather than GNU-only command flags. A needs only its existing SSH and curl for credential-free negative probes; no Restic, Git fixtures or credential staging is required there.

### Staging TLS test clients

For LE-staging qualification, prepare client trust once on the test workstation and reuse it across installations. Refresh it when the required staging CAs or public roots change, not when starting another installation. Fetch the [public roots distributed by curl](https://curl.se/docs/caextract.html) and the roots from [LE's staging documentation](https://letsencrypt.org/docs/staging-environment/#root-cas) over ordinary verified HTTPS:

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

Use your test browser's supported workstation procedure to trust these staging roots without changing ordinary browser or OS trust. A separate browser profile alone does not establish a separate CA store. Verify the same test URL in that browser without a warning exception or HTTPS-error bypass. Reuse this preparation across runs; disposable browser sessions use the prepared trust configuration. Browser-specific import and automation setup belong to that browser's workstation procedure.

### Select the operating identity

Base selects installation access while preserving your GPG keyring and SSH agent. Enter the selected machine's `base/` directory for provider administration; Kubernetes and SSH scopes do not load provider credentials.

Select your authorized GPG keyring for `pass`. If it is not GnuPG’s default home, export `GNUPGHOME` in Bash startup. Dedicated tooling identities MUST set `GNUPGHOME` explicitly. Verify the selected home with `gpgconf --list-dirs homedir`, then import the approved recipient public keys. On macOS, set `pinentry-program` in that keyring's `gpg-agent.conf` to the installed terminal-independent prompt (commonly `/opt/homebrew/bin/pinentry-mac`), then reload its dedicated agent. A sandbox needs access to this keyring and its sockets.

The loader selects the sibling store from `credentials.passStore`; use retained `passEntry` references, not personal-store defaults. Keep private GPG/SSH keys outside both repositories and application data/backups on their designated storage.

When first accepting a recipient key, or when its fingerprint changes, obtain the approved public-key file and independently confirmed full fingerprint as `RECIPIENT_PUBLIC_KEY_FILE` and `RECIPIENT_FINGERPRINT`. Import and inspect that key in the selected keyring:

```bash
gpg --import "$RECIPIENT_PUBLIC_KEY_FILE"
gpg --fingerprint "$RECIPIENT_FINGERPRINT"
```

Compare the displayed full fingerprint with the confirmed identity. If the verified key needs local certification for GPG encryption, select your certification key and certify this recipient:

```bash
gpg --list-secret-keys --keyid-format long
read -r -p 'Your certification-key fingerprint: ' SIGNING_FINGERPRINT
gpg --local-user "$SIGNING_FINGERPRINT" --quick-lsign-key "$RECIPIENT_FINGERPRINT"
```

Reuse unchanged, already verified keys for subsequent installations. Each installation still needs its approved recipient set; verify encryption and decryption when retaining its first real input and during handover.

### Native installation SSH

Base derives one root `ssh.config` from recorded `sshAccess` endpoints, including installation-wide trust defaults before any cluster exists. Review the inventory, loader, generated config and referenced files before approving the installation's `.envrc`: OpenSSH configuration can execute commands.

On an unmanaged workstation, install this tiny executable once from Bash, **before** prepending its directory to `PATH`. It captures the current absolute native SSH executable; it refuses an existing destination or another Bartl adapter rather than capturing itself on reinstallation. A declaratively managed workstation should render the same conditional adapter with its platform-native SSH path instead.

```bash
(
  set -euo pipefail
  adapter="$HOME/.local/bin/ssh"
  if [ -e "$adapter" ] || [ -L "$adapter" ]; then
    printf 'SSH adapter destination already exists; inspect and retain it instead of reinstalling: %s\n' "$adapter" >&2
    exit 1
  fi
  native_ssh=$(type -P ssh)
  native_ssh="$(cd "$(dirname "$native_ssh")" && pwd -P)/$(basename "$native_ssh")"
  test -x "$native_ssh"
  if grep -Fq 'BARTL_SSH_CONFIG' "$native_ssh"; then
    printf 'Select native OpenSSH on PATH before installing the adapter.\n' >&2
    exit 1
  fi
  mkdir -p "$(dirname "$adapter")"
  temporary=$(mktemp "$HOME/.local/bin/.ssh.XXXXXX")
  trap 'rm -f -- "$temporary"' EXIT
  printf '#!/usr/bin/env bash\nif [ -n "${BARTL_SSH_CONFIG:-}" ]; then\n  exec %q -F "$BARTL_SSH_CONFIG" "$@"\nelse\n  exec %q "$@"\nfi\n' \
    "$native_ssh" "$native_ssh" > "$temporary"
  chmod 755 "$temporary"
  mv "$temporary" "$adapter"
)
```

In the persistent Bash startup (`~/.bashrc`, also sourced by `~/.bash_profile` for login Bash), put this before the direnv hook, outside any installation `.envrc`. Git subprocesses inherit this `PATH`; no shell alias, function or Git-specific wrapper is needed:

```bash
export PATH="$HOME/.local/bin:$PATH"
```

Do not include installation configs from `~/.ssh/config` or its included files: the selected installation config already includes user defaults, so a reverse Include recurses. Preserve unrelated user settings and relative user Includes. Add the following fallback once to `~/.ssh/config` before generic `Host *` defaults; it rejects reserved aliases when no installation is selected:

```sshconfig
Match originalhost c*n* exec "printf '%%s' '%n' | grep -Eq '^c[0-9]+n[0-9]+$'"
    HostName installation-alias-unavailable.invalid
    ProxyCommand /usr/bin/false
Match all
```

Start a new Bash after changing startup configuration, then check `type -P ssh` points to the installed adapter (or the managed equivalent).

Use your prepared authorized SSH agent (`ssh-add -l`). No default `IdentityFile` or `IdentitiesOnly` is imposed. Base owns [endpoint generation and path rebinding](https://github.com/bartlapp/base-k3s/blob/main/README.md#native-ssh-and-public-trust), including deliberately selected independent private-key access. In the actual installation root, inspect `.envrc` and run `direnv allow` initially; wait for the next prompt. Successful generation selects its absolute config through `BARTL_SSH_CONFIG`, without selecting a cluster and independently of Kubernetes/pass access. Inventory changes trigger regeneration; an error clears the selection instead of retaining a previous installation.

With a nonempty selection, the adapter executes native SSH with `-F "$BARTL_SSH_CONFIG"` before the original arguments. Known aliases bind to their recorded endpoint; unknown reserved `c<digits>n<digits>` aliases fail closed. All destinations receive installation trust defaults, followed by `Match all` and `Include ~/.ssh/config` for common user defaults. Relative Includes there retain OpenSSH's normal user-config semantics. OpenSSH's system `ssh_config` is intentionally **not loaded** under `-F`; place required common defaults in the user config. Without a selection, native SSH runs unchanged, including its ordinary user/system configuration and the global reserved-alias fallback; no installation endpoint or trust is selected.

An unreadable or missing selected config is a native SSH error, not a fallback. Explicit command-line options remain authoritative: a later explicit `-F` wins even if the selected file is missing. Git's explicit `GIT_SSH`, `core.sshCommand` and `GIT_SSH_COMMAND` settings are preserved with native Git precedence; a setting that invokes `ssh` by name still uses `PATH`, while an absolute executable can bypass the adapter.

The adapter selects only the executable named `ssh`. It does not wrap `scp`, `sftp` or an absolute native SSH invocation; pass `-F "$BARTL_SSH_CONFIG"` explicitly to those clients when installation access is intended.

After entering the installation and waiting for direnv, inspect effective configuration before connecting:

```bash
ssh -G c1n1 | grep -E '^(hostname|user|identityfile|userknownhostsfile|stricthostkeychecking|proxycommand) '
ssh -G c999999n999999 | grep -E '^(hostname|proxycommand) '
ssh c1n1
```

Require the intended host/user, absolute `$WORK_DIR/known_hosts` and `StrictHostKeyChecking accept-new`; the unknown reserved alias must show `installation-alias-unavailable.invalid` and `/usr/bin/false`. Stop on mismatch. Before first contact, match the endpoint/resource with the intended target. The selected installation automatically retains the first presented key (TOFU); initial man-in-the-middle risk remains. Changed keys are rejected and require investigation, not a trust reset. Reload preserves this one installation trust file. Ignore `/ssh.config` and `/known_hosts` in installation Git; do not export or synchronize host keys. Leaving installation scope restores the prior selection through direnv.

### Check the workstation

Run the common check, then the additional checks needed for your selected access and provider:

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
```

Verify the displayed yq implementation and major version, Helm version and kubectl compatibility against the tool requirements.

For interactive public-profile access, also check `command -v kubectx`, `command -v kubens` and `command -v fzf`, then perform [daily context selection and API checks](#daily-operation).

#### cert-manager administration and renewal tests

Before a qualification run that includes certificate renewal, or before using cert-manager's administrative CLI:

```bash
command -v cmctl || exit 1
cmctl version --client
cmctl renew --help
```

These checks do not contact a cluster or request renewal.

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

Verify decryption of a required retained entry through the installation's access procedure with the selected store and keyring.

#### GitHub repository administration

For GitHub repository administration:

```bash
gh --version
gh api user --jq .login
```

Continue with [supplied native access](#use-supplied-cluster-access) or [repository retrieval](#retrieve-installation-repositories), then [daily operation](#daily-operation).

## Working files and context

Use the retained absolute `WORK_DIR`; the loader derives `VALUES="$WORK_DIR/installation.yaml"`. Base owns [initial directory/record creation](https://github.com/bartlapp/base-k3s/blob/main/README.md#create-a-new-installation), [missing-context-file reconstruction](https://github.com/bartlapp/base-k3s/blob/main/README.md#reconstruct-direnv-context-files), [loader behavior](https://github.com/bartlapp/base-k3s/blob/main/README.md#selection-reload-and-failures) and [native SSH derivation](https://github.com/bartlapp/base-k3s/blob/main/README.md#native-ssh-and-public-trust).

Retain `installation.yaml`, the reviewed delivery code needed to activate it, and required native repository/store metadata. The current delivery includes the root loader and cluster/administration/deployment direnv context files (`.envrc`); these may select recorded IDs but MUST NOT maintain separate installation values. Rendered connections, generated access configuration and package caches remain reconstructible working copies; OpenSSH's local `known_hosts` is preserved, not reconstructed or retained in Git. A customer README provides entry points and links, not supplemental configuration.

### Retain local repositories

For local Git/pass operation, retain the installation and its encrypted `pass` store as separate sibling Git repositories, with the store selected by `credentials.passStore`. Both must exist before provisioning; neither needs a remote or `repositoryLocations`. Independently supplied inputs remain an alternative.

After an input-producing operation, review the changes against the [installation-input contract](installation-contract.md#authoritative-records-and-scope). Commit only required inputs recorded in their canonical fields, their referenced encrypted entries, and required changes to reviewed delivery code or repository metadata. Retain resource observations only when they become inputs to a later operation. Native responses, working copies and progress notes are not additional configuration. Native `pass` operations may already commit store changes; verify both repositories contain the intended committed inputs without plaintext credentials, private keys or disposable working files. Publishing or synchronizing either repository requires separate authorization.

At handover, verify both repositories through [repository retrieval](#retrieve-installation-repositories), using the agreed local or remote source. Custody and backup must satisfy the agreed failure and data-loss boundary; another directory or Git history on the same host is not an independent backup.

### Optional pass-backed public profiles

Optionally follow Base's [Enable public Kubernetes profiles](https://github.com/bartlapp/base-k3s/blob/main/README.md#enable-public-kubernetes-profiles) once to retain public access and encrypted authentication, then use [daily operation](#daily-operation). Before approval, review the server, CA and credential references: they determine where credentials are sent. Base owns the schema, generated files, authentication binding and failure behavior. The [supplied-kubeconfig path](#use-supplied-cluster-access) does not require `pass`.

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

For prepared native access, enter its cluster directory and run these checks without repeating preparation. For retained pass-backed access use [daily operation](#daily-operation), not a recreated plaintext kubeconfig. Continue with package prerequisites, including preservation of real client addresses for source-IP allowlists. Provisioning/networking/removal remain with the administrator.

For local two-repository handover, use the [prepared sibling store/keyring](#select-the-operating-identity) and Base's [native-access retention](https://github.com/bartlapp/base-k3s/blob/main/README.md#retain-first-or-existing-native-access) with `SOURCE_KUBECONFIG="$CLUSTER_WORK_DIR/kubeconfig"`. Verify daily access before removing the disposable plaintext copy and [retaining both repositories](#retain-local-repositories).

For standalone operation without Git/`pass`, retain the supplied record, reviewed context files and protected native kubeconfig. Keep that kubeconfig until a supported replacement is retained and verified.

## Retain a protected input

Declare the package's complete required input set before preparing credentials or changing resources. Provider/cluster credentials stay at their canonical owners and public CA bundles belong in `certificateAuthorities`. Bind genuinely new secrets before generating them; import externally supplied files without replacing their values.

Before declaring or generating an input, classify its owner and lifetime under the [installation contract's protected-input boundary](installation-contract.md#protected-inputs). This procedure is only for package-declared inputs and explicitly approved installation-owned shared credentials. Personal user credentials and temporary acceptance credentials MUST NOT be added to `protectedInputs` or an installation secrets store. Use the named user's own credential store or a disposable acceptance identity instead. Approval to create a native user does not authorize credential retention or repository changes.

In the installation's direnv-hooked Bash, select the binding, existing owner, purpose, explicit pass entry and absolute working-file destination. The file may be absent. First confirm approved recipients and usable decryption with the [selected store/keyring](#select-the-operating-identity). For each input selected directly here, run the following selection block afresh. If the calling package supplies all six `INPUT_*` variables, skip this selection block and continue with binding validation below:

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

Run the [read-only validator](../README.md#validate-an-installation-record) for references and safe destinations; it cannot establish package input completeness. Use the [prepared keyring and selected store](#select-the-operating-identity); never print decrypted values to terminal, logs or Git. Check all required names before retrieving any:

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

In [public-profile mode](#optional-pass-backed-public-profiles), Kubernetes invokes `pass` directly: do not decrypt ExecCredential entries into kubeconfig files. Base derives public CA trust files without secret retrieval; [native SSH setup](#native-installation-ssh) selects root `ssh.config` and preserves root `known_hosts`. Exclude both from installation Git.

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

At the next prompt, follow [daily operation](#daily-operation) for actual node/workload checks, [work with the service](#work-with-a-service) for agreed service acceptance and use [protected-input retrieval](#retrieve-protected-inputs) where native files are required. If context files were not retained, use Base's [local reconstruction](https://github.com/bartlapp/base-k3s/blob/main/README.md#reconstruct-direnv-context-files), not provisioning.

## Change an operator's access

Obtain authorization for the exact grant or revocation and its installation/store scope first. Git repository permissions, GPG recipients and live service identities are separate grants; changing one does not change the others. Keep the remaining operator's independently usable private key and recovery access in their own custody. Before changing recipients, select the intended `PASSWORD_STORE_DIR` and `GNUPGHOME` and decrypt a required retained `ENTRY` without printing it:

```bash
pass show "$ENTRY" >/dev/null
```

For a newly accepted recipient key or a changed fingerprint, complete [operating-identity setup](#select-the-operating-identity) first. Reuse an unchanged key already verified in this keyring. Set `RECIPIENT_FILE="$PASSWORD_STORE_DIR/.gpg-id"` and edit only approved additions/revocations, preserving all other full recipient fingerprints. At least one remaining recipient must have demonstrated usable private-key access.

On the selected store's authorized work branch, re-encrypt through native `pass`; it may create local Git commits:

```bash
RECIPIENTS=($(cat "$RECIPIENT_FILE"))
test "${#RECIPIENTS[@]}" -gt 0 && pass init "${RECIPIENTS[@]}"
```

Continue only after re-encryption succeeds. If the store has nested `.gpg-id` files, review their separate grants too: they override the root recipients. For an approved nested change, read that scope's recipient file into the array and use `pass init --path "$PASS_SCOPE" "${RECIPIENTS[@]}"`, with `PASS_SCOPE` the store-relative directory. Do not silently replace separate scoped grants with the root grant.

Verify the remaining operator can still decrypt required entries and retain the changed encrypted store through its established authorized repository procedure. For an actual operator transfer, grant Git access separately and have the successor perform [independent retrieval](#retrieve-installation-repositories), decryption with their own keyring and the selected package's useful acceptance before revoking outgoing access.

Removing a GPG recipient or Git grant cannot revoke plaintext or old encrypted history already received. Revoke outgoing live identities and rotate affected credentials/keys through their owning procedures as authorized; account for retained clones, backups and running clients. Preserve decryption keys needed by retained backup history.
