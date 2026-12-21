# Operator manual

- **Start here:** [Prepare the workstation](#one-time-workstation-preparation), then [retrieve an installation and its encrypted store](#retrieve-installation-repositories), [connect to a supplied cluster](#use-supplied-cluster-access) or [provision a cluster with Base](https://github.com/bartlapp/base-k3s/blob/main/README.md#prerequisites).
- **Run an installation:** [Inspect the cluster or connect to a host](#daily-operation), [operate a deployed service](#work-with-a-service) or [add a service](#add-a-service).
- **Recover or replace a service:** [Prepare for planned replacement or source loss](#service-recovery-and-activation) or [resume an interrupted cutover](#interrupted-cutover).
- **Manage custody:** [Retain local repositories](#retain-local-repositories), [retain](#retain-a-protected-input) or [retrieve protected inputs](#retrieve-protected-inputs), or [change an operator's access](#change-an-operators-access).

## Daily operation

For pass-backed Kubernetes access or installation SSH, enter the actual installation root in [prepared Bash](#one-time-workstation-preparation). Review `.envrc` before first `direnv allow` and before approving changes:

```bash
cd /actual/path/to/customer-installation
```

Wait for the next prompt. For pass-backed access, unlock your prepared GPG identity through Pinentry if prompted. Stop Kubernetes work if activation reports disabled access.

For [independently supplied kubeconfig access](#prepare-supplied-native-access), enter the prepared cluster directory and use the explicit native checks there after the next prompt. For SSH only, skip the Kubernetes commands.

For pass-backed Kubernetes access, select the context and namespace, then inspect the intended cluster:

```bash
kubectx
kubens
kubectl config get-contexts
kubectl get nodes
kubectl get pods
kubectl get pods -A
```

If you need host access, [check the SSH endpoint and trust](#native-installation-ssh) before first contact. Connect to the intended alias:

```bash
ssh c1n1    # pattern is cNnM
```

When finished, return from the remote shell:

```bash
exit       # return from SSH to the workstation
```

If the service has scheduled backups, use its package procedure to check that the latest complete recovery point is within the configured schedule. Healthy nodes and pods do not prove backup health. Resolve a stale or failed schedule through that procedure.

Leave installation scope when finished:

```bash
cd "$HOME"
```

At the next prompt direnv restores the previous environment. It does not delete working files or revoke credentials held by running clients.

## Add a service

If the cluster lacks retained access, [prepare it first](#use-supplied-cluster-access). Enter the installation root as in [daily operation](#daily-operation). At the next prompt, list its clusters and choose the target:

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

At the next prompt, confirm the cluster and context match your selection, and check nodes and storage against the package requirements:

```bash
printf 'cluster=%s context=%s\n' "$CLUSTER_ID" "$KUBE_CONTEXT"
kubectl --context "$KUBE_CONTEXT" get nodes,storageclass
```

Stay in the selected cluster directory. Set up providers before their consumers. Check the package prerequisites before installing, then follow the instructions for the exact release you select:

| Package   | New-service entry                                                                                                                                                                                                                                                           |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Keycloak  | [Prerequisites](https://github.com/bartlapp/bartl-keycloak/blob/main/README.md#prerequisites), then [install a new deployment](https://github.com/bartlapp/bartl-keycloak/blob/main/README.md#install-a-new-deployment)                                                     |
| Restic    | [Prerequisites and release](https://github.com/bartlapp/bartl-restic/blob/main/README.md#prerequisites-and-release)                                                                                                                                                         |
| Paperless | [Package and target](https://github.com/bartlapp/bartl-paperless/blob/main/README.md#package-and-target), then [select cluster access and obtain the release](https://github.com/bartlapp/bartl-paperless/blob/main/README.md#select-cluster-access-and-obtain-the-release) |
| Forgejo   | [Supported profile and release](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#supported-profile-and-release)                                                                                                                                                |
| Zammad    | [Development package limits](https://github.com/bartlapp/bartl-zammad), then [install a new deployment](https://github.com/bartlapp/bartl-zammad/blob/main/README.md#install-a-new-deployment)                                                                              |

For a `pass`-backed installation, [retain the required protected inputs](#retain-a-protected-input) before first use. Otherwise, follow the package's independent custody procedure. For Git-backed operation, [commit the changed inputs locally](#retain-local-repositories).

Complete the package's acceptance over its real access path. For later operations, [enter the retained deployment](#work-with-a-service).

## Work with a service

For status, stop/start, capture, configuration, recovery or removal, enter the service's retained deployment directory in direnv-hooked Bash:

```bash
cd /actual/path/to/customer-installation/clusters/cluster-1/applications/service
```

Use the actual retained directory; a replacement has its own `applications/<instance>/deployments/<deployment>` directory. Review its `.envrc` before first `direnv allow`. At the next prompt, follow the exact-version instructions shown by activation.

Package commands use the deployment's recorded Kubernetes context, namespace and release, not the interactive `kubectx`/`kubens` selection. If context files are missing, use Base's [reconstruction procedure](https://github.com/bartlapp/base-k3s/blob/main/README.md#reconstruct-direnv-context-files).

## Service recovery and activation

Use this procedure to coordinate an independent replacement, including an upgrade on fresh infrastructure. For a restart with intact local data, [resume the existing deployment](#work-with-a-service). If a switch was interrupted, [establish the actual service state](#interrupted-cutover) before starting more work.

Use the instructions matching the exact package release for commands, status checks and acceptance. Keep each deployment's shell and access context separate. Choose [planned replacement](#planned-replacement) or [loss of the source](#loss-of-the-source) and follow that path through [activation](#activate-the-target).

| Service   | Recovery procedure                                                                                                                                                                                                                                                                                     |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Keycloak  | [Recover or replace a deployment](https://github.com/bartlapp/bartl-keycloak/blob/main/RECOVERY.md)                                                                                                                                                                                                    |
| Paperless | [Recovery and replacement upgrade](https://github.com/bartlapp/bartl-paperless/blob/main/README.md#recovery-and-replacement-upgrade)                                                                                                                                                                   |
| Forgejo   | [Replacement upgrade and promotion](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#replacement-upgrade-and-promotion)                                                                                                                                                                   |
| Restic    | [Retrieve data from the secondary](https://github.com/bartlapp/bartl-restic/blob/main/README.md#recover-from-the-secondary) or [replace the endpoint](https://github.com/bartlapp/bartl-restic/blob/main/README.md#replace-an-endpoint-on-fresh-storage)                                               |
| Zammad    | Check the [development package limits](https://github.com/bartlapp/bartl-zammad) before [reconstruction](https://github.com/bartlapp/bartl-zammad/blob/main/README.md#reconstruct-from-a-capture) and [promotion](https://github.com/bartlapp/bartl-zammad/blob/main/README.md#replacement-promotion). |

### Inputs and authorization

Identify the installation, exact releases, effective configuration, target and verified recovery point or authorized selection policy. Record permitted interruption, data loss and how to withdraw the source's write authority. Count decision time in the interruption. Obtain a new decision if the target or risk falls outside the authorization.

Check that you can use the procedure, bootstrap and recovery tools, release artifacts, saved data, [credentials and keys](#retrieve-protected-inputs) without the system or administrative access you might lose. The recovery tools cannot run exclusively inside the environment they need to rebuild.

### Prepare the target

Verify access, permissions, runtime versions, compute, temporary reconstruction space, storage, connectivity, endpoints and dependencies against the package requirements. Confirm that the new or existing environment can be ready within the agreed recovery time. Use the provider's procedure for provisioning and the package's procedure for recovery.

Select the target's running state and replica counts explicitly. You can prepare an isolated target while the source runs. If a package procedure uses production DNS or a live dependency during setup, meet its isolation requirements before that step. A ready application is not yet authorized to serve production.

### Planned replacement

1. Before interrupting service, check the [inputs](#inputs-and-authorization) and [target](#prepare-the-target). Close production access and stop writers, including background jobs. Keep exclusive write authority and leave the database and other backup prerequisites available.
2. Follow the package's final capture and stop procedure. Verify a complete, consistent recovery point and a confirmed stop. Keep writers closed throughout, including between capture and stop.
3. Reconstruct the independent target from that point. If you prepared a target earlier, account for subsequent writes by repeating reconstruction and checks with the final point or using a supported catch-up procedure.
4. Verify the recovered data, identity, dependencies and useful behavior with restricted access. Continue to [activation](#activate-the-target).

### Loss of the source

Check the [independently preserved inputs](#inputs-and-authorization) and [prepare the target](#prepare-the-target). Confirm that any work lost since the selected verified point is within the agreed limit. Do not silently substitute an older point or merge abandoned state.

Reconstruct services in dependency order, using the package procedures for restore and migration. Check each application's identity, data and useful behavior before [activation](#activate-the-target). You need not contact the lost source to reconstruct the target.

### Activate the target

1. Establish that the old installation cannot continue or resume production work, including background effects. Use a confirmed durable stop, power-off or effective isolation. Neither DNS changes nor an unreachable source proves exclusion. If uncertain, **withhold activation**. Keep any returning source isolated.
2. Follow the package's activation procedure and switch production access. Verify that users can perform the agreed work with their data and dependencies within the authorized limits. Confirm that new work persists and, for backed-up services, that the next backup is usable.
3. Keep the required resource and access references and the selected recovery input in the [installation record](installation-contract.md#deployment-and-recovery-point-semantics). Keep required recovery timings and results in the exercise or service assessment. Remove the old installation only after activation and according to the retention decision.

### Interrupted cutover

If the switch stops midway or an acknowledgement is lost, inspect actual writers, routes, access controls and background effects using the packages' native status commands. Do not infer [production authority](application-contract.md#service-authority-and-promotion) from a saved deployment or a timeout.

If the target has neither accepted production work nor caused production effects, you may abandon the switch: confirm the target is stopped, then explicitly restart the intact source. If the target may have done either, do not automatically restart the source. Establish which installation can safely serve before proceeding.

## One-time workstation preparation

Select the tools for your task, configure Bash and any required identities or SSH access, then [check the workstation](#check-the-workstation).

### Tools

Install only what your access path and package require. Package-specific prerequisites are in the package README.

| Tool                                                     | When needed or required version                                                                                                                                        |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Git                                                      | Obtain the Base recipe; clone or synchronize installation and store repositories                                                                                       |
| OpenSSH                                                  | Connect to hosts or SSH Git remotes with an authorized identity                                                                                                        |
| GitHub CLI (`gh`)                                        | Optional GitHub repository administration, not cloning or operating a checkout                                                                                         |
| Bash and standard Unix utilities                         | Run workstation procedures in Bash even if your usual shell is Zsh                                                                                                     |
| direnv                                                   | Required for Base and its installation and package contexts; use the [normal shell hook](https://direnv.net/docs/hook.html)                                            |
| pass                                                     | Read and retain inputs in the encrypted store                                                                                                                          |
| GnuPG, gpg-agent and pinentry                            | For GPG-backed custody; requires a usable private key and local unlock prompt                                                                                          |
| [Mike Farah yq](https://github.com/mikefarah/yq#install) | Go-based yq v4, not the Python tool                                                                                                                                    |
| jq                                                       | Version 1.6 or later                                                                                                                                                   |
| Node.js and npm                                          | For [installation checks](#check-changes-to-installationyaml), use the [package.json](../package.json) `engines.node` range, not the exact development/CI `.nvmrc` pin |
| kubectl                                                  | Within one minor version of the target API server                                                                                                                      |
| kubectx, kubens and fzf                                  | Interactive public-profile context and namespace selection                                                                                                             |
| Helm                                                     | Helm 4.x, at least 4.3.0; use 4.3.2 for new workstations                                                                                                               |
| [cmctl](https://cert-manager.io/docs/reference/cmctl/)   | cert-manager administration and deliberate renewal tests, including full ACME reference qualification                                                                  |
| OpenSSL / LibreSSL                                       | Must support `rand -hex`, `x509` and `crl2pkcs7`                                                                                                                       |
| hcloud                                                   | Create or administer Hetzner resources                                                                                                                                 |
| curl and dig                                             | HTTPS and DNS checks; curl 7.82 or later for `--json` and `--fail-with-body`. Administer DNS through the selected provider's interface.                                |

### Install and configure

Use the platform package manager or official distributions. On macOS with Homebrew, install missing tools; do not upgrade a qualified toolchain just to run setup:

```bash
brew install bash direnv yq jq kubernetes-cli
```

Homebrew does not pin the versions in this command. Select [Helm 4.3.2](https://github.com/helm/helm/releases/tag/v4.3.2) and a [kubectl version compatible with the target cluster](https://kubernetes.io/docs/tasks/tools/) explicitly. macOS supplies SSH, curl, dig and LibreSSL. On Linux, use distribution packages if they meet the requirements, otherwise use official binaries.

To obtain the Base recipe or use Git-backed inputs, install Git (`brew install git`) and check `git --version`. For SSH connections, check `ssh -V`. For Hetzner operations, install `hcloud` (`brew install hcloud`). For a `pass` store, install `pass`, GnuPG and a usable pinentry (`brew install pass gnupg pinentry-mac` on macOS).

For cert-manager administration and renewal tests, install `cmctl` (`brew install cmctl` on Homebrew), then run the [client checks](#cert-manager-administration-and-renewal-tests). On a managed workstation, add it to the existing tool configuration. Automatic renewal runs in the cluster and does not need `cmctl`.

For interactive public-profile access, install `kubectx` (includes `kubens`) and `fzf` (`brew install kubectx fzf` on macOS). For direnv-backed work, add this block to interactive Bash startup (`~/.bashrc`, also sourced by `~/.bash_profile` for login Bash`). Set `BARTL_SHELL_SESSION` before the direnv hook. For pass-backed work, [select the authorized keyring](#select-the-operating-identity).

```bash
if [[ $- == *i* ]]; then
  export BARTL_SHELL_SESSION="$$-$(openssl rand -hex 16)"
  eval "$(direnv hook bash)"
fi
```

On a managed workstation, update the source of the Bash configuration, not generated dotfiles. Open a new Bash or tmux pane to load the configuration.

For optional GitHub repository administration, install `gh` if missing (`brew install gh` on macOS). Supply `GH_TOKEN`/`GITHUB_TOKEN`, or authenticate with `gh auth login --hostname github.com`.

On macOS, if the supplied `openssl` fails the capability checks below, install and select Homebrew's OpenSSL:

```bash
brew install openssl@3
export PATH="$(brew --prefix openssl@3)/bin:$PATH"
```

### Verification and recovery clients

Install the native clients your package needs for repository acceptance and recovery on the workstation. The full reference [fixture and comparison procedures](../records/reference-installation/verification.md#prepare-workstation-fixture-inputs) need all the tools below. On reference backup host A, the negative probes need only existing SSH and curl, not Restic, Git fixtures or staged credentials.

Use Bash 5 or later for the reference's arrays and uppercase expansion (not macOS system Bash 3.2), Restic, Git with Git LFS 3.x, SQLite 3 with read-only CLI support, and PostgreSQL 17 client tools. `pg_restore` must read the selected Paperless and Zammad dumps. On Apple Silicon select macOS arm64 binaries, not Linux amd64. On macOS with Homebrew:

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

### Select the operating identity

Base preserves your GPG keyring and SSH agent. For provider administration, enter the selected machine's `base/` directory; ordinary Kubernetes and SSH scopes do not load provider credentials.

For `pass`, use the authorized GPG keyring. Export `GNUPGHOME` in Bash startup if the keyring is not the GnuPG default; dedicated tooling identities must set it explicitly. Confirm the selected home with `gpgconf --list-dirs homedir`. On macOS, set `pinentry-program` in that keyring's `gpg-agent.conf` to the installed terminal-independent prompt (commonly `/opt/homebrew/bin/pinentry-mac`), then reload its agent. A sandbox needs access to that keyring and its sockets.

Use the sibling store selected by `credentials.passStore` and the recorded `passEntry` references, never your personal defaults. Keep private GPG and SSH keys in their designated storage, outside both repositories and application data or backups.

For a new recipient or changed fingerprint, obtain the approved public-key file and independently confirmed full fingerprint as `RECIPIENT_PUBLIC_KEY_FILE` and `RECIPIENT_FINGERPRINT`. Import and inspect the key in the selected keyring:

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

Reuse unchanged, verified keys. Check the installation's approved recipient set, and verify encryption and decryption when retaining its first real input and during handover.

### Native installation SSH

Base generates a root `ssh.config` from recorded endpoints, even before a cluster exists. Review the inventory, loader, generated configuration and referenced files before approving `.envrc`: OpenSSH configuration can execute commands.

On an unmanaged workstation, install the adapter once from Bash, **before** adding its directory to `PATH`. It records the absolute path of native OpenSSH and refuses to replace an existing adapter. On a managed workstation, render the same adapter with the platform's native SSH path.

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

In Bash startup (`~/.bashrc`, also sourced by `~/.bash_profile` for login Bash), add this before the direnv hook, not in an installation `.envrc`. Git subprocesses inherit this `PATH`:

```bash
export PATH="$HOME/.local/bin:$PATH"
```

Do not include installation configs from `~/.ssh/config` or its included files: the installation config already includes your user defaults, so the reverse include would recurse. Keep unrelated settings and relative user Includes. Add this fallback once before generic `Host *` defaults in `~/.ssh/config` to reject reserved aliases when no installation is selected:

```sshconfig
Match originalhost c*n* exec "printf '%%s' '%n' | grep -Eq '^c[0-9]+n[0-9]+$'"
    HostName installation-alias-unavailable.invalid
    ProxyCommand /usr/bin/false
Match all
```

Open a new Bash. Check that `type -P ssh` resolves to the adapter (or managed equivalent) and `ssh-add -l` shows your authorized identity. Base owns [endpoint generation and path rebinding](https://github.com/bartlapp/base-k3s/blob/main/README.md#native-ssh-and-public-trust), including explicitly selected private-key paths. The installation does not impose a default `IdentityFile` or `IdentitiesOnly`.

Enter the actual installation root. Review and approve `.envrc`, then wait for the next prompt. Successful generation sets `BARTL_SSH_CONFIG` independently of cluster selection or `pass`; a generation failure clears it. Leaving the installation restores the previous selection.

With a selection, the adapter passes `-F "$BARTL_SSH_CONFIG"` to native SSH. The config applies installation trust defaults to all destinations and includes `~/.ssh/config`, with normal relative Include semantics. OpenSSH skips system `ssh_config` under `-F`; put required common defaults in the user config. Without a selection, native SSH uses its ordinary user and system configuration, including the reserved-alias fallback.

A missing or unreadable selected config fails; SSH does not fall back. A later explicit `-F` still wins. Git's native precedence for `GIT_SSH`, `core.sshCommand` and `GIT_SSH_COMMAND` is unchanged: an `ssh` command uses `PATH`, but an absolute path can bypass the adapter. The adapter does not wrap `scp`, `sftp` or absolute SSH invocations; pass `-F "$BARTL_SSH_CONFIG"` explicitly when using those clients for the installation.

Before connecting, inspect the effective configuration for a known alias and an unknown reserved alias:

```bash
ssh -G c1n1 | grep -E '^(hostname|user|identityfile|userknownhostsfile|stricthostkeychecking|proxycommand) '
ssh -G c999999n999999 | grep -E '^(hostname|proxycommand) '
```

Require the intended host and user, absolute `$WORK_DIR/known_hosts` and `StrictHostKeyChecking accept-new`. The unknown alias must show `installation-alias-unavailable.invalid` and `/usr/bin/false`. Stop on mismatch. Before first contact, match the endpoint and resource to the intended target. The first presented key is accepted automatically (TOFU), so initial impersonation remains possible. SSH rejects changed keys; investigate instead of resetting trust.

```bash
ssh c1n1
```

Keep the local `$WORK_DIR/known_hosts` across reloads. Ignore `/ssh.config` and `/known_hosts` in installation Git; do not export or synchronize host keys.

### Check the workstation

Run the common checks, then those for your access path or provider:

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

Check the reported versions against the [tool requirements](#tools). The final command must confirm that `yq` output is readable by `jq`.

For interactive public-profile access, also check `command -v kubectx`, `command -v kubens` and `command -v fzf`. Once access is ready, run the [daily context and API checks](#daily-operation).

#### cert-manager administration and renewal tests

Before a qualification run that includes certificate renewal, or before using cert-manager's administrative CLI:

```bash
command -v cmctl || exit 1
cmctl version --client
cmctl renew --help
```

This checks the client only; it does not request renewal.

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

Verify silent decryption of a required retained entry with the selected store and keyring, as in [operational checkout verification](#verify-the-operational-checkout).

#### GitHub repository administration

Confirm the CLI version and the signed-in account:

```bash
gh --version
gh api user --jq .login
```

## Working files and context

Use the actual installation root (`WORK_DIR`); the loader sets `VALUES="$WORK_DIR/installation.yaml"`. Base documents [creating the record and directory](https://github.com/bartlapp/base-k3s/blob/main/README.md#create-a-new-installation), [rebuilding context files](https://github.com/bartlapp/base-k3s/blob/main/README.md#reconstruct-direnv-context-files), [selection and reload failures](https://github.com/bartlapp/base-k3s/blob/main/README.md#selection-reload-and-failures) and [generated SSH configuration](https://github.com/bartlapp/base-k3s/blob/main/README.md#native-ssh-and-public-trust).

Keep `installation.yaml`, the reviewed root loader and retained cluster, administration and deployment `.envrc` files, plus required repository and store metadata. Context files select recorded IDs; they do not supply separate settings. Rendered connections, generated access files and package caches are reconstructible. Keep local SSH trust as described in [native SSH setup](#native-installation-ssh).

### Check changes to `installation.yaml`

After creating or editing `installation.yaml`, check the file before using it. The offline validator catches errors such as a deployment referring to a missing cluster. It neither changes the file nor contacts the cluster.

In your workstation shell, set `BARTL_APP` to the absolute path of the `bartl-app` checkout that matches your installation procedures. Install the locked dependencies once per checkout with [Node.js and npm](#tools):

```bash
npm --prefix "${BARTL_APP:?}" ci
```

Run the check from your current directory. Use the `VALUES` path set by the procedure or loader. If you haven't selected an installation, set `VALUES` to the absolute path of the file to check:

```bash
npm --prefix "${BARTL_APP:?}" run validate:installation -- "${VALUES:?}"
```

Expect `Central installation record is valid offline.` If the check fails, correct the reported errors and run it again before continuing. [Package settings, live access and deletion authority](installation-contract.md#schema-and-validation-boundaries) need separate checks.

### Retain local repositories

The optional Git and `pass` procedure assumes two prepared sibling repositories before provisioning: the installation and its encrypted store with approved recipients. The installation's `credentials.passStore` selects the store by directory name. Neither repository needs a remote or `repositoryLocations`. For independently supplied inputs, follow the package's custody instructions instead.

After an operation creates or changes inputs, review the changes against the [installation-input contract](installation-contract.md#authoritative-records-and-scope). Commit required changes to the record, reviewed delivery code and repository metadata in the installation repository, and referenced encrypted entries in the store repository. `pass` may already have committed its changes. Check both commits for the intended inputs and keep plaintext credentials, private keys and disposable working files out. Publishing or synchronizing either repository requires separate authorization.

At handover, [retrieve and verify both repositories](#retrieve-installation-repositories) from the agreed source. Keep custody and backup within the agreed failure and data-loss limits; a same-host copy or Git history does not protect against host loss.

### Optional pass-backed public profiles

For pass-backed Kubernetes access, follow Base's [Enable public Kubernetes profiles](https://github.com/bartlapp/base-k3s/blob/main/README.md#enable-public-kubernetes-profiles) once. Before approval, check the API server, CA and credential references; they determine where credentials are sent. Then use [daily operation](#daily-operation). The [supplied-kubeconfig path](#use-supplied-cluster-access) does not require `pass`.

## Use supplied cluster access

Use this path when an administrator supplies native kubeconfig access to a compatible existing cluster. The administrator retains control of runtime, storage, ingress/TLS, capacity, permissions and infrastructure changes; registering access does not adopt the cluster.

In direnv-hooked Bash, [obtain the Base loader](https://github.com/bartlapp/base-k3s/blob/main/README.md#get-the-base-recipe) and stop when `BASE_REPO` is set. Set the actual installation directory, cluster key and path to the supplied kubeconfig:

```bash
export WORK_DIR="$HOME/bartl/acme/acme-installation"
export TARGET_CLUSTER=cluster-1
export SUPPLIED_KUBECONFIG=/protected/supplied-kubeconfig
```

### Register a supplied cluster

If the record already has the cluster and its context, skip to [native access preparation](#prepare-supplied-native-access). If the installation exists but the cluster is new, skip this first block only. For a new installation, set the chosen identities and authorized DNS suffix and create the initial record:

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

Inspect the supplied contexts and select the administrator's intended context. Registration records access, not infrastructure. It requires HTTPS with CA trust and token or certificate/key authentication. If the file needs any unsupported authentication, impersonation, proxy or TLS override, request supported access from the administrator:

```bash
kubectl --kubeconfig "$SUPPLIED_KUBECONFIG" config get-contexts
export SUPPLIED_CONTEXT=administrator-context
```

Register the selected context. This refuses an existing cluster entry or a duplicate retained context:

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

The derived name avoids collisions between supplied contexts named `default`. The supplied file and unrelated entries stay unchanged. [Check the updated installation file](#check-changes-to-installationyaml) before preparing access.

### Prepare supplied native access

If native access is already prepared, enter its cluster directory, wait for the next prompt and run the explicit checks below. Otherwise install the root loader once; skip this block if the retained root `.envrc` exists:

```bash
set -euo pipefail
test -d "$WORK_DIR" && test ! -L "$WORK_DIR" || exit 1
test ! -e "$WORK_DIR/.envrc" && test ! -L "$WORK_DIR/.envrc" || exit 1
cp "$BASE_REPO/installation.envrc" "$WORK_DIR/.envrc"
printf '/ssh.config\n/known_hosts\n' >> "$WORK_DIR/.gitignore"
```

Enter the installation root and display its `.envrc`:

```bash
cd "$WORK_DIR"
cat .envrc
```

Approve only after reviewing the file:

```bash
direnv allow
```

At the next prompt, create the cluster `.envrc` and a protected kubeconfig copy with embedded certificates and keys. Use the `SUPPLIED_CONTEXT` selected during registration. When reusing an existing record, the supplied context must use the recorded name unless you set `SUPPLIED_CONTEXT` to its actual name. This refuses existing cluster context files or kubeconfig copies:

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
```

Confirm the displayed file sources the root `.envrc` and selects this cluster. Then approve it and enter the cluster directory:

```bash
direnv allow "$WORK_DIR/clusters/$TARGET_CLUSTER"
cd "$WORK_DIR/clusters/$TARGET_CLUSTER"
```

At the next prompt, confirm the API reports ready and shows the intended nodes and required storage classes. These commands use the native file explicitly, even if the public profile does not include this cluster:

```bash
kubectl --kubeconfig "$CLUSTER_WORK_DIR/kubeconfig" --context "$KUBE_CONTEXT" get --raw=/readyz
kubectl --kubeconfig "$CLUSTER_WORK_DIR/kubeconfig" --context "$KUBE_CONTEXT" get nodes,storageclass
```

Check the package prerequisites, including preservation of real client addresses for source-IP allowlists. Before running package commands, confirm the cluster's recorded context is available through the active `KUBECONFIG`. If the public profile omits this cluster, the explicit native checks can pass but package commands cannot select the context. With an approved `pass` store, use native-access retention below to add the context to the profile; otherwise stop before running package commands.

For local two-repository handover, use the [approved sibling store and keyring](#select-the-operating-identity) and Base's [native-access retention](https://github.com/bartlapp/base-k3s/blob/main/README.md#retain-first-or-existing-native-access) with `SOURCE_KUBECONFIG="$CLUSTER_WORK_DIR/kubeconfig"`. Verify [daily pass-backed access](#daily-operation) before removing the disposable plaintext copy. [Retain both repositories](#retain-local-repositories); on resumption use pass-backed access, not a new plaintext copy.

Without Git or `pass`, keep the record, reviewed context files and protected native kubeconfig. Keep that kubeconfig until a supported replacement is retained and verified.

## Retain a protected input

In the installation's direnv-hooked Bash, identify every input the package requires before generating credentials or changing resources. Use the [installation contract's protected-input boundary](installation-contract.md#protected-inputs) to decide what belongs here: package-declared inputs and explicitly approved installation-owned shared credentials only. Keep provider and cluster credentials at their recorded owners and public CA bundles under `certificateAuthorities`.

Do not retain personal or temporary acceptance credentials in `protectedInputs` or the installation store. Use the person's credential store or a disposable acceptance identity. Approval to create a user does not authorize credential retention or repository changes.

Check the approved recipients and usable decryption with the [selected store and keyring](#select-the-operating-identity). Run the prompts afresh for each input unless the package has already supplied all six `INPUT_*` variables. The absolute working-file destination is inside the installation and need not exist yet:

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

Check the owner, store and paths, and retain the binding before generating or importing its credential. A matching binding is reused; stop on a conflict:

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

Run the [validator](#check-changes-to-installationyaml) before retaining or using the value. Add `consumers` only for actual additional users. For each required binding, choose the matching path below: generate a new secret, retain a provider value or import an existing file.

### Generate a genuinely new secret

Generate only for a new credential whose binding has passed validation. Recover existing history with its retained key; do not generate replacements for deterministic usernames, certificates or supplied values. Use the package's `SECRET_FORMAT`: `hex` is the default (64 lowercase characters); `base64url` is unpadded (43 characters). Both encode 32 random bytes without a plaintext file or trailing newline:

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

Continue only after exact readback. Retain the encrypted entry and binding before [retrieving the input](#retrieve-protected-inputs) into its recorded working file. If the entry already exists, retrieve it or resolve the conflicting selection; do not overwrite it to retry.

### Retain a supplied secret

Use the validated `INPUT_ID` for the actual provider value (for example, Keycloak's OIDC client secret). Bind it before fetching. Follow the package's native extraction command with tracing off. **Unset `INPUT_VALUE` before assignment** to clear any inherited export attribute. Assign the result to that unexported variable; do not print it, export it, pass it as an external command argument or stage it in a plaintext file.

This path is for credential strings, not binary files: Bash variables cannot hold NUL bytes and command substitution strips trailing newlines. After the package sets `INPUT_VALUE`, compare it with the existing entry or insert and read it back:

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

On failure, unset `INPUT_VALUE` before investigating. Do not overwrite a mismatch. Only after exact readback, [retrieve the input](#retrieve-protected-inputs) into the consumer's recorded working file. Use file import below for an existing file, or the package's own custody procedure without `pass`.

### Import an existing protected file

For the validated `INPUT_ID` whose working file already exists at its recorded destination, compare the existing encrypted copy or import and verify the exact bytes:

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

For environment-only inputs, pipe the native producer into `pass insert --multiline` and compare against the source without printing it. Remove unneeded plaintext only after comparison and the custody decision. Retention does not rotate credentials or authorize publication.

## Retrieve protected inputs

Use direnv-hooked Bash with the [prepared keyring and selected store](#select-the-operating-identity). File retrieval needs Bash 4 or later, not macOS system Bash 3.2. If the package instead uses standalone custody or independently supplied file or environment credentials, obtain the inputs from their custodian. Provider and cluster credentials stay at their recorded owners.

Set the `REQUIRED_INPUTS` Bash array to this operation's complete list of binding names from `installation.yaml`, unless the package already did so. The fallback below is the Keycloak admin example, not a way to discover requirements. Run the [read-only validator](#check-changes-to-installationyaml) for references and safe destinations; it cannot tell whether the list is complete. Check every required binding before decrypting any, and keep decrypted values out of the terminal, logs and Git:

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

If you need to identify binding names before setting `REQUIRED_INPUTS`, list those for the relevant owner or consumer (Keycloak is the example). Match the result to the package's required set; a directory or inventory listing alone cannot establish completeness:

```bash
export INPUT_OWNER_KIND=service INPUT_OWNER_ID=keycloak
yq -o=json '.protectedInputs' "$VALUES" |
  jq -r --arg kind "$INPUT_OWNER_KIND" --arg id "$INPUT_OWNER_ID" '
    to_entries[] | select(.value.owner == {kind:$kind,id:$id} or
      any(.value.consumers[]?; .kind == $kind and .id == $id)) | .key'
```

For each required file binding, set `INPUT` explicitly to its name before running both file blocks. The first reads the recorded entry and destination:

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

Now verify the existing file or decrypt a new one privately. This refuses directories and symlinks, never replaces an existing file, and leaves no partial target if decryption fails:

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

Repeat both file blocks for each required file. For an environment binding, replace the example `INPUT` below with its name and load the value into the recorded variable without displaying it:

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

Unset the destination variable after use. Bindings without destinations are administrator or recovery inputs; use them through their owning interface rather than inventing working files.

Continue only on success. A differing existing copy needs an explicit replacement or disposal decision. Verify the inputs through the package without printing them; leaving direnv does not delete the files.

In [public-profile mode](#optional-pass-backed-public-profiles), Kubernetes invokes `pass` directly; do not decrypt ExecCredential entries into kubeconfig files. Base generates public CA trust files without secret retrieval.

## Retrieve installation repositories

Start in prepared Bash, outside the installation's direnv scope. Handover supplies the sources, branches, full expected revisions, approved recipients and required input references. Do not guess from forge namespaces or default branches. Retrieve one sibling pair using the local or remote path, then [verify it](#verify-the-operational-checkout) before activation. Neither path overwrites an existing destination or authorizes provisioning or remote writes.

### Retrieve local repositories

Set the supplied absolute `INSTALLATION_SOURCE` and `SECRETS_SOURCE`, their `INSTALLATION_BRANCH` and `SECRETS_BRANCH`, and an absent absolute destination `WORK_DIR`. Both sources must contain the complete committed inputs; remotes and `repositoryLocations` are not needed. If you are preparing the handover, capture the revisions and the source recipient file after confirming it matches the approved recipients:

```bash
set -euo pipefail
EXPECTED_INSTALLATION_REVISION=$(git -C "$INSTALLATION_SOURCE" rev-parse "${INSTALLATION_BRANCH}^{commit}")
EXPECTED_SECRETS_REVISION=$(git -C "$SECRETS_SOURCE" rev-parse "${SECRETS_BRANCH}^{commit}")
APPROVED_RECIPIENTS_FILE="$SECRETS_SOURCE/.gpg-id"
```

#### Local operational checkout

Copy the repositories without sharing Git objects or keeping clone-created remotes. The copied inventory selects the new sibling store's name:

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

Set the authorized `INSTALLATION_REMOTE` and `INSTALLATION_BRANCH` supplied at handover. Use your own authorized Git identity. The inventory must record exact URLs and branches in both `repositoryLocations.installation` and `repositoryLocations.secrets`. Stop if the location does not match, the remote is unavailable or the branch is missing. Do not substitute another source.

#### Remote operational checkout

Set an absent absolute `WORK_DIR`. The retrieved inventory supplies the sibling store name, remote and branch:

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

After both clones succeed, [verify the operational checkout](#verify-the-operational-checkout). Preserve successful copies if a later step fails.

### Verify the operational checkout

Keep the retrieved `WORK_DIR` and exported `PASSWORD_STORE_DIR`, and use the [prepared keyring](#select-the-operating-identity). Set `EXPECTED_INSTALLATION_REVISION`, `EXPECTED_SECRETS_REVISION` and `APPROVED_RECIPIENTS_FILE` from handover, or use the verified local source values above. Check revisions and recipients, then decryption, before approving the loader:

```bash
set +x
set -euo pipefail
export VALUES="$WORK_DIR/installation.yaml"
test "$(git -C "$WORK_DIR" rev-parse HEAD)" = "$EXPECTED_INSTALLATION_REVISION"
test "$(git -C "$PASSWORD_STORE_DIR" rev-parse HEAD)" = "$EXPECTED_SECRETS_REVISION"
cmp -- "$APPROVED_RECIPIENTS_FILE" "$PASSWORD_STORE_DIR/.gpg-id"
```

For each credential needed for the intended operation, set `ENTRY` to its recorded pass reference and check decryption from the retrieved store without printing the value:

```bash
set +x
set -euo pipefail
PASSWORD_STORE_DIR="$PASSWORD_STORE_DIR" pass show "$ENTRY" >/dev/null
```

After those checks pass, enter this checkout. Run these commands separately: review the displayed root loader and inventory access bindings before running `direnv allow`:

```bash
cd "$WORK_DIR"
cat .envrc
direnv allow
```

At the next prompt, check the intended nodes and workloads through [daily operation](#daily-operation) and perform the agreed [service acceptance](#work-with-a-service). [Retrieve protected inputs](#retrieve-protected-inputs) where the package needs native files. If context files are missing, use Base's [local reconstruction](https://github.com/bartlapp/base-k3s/blob/main/README.md#reconstruct-direnv-context-files), not provisioning.

For each backed-up service, use its package procedure with this checkout's credentials to confirm the repository is reachable and the expected latest complete point is present. Record the observed point, or confirm that no store is configured, at handover. Unreachable or missing history does not block unrelated daily access; it does block reliance on [restore on startup](application-contract.md#startup-decision) or a [planned replacement](#planned-replacement) until resolved.

## Change an operator's access

Obtain authorization for the exact grant or revocation and installation or store scope. Git permissions, GPG recipients and live service identities are separate grants. Keep the remaining operator's private key and recovery access in their own custody. Before changing recipients, select the intended `PASSWORD_STORE_DIR` and `GNUPGHOME`, set `ENTRY` to a required retained entry and check decryption without printing it:

```bash
pass show "$ENTRY" >/dev/null
```

For a new recipient or changed fingerprint, follow [operating-identity setup](#select-the-operating-identity). Reuse unchanged keys already verified in this keyring. Set `RECIPIENT_FILE="$PASSWORD_STORE_DIR/.gpg-id"` and edit only the authorized additions or removals, preserving other full fingerprints. At least one remaining recipient must have demonstrated usable private-key access.

On the selected store's authorized work branch, re-encrypt through native `pass`; it may create local Git commits:

```bash
RECIPIENTS=($(cat "$RECIPIENT_FILE"))
test "${#RECIPIENTS[@]}" -gt 0 && pass init "${RECIPIENTS[@]}"
```

Continue only after re-encryption succeeds. Nested `.gpg-id` files override the root recipients; review those grants separately, without replacing them with the root grant. For an approved nested change, read that scope's recipient file into the array and use `pass init --path "$PASS_SCOPE" "${RECIPIENTS[@]}"`, with `PASS_SCOPE` the store-relative directory.

Verify that the remaining operator can decrypt required entries and retain the changed store through its authorized repository procedure. For a transfer, grant Git access separately and have the successor [retrieve independently](#retrieve-installation-repositories), decrypt with their own keyring and pass the package's useful acceptance before revoking outgoing access.

Revoking Git or GPG access cannot take back plaintext or old encrypted history. Revoke outgoing live identities and rotate affected credentials and keys through their owning procedures as authorized. Account for retained clones, backups and running clients, and preserve keys needed to decrypt retained backups.
