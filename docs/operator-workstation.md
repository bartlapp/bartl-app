# Operator manual

## Daily operation

In an ordinary Bash terminal on a prepared workstation, enter the installation's actual directory. Review selectors before first `direnv allow` and before approving changes:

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

Leave installation scope when finished:

```bash
cd "$HOME"
```

At the next prompt direnv restores the previous environment. Leaving neither deletes working files nor revokes running clients' credentials.

## Add a service

For a first or additional service, enter the actual installation root in direnv-hooked Bash, as in [daily operation](#daily-operation), and wait for the next prompt. List its recorded clusters and choose the intended target once:

```bash
yq -r '.clusters | keys | .[]' "$VALUES"
read -r -p 'Cluster key for the new service: ' TARGET_CLUSTER
export TARGET_CLUSTER
```

Get access by changing into the dir:

```bash
TARGET_DIR=$(
  yq -e '.clusters[strenv(TARGET_CLUSTER)] != null' "$VALUES" >/dev/null || exit 1
  TARGET_DIR="$WORK_DIR/clusters/$TARGET_CLUSTER"
  test -f "$TARGET_DIR/.envrc" || exit 1
  printf '%s\n' "$TARGET_DIR"
) && cd "$TARGET_DIR"
```

Wait for the next prompt, then confirm the selected package's supported cluster profile, not just API access.

```bash
printf 'cluster=%s context=%s\n' "$CLUSTER_ID" "$KUBE_CONTEXT"
kubectl --context "$KUBE_CONTEXT" get nodes,storageclass
```

Continue with the selected package's new-deployment procedure below. It owns release acquisition, configuration, protected inputs, selector creation and native Helm commands; the first and fifth service use the same procedure.

| Package   | New-service entry                                                                                                                                            |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Keycloak  | [Install a new deployment](https://github.com/bartlapp/bartl-keycloak/blob/main/README.md#install-a-new-deployment)                                          |
| Restic    | [Prerequisites and release](https://github.com/bartlapp/bartl-restic/blob/main/README.md#prerequisites-and-release)                                          |
| Paperless | [Select cluster access and obtain the release](https://github.com/bartlapp/bartl-paperless/blob/main/README.md#select-cluster-access-and-obtain-the-release) |
| Forgejo   | [Supported profile and release](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#supported-profile-and-release)                                 |

Stay in the selected cluster directory for the package handoff: keep its `CLUSTER_ID` and `KUBE_CONTEXT`, and replace any README example `cd` with this actual cluster path. Do not switch to the example cluster.

Keep the existing `WORK_DIR` and `VALUES`. After resolving the release once, continue with its matching release procedure and retained artifact selection, not a newer `main`. Prepare providers before consumers. Supply the package's declared cluster profile, service choices and dependencies; use [protected-input retention](installation-access.md#retain-a-protected-input) before first use where the installation uses `pass`. For Git-backed operation, [retain the changed inputs](installation-access.md#retain-local-repositories) without uploading them implicitly.

Finish the package's acceptance over the real access path, then use its ordinary native commands. To resume, [find the selected package procedure](#find-a-package-procedure). Missing cluster access starts at [supplied access preparation](installation-access.md#use-supplied-cluster-access), not service installation.

## Find a package procedure

Enter the installation as in [daily operation](#daily-operation). List deployment keys and select the intended service:

```bash
yq -r '.deployments | keys | .[]' "$VALUES"
read -r -p 'Deployment key: ' TARGET_DEPLOYMENT
export TARGET_DEPLOYMENT
```

Resolve its retained selector, including independent replacement targets:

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

Review the selector before first `direnv allow`. Wait for the next prompt, then check the selected target and print its exact-version instructions:

```bash
printf 'deployment=%s context=%s namespace=%s release=%s\n' \
  "$DEPLOYMENT" "$KUBE_CONTEXT" "$NS" "$RELEASE"
printf 'https://github.com/%s/blob/v%s/README.md\n' \
  "${CHART_REF#oci://ghcr.io/}" "$PACKAGE_VERSION"
```

Open that README for status, stop/start, capture, configuration, recovery or removal. Other artifact sources use their retained instructions. No interactive `kubectx`/`kubens` selection is required for explicit package targets. Missing selectors use Base's [reconstruction procedure](https://github.com/bartlapp/base-k3s/blob/main/README.md#reconstruct-working-selectors), not provisioning.

## One-time workstation preparation

Follow tools, shell configuration, identity, SSH (when used) and checks below. Existing qualified workstations start at daily or package operation, not here.

### Tools

Install only the dependencies needed by the selected access path.

| Tool                                                     | Purpose                                                               | Requirement                                                                                            |
| -------------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Git                                                      | Obtain source or clone/synchronize configuration and encrypted stores | Only for Git-backed operations                                                                         |
| OpenSSH                                                  | Access hosts or SSH Git remotes                                       | Only for those connections, with an authorized identity                                                |
| GitHub CLI (`gh`)                                        | Create private repositories and inspect access and repository rules   | Only for optional GitHub repository administration; cloning and using repositories needs Git, not `gh` |
| Bash and standard Unix utilities                         | Run explicit access preparation and commissioning commands            | Bash, including when the interactive shell is Zsh                                                      |
| direnv                                                   | Select installation and package context                               | Required for the Base recipe; use the [normal shell hook](https://direnv.net/docs/hook.html)           |
| pass                                                     | Read, generate and update encrypted credentials                       | Only when using a `pass` store                                                                         |
| GnuPG, gpg-agent and pinentry                            | Encrypt/decrypt entries and unlock the operator key                   | Only for GPG-backed custody; usable private key and local prompt                                       |
| [Mike Farah yq](https://github.com/mikefarah/yq#install) | Read YAML inventory as JSON                                           | Go-based yq v4, not the Python tool of the same name                                                   |
| jq                                                       | Query JSON and check operation results                                | jq 1.6 or later                                                                                        |
| kubectl                                                  | Prepare access files and operate Kubernetes                           | Within one minor version of the target API server                                                      |
| kubectx, kubens and fzf                                  | Select interactive Kubernetes context and namespace                   | For interactive public-profile access; native selectors with fuzzy selection                           |
| Helm                                                     | Install and operate application packages                              | Helm 4.x, minimum supported version 4.3.0; select 4.3.2 for new workstation installations              |
| OpenSSL / LibreSSL                                       | Generate credentials and backup endpoint password hashes              | `rand -hex` and `passwd -apr1 -stdin`                                                                  |
| hcloud                                                   | Hetzner project operations                                            | Only when creating or administering Hetzner resources                                                  |
| curl and dig                                             | HTTPS client calls and DNS checks                                     | Common package procedures; DNS administration uses the selected provider's interface                   |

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

For optional GitHub repository administration, install `gh` if missing (`brew install gh` on macOS). Supply `GH_TOKEN`/`GITHUB_TOKEN`, or authenticate with `gh auth login --hostname github.com`.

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

After these checks, prepare [supplied native access](installation-access.md#use-supplied-cluster-access) or [retrieve retained repositories](installation-access.md#retrieve-installation-repositories) when needed. A prepared installation starts at [daily operation](#daily-operation).

Never commit plaintext tokens or secret-bearing kubeconfigs to Git. Reviewed public access may be retained with installation configuration. Keep supplied native credential files protected with restricted permissions, and preserve independently needed inputs before any authorized disposal.
