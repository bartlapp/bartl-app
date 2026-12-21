# Operator manual

## Daily operation

In an ordinary Bash terminal on a prepared workstation, enter the installation's actual directory. Review direnv context files (`.envrc`) before first `direnv allow` and before approving changes:

```bash
cd /actual/path/to/customer-installation
```

Wait for the next prompt so direnv activates the installation. It checks the retained Kubernetes credentials; unlock your prepared GPG identity through Pinentry if prompted.

For [independently supplied kubeconfig access](installation-access.md#prepare-supplied-native-access), enter its already prepared cluster directory and wait for the next prompt before the Kubernetes commands below.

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

Prepare providers before consumers. Continue with the resolved release's matching instructions. For a `pass`-backed installation, [retain its required protected inputs](installation-access.md#retain-a-protected-input) before first use; otherwise follow the package's independent custody procedure. For Git-backed operation, [commit the changed inputs locally](installation-access.md#retain-local-repositories).

Finish the package's acceptance over its real access path, then [work with the service](#work-with-a-service). Prepare [missing cluster access](installation-access.md#use-supplied-cluster-access) before installing.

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

Continue with [supplied native access](installation-access.md#use-supplied-cluster-access) or [repository retrieval](installation-access.md#retrieve-installation-repositories), then [daily operation](#daily-operation).
