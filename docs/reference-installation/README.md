# Recover a Bartl installation on a separate cluster

Run one customer installation across three independent single-node K3s clusters: A (`cluster-1`) holds Restic and the synthetic test client; B (`cluster-2`) runs Keycloak, Forgejo and Paperless; C (`cluster-3`) starts empty and replaces B. A remains available. A/B/C are shorthand for these fixed IDs throughout the walkthrough. This exercises planned source retirement and recovery, not loss of the backup provider or source-independent fencing.

Follow [application installation](applications.md), [Forgejo integration](forgejo.md), [service acceptance](verification.md), [lifecycle and recovery](recovery.md), then [cleanup](#cleanup). Use separate direnv-hooked Bash terminals for the packages and infrastructure, with tracing off. Package READMEs own application preparation and lifecycle commands; this walkthrough supplies composition, retained targets and acceptance order. No company tooling or password store is required when the operator supplies protected credentials.

## Purpose and operating boundary

This is a worked integration and qualification example for independently operable Bartl packages, not the definition of Bartl or a mandatory customer topology. Three K3s clusters, Hetzner, hosting.de DNS, the selected applications, staging TLS and synthetic clients belong to this test profile. A package requires only its declared environment and dependencies; using one package does not require reproducing this lab. The hosting.de replacement has not yet passed a live cert-manager issuance/renewal run. Earlier execution evidence below belongs to its original DNS integration and revisions, not to this replacement.

For ordinary operation, use the Operator manual's [daily interactive path](../operator-workstation.md#daily-operation) or [selected package procedure](../operator-workstation.md#find-a-package-procedure). For a planned replacement, follow the package's procedure and the contract's [service recovery and activation boundary](../application-contract.md#service-recovery-and-activation) with the actual installation's inputs. The application uses existing data or restores it first, then performs the same native startup and supported migrations.

For the complete reference exercise, follow all chapters in the order above, including the additional lifecycle and backup-content checks identified in [recovery](recovery.md#operating-path-and-additional-qualification). Those checks establish evidence beyond completing a replacement; they are not steps to repeat on every ordinary recovery. Keep them in a full qualification run, with their declared inputs and handoffs. The operator confirms source retirement and activates the target under the [service responsibility boundary](../application-contract.md#service-authority-and-promotion); injecting a returning source or interrupted production cutover is not part of this exercise.

The ordinary path develops and tests the competent installation administrator's executable procedure. Later tooling may automate that same work through the supplied interfaces; it must not compensate for missing package behavior. Keep the additional qualification exercises separate from the operations such tooling would perform in everyday use.

## Prerequisites and cost

Use the [Operator manual's workstation setup](../operator-workstation.md#tools), compatible kubectl, Helm 4, Mike Farah yq v4, jq, OpenSSL, curl and shasum. Native Restic 0.19.1 is installed on A by [client preparation](applications.md#prepare-the-verification-client-on-a), not on the workstation. You need an authorized dedicated Hetzner project, a registered SSH identity, a publicly delegated hosting.de zone and a zone-scoped DNS runtime credential, separate from provider administration credentials. Select and approve three Debian 13 amd64 servers in `hel1` or the retained locations. The synthetic profile uses CPX32 on A and CPX42 on B/C; check the selected charts' requests/limits, all claims, export/restore staging and node headroom before changing those sizes or the workload. Include IPv4 and traffic; powered-off servers still cost money. No additional volumes, load balancers, snapshots or paid backups are required by this node-local exercise.

Service-DNS record administration additionally requires its separately authorized `HOSTINGDE_OPERATOR_API_KEY` on the workstation. The record-management helpers use only that key; `HOSTINGDE_API_KEY` is reserved for certificate runtime custody and Kubernetes. Keep the two credentials independently retained, never substitute one for the other, and never put the operator credential in a runtime Secret.

Run the workstation's [common check](../operator-workstation.md#check-the-workstation) and [Hetzner check](../operator-workstation.md#hetzner-operations). This exercise accepts supplied credentials; the encrypted-store and GitHub-administration checks apply only if you use those arrangements.

The administrator and A must have distinct, verified public source addresses. A first acts as the denied Paperless client, then becomes an allowed acceptance client; no fourth host or additional client location is required. During the denial test A reaches C through the existing firewall rule but must receive HTTP 403 from the application allowlist. Confirm released artifacts, protected input custody, capacity and the agreed spending/lifetime/teardown scope before provisioning; no local source candidate substitutes for a selected public release.

Before provisioning, complete the [release selection gate](#release-selection). The walkthrough uses latest stable packages, not prerelease overrides or an artificial older native source.

After initializing the working directory below, prepare the [test CA bundle](#prepare-test-client-trust) before provisioning. The selected Paperless and Forgejo releases supply the linked native client-trust handoffs. Changing the issuer URL alone does not establish trust in staging certificates.

```bash
set -euo pipefail
set +x
set +o history
umask 077
eval "$(direnv hook bash)"
: "${HCLOUD_TOKEN:?Supply the authorized project credential}"
: "${HOSTINGDE_API_KEY:?Supply the authorized zone-scoped certificate runtime credential}"
: "${HOSTINGDE_OPERATOR_API_KEY:?Supply the separately authorized service-DNS operator credential}"
export HCLOUD_TOKEN HOSTINGDE_API_KEY HOSTINGDE_OPERATOR_API_KEY
export ACME_HETZNER_TOKEN="$HCLOUD_TOKEN"
export HETZNER_CREDENTIAL='{"environment":"ACME_HETZNER_TOKEN"}'
export CUSTOMER_ID=${CUSTOMER_ID:-acme}
: "${HETZNER_PROJECT:?Supply the authorized Hetzner project designation}"
export HETZNER_PROJECT
export INSTALLATION_ID=${INSTALLATION_ID:-$CUSTOMER_ID}
export WORK_DIR_ROOT=${WORK_DIR_ROOT:-"$HOME/bartl"}
export WORK_DIR=${WORK_DIR:-"$WORK_DIR_ROOT/$CUSTOMER_ID/${INSTALLATION_ID}-installation"}
case "$WORK_DIR" in /*) ;; *) printf 'Absolute WORK_DIR required\n' >&2; exit 1;; esac
export VALUES="$WORK_DIR/installation.yaml"
case "$VALUES" in /*) ;; *) printf 'Absolute VALUES required\n' >&2; exit 1;; esac
mkdir -p "$WORK_DIR/packages" "$WORK_DIR/operations" "$WORK_DIR/evidence"
if test ! -e "$VALUES"; then
  BASE_DOMAIN="${BASE_DOMAIN:?Select the authorized publicly delegated DNS root}" yq -n '
    .schemaVersion = 1 | .customer = strenv(CUSTOMER_ID) |
    .installation = strenv(INSTALLATION_ID) | .dns.root = strenv(BASE_DOMAIN)
  ' > "$VALUES"
fi
yq -e '.schemaVersion == 1' "$VALUES" >/dev/null
cd "$WORK_DIR"
hcloud server list
hcloud primary-ip list
hcloud server-type describe cpx32
printf 'header = "Authorization: Bearer %s"\n' "$HCLOUD_TOKEN" |
  curl --config - --fail-with-body --silent --show-error https://api.hetzner.cloud/v1/pricing |
  jq '.pricing | {currency,vat_rate,server_types,primary_ips}'
```

For a real run, review the retained installation identity and DNS root before provisioning. Existing values are authoritative. Do not regenerate identity or start another installation file when resuming an interrupted run.

The reference exercise supplies its provider token through the explicitly named `ACME_HETZNER_TOKEN` input. Base records `HETZNER_CREDENTIAL` during provider registration and derives native `HCLOUD_TOKEN` only in machine scope. Preserve an existing provider binding on resumption.

## Build three independent K3s bases

Use the [base-k3s recipe](https://github.com/bartlapp/base-k3s/blob/main/README.md) with its checkout selected as `BASE_REPO`, the existing `WORK_DIR` and authorized `HETZNER_PROJECT`. Do not recreate `installation.yaml`. Before the first pass, if the supplied record has no root `.envrc` yet:

```bash
cp "$BASE_REPO/installation.envrc" "$WORK_DIR/.envrc"
cd "$WORK_DIR"
cat .envrc
direnv allow
```

For a prepared installation, use only `cd "$WORK_DIR"` instead. At the next prompt, follow Base's [Hetzner provisioning procedure](https://github.com/bartlapp/base-k3s/blob/main/docs/hetzner.md#register-the-hetzner-project), starting at **Register the Hetzner project** before **Define the new cluster**; preserve that provider binding on subsequent passes. Choose `NEW_CLUSTER_ID=cluster-1` and `NEW_VM_ID=vm-1`, followed by `cluster-2`/`vm-2` and `cluster-3`/`vm-3` for the next passes. Its handoff enters cluster scope and continues through the [common K3s procedure](https://github.com/bartlapp/base-k3s/blob/main/docs/k3s.md#install-k3s), including verification and retained access. Subsequent new-cluster passes start at **Define the new cluster** in the Hetzner procedure. These are creation inputs, separate from active cluster selection. Existing clusters use **Work with an existing cluster**.

Each server must be independent, not joined to another cluster. Base records machine identities and IP allocations under the referenced `vms` entry, and API access and typed firewall observations under the cluster. Do not repeat uncertain creation: reconcile the retained intent and live provider inventory first.

The root `.envrc` defines access paths; cluster selectors choose the target. After the three passes, use those definitions for verification:

```bash
for cluster in cluster-1 cluster-2 cluster-3; do
  context=$(CLUSTER="$cluster" yq -er '.clusters[strenv(CLUSTER)].kubeconfig.context | select(tag == "!!str" and . != "")' "$VALUES") || exit 1
  direnv exec "$WORK_DIR/clusters/$cluster" kubectl --context "$context" get nodes,storageclass
  direnv exec "$WORK_DIR/clusters/$cluster" kubectl --context "$context" get namespace kube-system -o jsonpath='{.metadata.uid}{"\n"}'
done
context=$(yq -er '.clusters."cluster-3".kubeconfig.context | select(tag == "!!str" and . != "")' "$VALUES") || exit 1
direnv exec "$WORK_DIR/clusters/cluster-3" kubectl --context "$context" get namespaces,pvc --all-namespaces
```

Require three distinct `kube-system` UIDs, one Ready node per cluster, usable CoreDNS/local-path/Traefik/cert-manager, enforced NetworkPolicy and empty application state on C. Restrict SSH/API to the administrator; allow required HTTPS and Git SSH paths deliberately.

## Test TLS profile

Use [Let's Encrypt staging](https://letsencrypt.org/docs/staging-environment/) for this synthetic exercise. Prepare one cert-manager DNS-01 issuer per cluster, separately from application charts; never copy certificates from a previous run.

After Base preparation, use the [shared hosting.de DNS-01 procedure](https://github.com/bartlapp/base-k3s/blob/main/docs/k3s.md#hostingde) in each cluster's workstation shell, including its restricted rendered RBAC, not a direct Helm install. Derive the suffix from the retained installation and keep these values instead of the shared procedure's examples. Public delegation must resolve to the hosting.de zone before issuance; API visibility alone does not satisfy this gate:

```bash
export DNS_SUFFIX
DNS_SUFFIX=$(yq -er '.dns.root' "$VALUES")
export ACME_SERVER=https://acme-staging-v02.api.letsencrypt.org/directory
```

Complete webhook/credential/issuer preparation on A, B and C before installing applications. Reuse these choices, not an issuer selected separately by each application. On resumption, read the existing ClusterIssuer as described in the shared procedure. During each package's TLS preparation, use its per-application Certificate handoff and return with the ready Secret before Helm installation. DNS-01 works while application ingress is disabled and ports 80/443 are restricted. Renewal requires no temporary public firewall opening.

Staging certificates are not publicly trusted. Keep certificate and hostname verification enabled and supply staging roots only to isolated test clients, never ordinary workstation/browser trust. Client trust must cover the operator's curl calls, A's curl/Git/Restic calls, the browser and server-side OIDC clients.

| Client path                | Existing interface and prerequisite                                                                                                                                                                                                                                                                                                                                                                    |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Backup operations          | Repository credential directories support `ca.crt`; native Restic supports `--cacert`. Supply the test CA bundle through that existing handoff.                                                                                                                                                                                                                                                        |
| Operator and A             | curl supports `CURL_CA_BUNDLE`/`--cacert`, Git supports `GIT_SSL_CAINFO`, and Restic supports `--cacert`. Keep this configuration scoped to the isolated test environment.                                                                                                                                                                                                                             |
| Browser                    | Use an isolated browser trust store with staging roots, not certificate-error bypasses. A new profile is insufficient if it still shares ordinary OS trust.                                                                                                                                                                                                                                            |
| Paperless and Forgejo OIDC | Supply the complete test CA bundle through [Paperless's native client trust](https://github.com/bartlapp/bartl-paperless/blob/main/README.md#custom-client-ca-trust) and [Forgejo's native client trust](https://github.com/bartlapp/bartl-forgejo/blob/main/README.md#custom-client-ca-trust) before creating their configuration Secrets. Use the procedures matching the resolved stable artifacts. |

### Prepare test client trust

Use a dedicated test shell. After the initial working-directory block and before creating the bases, obtain the [Mozilla public roots distributed by curl](https://curl.se/docs/caextract.html) and the four roots linked by [LE's staging documentation](https://letsencrypt.org/docs/staging-environment/#root-cas). Fetch with ordinary verified HTTPS before selecting test trust:

```bash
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

The bundle retains every public and staging certificate but omits source comments and headings, so it can also enter the inventory's certificate-only `certificateAuthorities` handoff. Keep the downloaded source files unchanged.

On resumption reuse this run's bundle. Select it in each dedicated workstation test terminal; public roots remain included for provider APIs and artifact downloads:

```bash
export TEST_CA_BUNDLE="$WORK_DIR/test-trust/ca-bundle.pem"
export CURL_CA_BUNDLE="$TEST_CA_BUNDLE" GIT_SSL_CAINFO="$TEST_CA_BUNDLE"
curl --fail --silent --show-error https://valid.x1.staging-test-certs.letsencrypt.org/ --output /dev/null
```

Before **Prepare application credentials and configuration** for Paperless or **Prepare native identity and configuration** for Forgejo, place the same bundle at the package's retained input path:

```bash
mkdir -p "$INSTALL_DIR/protected/client-ca"
cp "$WORK_DIR/test-trust/ca-bundle.pem" "$INSTALL_DIR/protected/client-ca/ca-bundle.pem"
```

Complete each package's native trust handoff, including Forgejo's `SSL_CERT_FILE` marker, before creating the configuration Secret. Replacements retain these inputs through the package recovery procedure. This does not configure backup trust: supply the bundle as each repository reader/writer's `ca.crt` through the existing backup handoff. Copy it to A's isolated client directory and select `CURL_CA_BUNDLE` and `GIT_SSL_CAINFO` there as well; use the same file with native Restic's `--cacert`.

Use a dedicated Firefox profile for browser acceptance, with [automatic OS-root import disabled](https://support.mozilla.org/en-US/kb/how-disable-enterprise-roots-preference). On macOS:

```bash
mkdir "$WORK_DIR/test-trust/firefox-profile"
printf '%s\n' 'user_pref("security.enterprise_roots.enabled", false);' \
  > "$WORK_DIR/test-trust/firefox-profile/user.js"
"/Applications/Firefox.app/Contents/MacOS/firefox" --new-instance \
  --profile "$WORK_DIR/test-trust/firefox-profile" about:preferences#privacy
```

On Linux use the installed `firefox` binary with the same arguments. In this profile's **Privacy & Security → Certificates → View Certificates → Authorities → Import**, import `x1.pem`, `x2.pem`, `ye.pem` and `yr.pem` from this run's `test-trust` directory, granting website identification trust. Open `https://valid.x1.staging-test-certs.letsencrypt.org/` and require normal verified access without a warning exception. Reuse only this profile for the exercise; do not import into the ordinary browser or OS trust store. On resumption reopen the existing profile rather than recreating it. Close the test browser and dedicated shells after the exercise.

Chrome 134 or newer is an alternative when its [Certificate Manager](https://chromium.googlesource.com/chromium/src.git/+/refs/heads/main/net/data/ssl/chrome_root_store/faq.md#whats-the-chrome-certificate-manager) offers profile-local **Installed by you** certificates. Use an isolated test/automation profile with no unrelated users or sessions; verify its actual **Profile Path** at `chrome://version`. In `chrome://certificate-manager`, disable **Use imported local certificates from your operating system**. Open **Installed by you → Import to Trusted certificates** and import the same four staging roots. Do not use **Manage imported certificates from MacOS**, which changes operating-system trust. Keep automation's HTTPS-error bypass disabled and require the staging test page to render normally. At cleanup remove the four imported roots and dispose of the test profile; never modify the ordinary browser profile.

For headless Linux Chrome where the native import dialog is unavailable, use Chromium's [documented NSS command-line procedure](https://chromium.googlesource.com/chromium/src/+/HEAD/docs/linux/cert_management.md) in a dedicated disposable OS account, never the operator's ordinary home. Install `chromium` and `libnss3-tools` through the host package manager. Copy the four roots into that account's `test-trust/` directory. In its shell, for a fresh NSS database:

```bash
umask 077
mkdir -p "$HOME/.local/share/pki/nssdb"
certutil -N --empty-password -d "sql:$HOME/.local/share/pki/nssdb"
for root in x1 x2 ye yr; do
  certutil -A -d "sql:$HOME/.local/share/pki/nssdb" -t "C,," \
    -n "ACME staging $root" -i "$HOME/test-trust/$root.pem"
done
certutil -L -d "sql:$HOME/.local/share/pki/nssdb"
chromium --headless --user-data-dir="$HOME/chrome-profile" \
  --remote-debugging-address=127.0.0.1 --remote-debugging-port=9222 \
  --proxy-server=socks5://127.0.0.1:1080 \
  --no-first-run --disable-sync about:blank
```

Keep Chrome's sandbox enabled. This path uses only the dedicated account's NSS trust; leave imported-local-certificate use enabled in that isolated Linux profile. Keep automation's HTTPS-error bypass disabled.

A browser on an application host can reach its own ingress through cluster masquerading: its public egress address is then not the address the ingress sees. Do not admit the cluster bridge or widen the review CIDR to accommodate this. Route the isolated browser through the operator workstation, retaining the administrator's public address as the review source. Restrict the reverse SOCKS forward to the selected public service endpoints; an unrestricted reverse proxy would expose other workstation-reachable destinations.

In a dedicated workstation terminal, use the retained installation's environment and the endpoint variables from [Prepare workstation commands](#prepare-workstation-commands). Select C for this walkthrough so the browser survives B's retirement. For standalone package qualification, select the already approved qualification cluster instead. Start this forward after the relevant service connections exist; when another endpoint becomes available, reread the endpoint variables and restart the forward with the updated list:

```bash
export BROWSER_CLUSTER=cluster-3
BROWSER_DESTINATIONS="api.ipify.org:443 valid.x1.staging-test-certs.letsencrypt.org:443 wrong.host.badssl.com:443"
for hostname in "${KC_HOST:-}" "${FORGEJO_HOST:-}" "${PAPERLESS_HOST:-}"; do
  if [ -n "$hostname" ]; then
    BROWSER_DESTINATIONS="$BROWSER_DESTINATIONS $hostname:443"
  fi
done
ssh -F "$WORK_DIR/clusters/$BROWSER_CLUSTER/base/ssh.config" \
  -N -L 127.0.0.1:29222:127.0.0.1:9222 -R 127.0.0.1:1080 \
  -o ServerAliveInterval=30 -o ServerAliveCountMax=3 \
  -o ExitOnForwardFailure=yes -o "PermitRemoteOpen=$BROWSER_DESTINATIONS" \
  "$BROWSER_CLUSTER-node1"
```

Connect existing browser automation to `http://127.0.0.1:29222`; neither the debugging endpoint nor the SOCKS listener is public. In the browser, require `https://api.ipify.org` to show the workstation's `ADMIN_IP`, normal rendering of the staging test page, and rejection of `https://wrong.host.badssl.com/` for its hostname mismatch. Then repeat the package's allowed, independent denied, and forged-forwarding-header admission probes. The failed direct same-host probe is not successful acceptance. Keep the forward running while using this browser.

At teardown, close the browser through CDP or terminate only its verified main process/profile, then close the SSH forward and remove the owned profile/trust files. Never terminate processes by account UID on a Kubernetes host: unrelated containers can use that same numeric UID. A disposable VM's account disappears with the VM; do not force account removal while other processes use its UID.

## Release selection

Before provisioning, check that latest stable supplies the required interface using the read-only commands below. At each package's installation step, native Helm acquisition resolves the stable artifact and retains that exact selection in `installation.yaml`; use its matching release procedures. On resumption, reuse the recorded selection. Before planned replacement, resolve the target once and check its declared data compatibility before interrupting the source.

This exercise starts with the selected packages' native defaults and tests their composed operation and replacement. Do not install an older native version merely to manufacture an upgrade. If source and target resolve to the same release, the result is same-release recovery, not upgrade evidence. No compatibility with historical installations is required for this fresh lab.

The procedures below require the application-owned `v1alpha2` runtime interface, Secret-only TLS charts, native client-CA support and Paperless's complete database/file capture. If stable acquisition returns an incompatible interface, stop before infrastructure creation and use that release's matching procedure. Do not silently substitute a prerelease or claim that editing documentation delivered a stable artifact. Explicit candidate qualification supplies its local archives instead of the `helm pull` below; it does not establish public availability.

```bash
for package in keycloak paperless restic forgejo; do
  stage=$(mktemp -d "$WORK_DIR/packages/.preflight.XXXXXX")
  helm pull "oci://ghcr.io/bartlapp/bartl-$package" --untar --untardir "$stage"
  chart="$stage/bartl-$package"
  helm show crds "$chart" |
    yq -e '.spec.versions[] | select(.name == "v1alpha2" and .served == true) |
      .schema.openAPIV3Schema.properties.spec.properties.running.type == "boolean"' >/dev/null
  jq -e '.definitions.service.properties | has("tls") | not' "$chart/interface.schema.json"
  rm -r "$stage"
done
```

This checks artifact availability without Kubernetes access. It does not create an installation selection or qualify the package. Stop on failure; after it passes, check the matching release procedures for client trust and capture support before [building the bases](#build-three-independent-k3s-bases).

## Package handoffs

Create deployments only through their package's new-installation procedure: Restic on A, Keycloak and Paperless on B, then Forgejo on B. Do not pre-create service, package or replacement records: the package creation blocks initialize those entries.

| Package   | Deployment / instance / package key | Cluster     | Namespace       | Helm release |
| --------- | ----------------------------------- | ----------- | --------------- | ------------ |
| Restic    | `restic`                            | `cluster-1` | `backup`        | `backup`     |
| Keycloak  | `keycloak`                          | `cluster-2` | `keycloak-blue` | `keycloak`   |
| Forgejo   | `forgejo`                           | `cluster-2` | `forgejo`       | `forgejo`    |
| Paperless | `paperless`                         | `cluster-2` | `paperless`     | `paperless`  |

Package procedures own directory selectors, chart acquisition and native-version selection. Pass the selected `deployment` to the chart for placement and static declarations. Use the package's native defaults; runtime intent belongs to the application CR, not chart values. See [Qualification](#qualification) for historical exercised compositions, not a list of versions to install.

Use empty application targets. This composition is not a qualified upgrade from the historical walkthrough. Choose `keycloak-replacement`, `forgejo-replacement` and `paperless-replacement` only at their package replacement steps. A package or handoff mismatch stops the affected path: correct its owner, then exercise the corrected procedure rather than improvising past it.

The synthetic five-minute capture schedules make actual scheduled runs observable during the exercise; they are not production defaults. Suspend them at the package's documented interruption boundaries, retain their original values and restore them only after acceptance. Keep capacity and the approved lifetime sufficient for the selected runs.

## Prepare workstation commands

Retain the walkthrough's workstation helper under `operations/` as a derived local working file. On resume source it after selecting `WORK_DIR` and `VALUES`. It reads cluster access from each activated direnv scope and retains the recorded A/B/C contexts separately from the terminal's interactive selection. It also reads cross-service endpoints and test inputs; it neither selects a package nor renders Helm inputs. The same access lookup accepts independently supplied kubeconfigs through the [supplied-access procedure](../installation-access.md#use-supplied-cluster-access), without `pass`. Do not recreate removed bootstrap kubeconfigs. Resume the intended deployment before each package operation. Test fixtures and receipts under `evidence/` are temporary comparison inputs for this exercise, not a customer qualification diary; reusable results belong in the release/integration record.

```bash
cat > "$WORK_DIR/operations/workstation.env" <<'ENV'
: "${WORK_DIR:?}" "${VALUES:?}"
A_CONTEXT=$(yq -er '.clusters."cluster-1".kubeconfig.context | select(tag == "!!str" and . != "")' "$VALUES") || return 1
B_CONTEXT=$(yq -er '.clusters."cluster-2".kubeconfig.context | select(tag == "!!str" and . != "")' "$VALUES") || return 1
C_CONTEXT=$(yq -er '.clusters."cluster-3".kubeconfig.context | select(tag == "!!str" and . != "")' "$VALUES") || return 1
KA=$(direnv exec "$WORK_DIR/clusters/cluster-1" bash -c 'printf "%s\n" "${KUBECONFIG:?Cluster access must be activated}"') || return 1
KB=$(direnv exec "$WORK_DIR/clusters/cluster-2" bash -c 'printf "%s\n" "${KUBECONFIG:?Cluster access must be activated}"') || return 1
KC=$(direnv exec "$WORK_DIR/clusters/cluster-3" bash -c 'printf "%s\n" "${KUBECONFIG:?Cluster access must be activated}"') || return 1
export KA KB KC A_CONTEXT B_CONTEXT C_CONTEXT
A_VM=$(yq -o=json '.clusters."cluster-1".nodes' "$VALUES" | jq -er 'if length == 1 and (to_entries[0].value.role == "server") then keys[0] else error("Expected one server VM") end')
B_VM=$(yq -o=json '.clusters."cluster-2".nodes' "$VALUES" | jq -er 'if length == 1 and (to_entries[0].value.role == "server") then keys[0] else error("Expected one server VM") end')
C_VM=$(yq -o=json '.clusters."cluster-3".nodes' "$VALUES" | jq -er 'if length == 1 and (to_entries[0].value.role == "server") then keys[0] else error("Expected one server VM") end')
export A_VM B_VM C_VM
A_IP=$(yq -er '.vms[strenv(A_VM)].observed.primaryIPv4.address' "$VALUES")
B_IP=$(yq -er '.vms[strenv(B_VM)].observed.primaryIPv4.address' "$VALUES")
C_IP=$(yq -er '.vms[strenv(C_VM)].observed.primaryIPv4.address' "$VALUES")
DNS_ZONE=$(yq -o=json '.' "$VALUES" | jq -er '
  (if .dns | has("provider") then
    .dns.provider as $id |
    if ($id | type != "string" or length == 0) then error("Invalid DNS provider reference")
    elif (.providers | type != "object" or (has($id) | not)) then error("Unresolved DNS provider reference")
    elif (.providers[$id] | type != "object") then error("Invalid selected DNS provider")
    elif .providers[$id].scope.zone == null then .dns.root
    else .providers[$id].scope.zone end
  else .dns.root end) |
  if type == "string" and length > 0 and length <= 254 and
    (rtrimstr(".") | split(".") | all(.[];
      length <= 63 and test("^[A-Za-z0-9][A-Za-z0-9-]*$") and test("[A-Za-z0-9]$")))
  then . else error("A valid DNS zone is required") end') || return 1
export RESTIC_CONNECTIONS="$WORK_DIR/clusters/cluster-1/applications/restic/restic-connections.yaml"
export KC_CONNECTIONS="$WORK_DIR/clusters/cluster-2/applications/keycloak/connections.yaml"
export FORGEJO_CONNECTIONS="$WORK_DIR/clusters/cluster-2/applications/forgejo/forgejo-connections.yaml"
export PAPERLESS_CONNECTIONS="$WORK_DIR/clusters/cluster-2/applications/paperless/paperless-connections.yaml"
if [ -s "$RESTIC_CONNECTIONS" ]; then
  BACKUP_HOST=$(yq -er '.services.restic.endpoints.https.hostname' "$RESTIC_CONNECTIONS")
  export BACKUP_HOST
fi
if [ -s "$KC_CONNECTIONS" ]; then
  KC_HOST=$(yq -er '.services.keycloak.endpoints.https.hostname' "$KC_CONNECTIONS")
  KC_ISSUER=$(yq -er '.services.keycloak.oidc.issuer' "$KC_CONNECTIONS")
  export KC_HOST KC_ISSUER
fi
if [ -s "$FORGEJO_CONNECTIONS" ]; then
  FORGEJO_HOST=$(yq -er '.services.forgejo.endpoints.https.hostname' "$FORGEJO_CONNECTIONS")
  export FORGEJO_HOST
fi
if [ -s "$PAPERLESS_CONNECTIONS" ]; then
  PAPERLESS_HOST=$(yq -er '.services.paperless.endpoints.https.hostname' "$PAPERLESS_CONNECTIONS")
  export PAPERLESS_HOST
fi
ADMIN_IP=$(curl --ipv4 --fail --silent --show-error https://api.ipify.org)
DNS_API=https://secure.hosting.de/api/dns/v1/json
hostingde() {
  local request
  request=$(jq -cse 'if length == 1 and (env.HOSTINGDE_OPERATOR_API_KEY | length) > 0
    then .[0] + {authToken:env.HOSTINGDE_OPERATOR_API_KEY}
    else error("One request and a service-DNS operator credential are required") end') || return
  printf %s "$request" |
    curl --fail --silent --show-error --header 'Content-Type: application/json' \
      --data-binary @- "$DNS_API/$1" |
    jq -e 'if .status == "success" or .status == "pending" then .response
      else error("hosting.de request failed; inspect provider status without printing credentials") end'
}
hostingde_zone() {
  local zone attempt
  for attempt in {0..24}; do
    zone=$(jq -nc --arg zone "$DNS_ZONE" '{filter:{field:"zoneName",value:$zone},limit:2,page:1}' |
      hostingde zoneConfigsFind |
      jq -ce --arg zone "$DNS_ZONE" '
        if .totalEntries == 1 and (.data | length) == 1 and .data[0].name == $zone and
          (.data[0].id | type) == "string" and (.data[0].id | length) > 0
        then .data[0] else error("Expected one exact DNS zone") end') || return
    case "$(jq -er '.status' <<< "$zone")" in
      active) printf '%s\n' "$zone"; return ;;
      pending|blocked) ;;
      *) printf 'DNS zone has no active or pending update state\n' >&2; return 1 ;;
    esac
    if [ "$attempt" -eq 24 ]; then
      printf 'Timed out waiting for the DNS zone to become active\n' >&2
      return 1
    fi
    sleep 5 || return
  done
}
hostingde_records() {
  local zone_id
  zone_id=$(hostingde_zone | jq -er '.id') || return
  jq -nc --arg id "$zone_id" '{filter:{field:"zoneConfigId",value:$id},limit:1000,page:1}' |
    hostingde recordsFind |
    jq -e 'if .totalPages <= 1 then .data else error("Page through all records before proceeding") end'
}
current_condition() {
  : "${1:?Kubeconfig required}" "${2:?Recorded context required}" "${3:?Namespace required}" "${4:?Resource required}" "${5:?Condition required}"
  kubectl --kubeconfig "$1" --context "$2" -n "$3" get "$4" -o json |
    jq -e --arg condition "$5" '.metadata.generation as $g |
      .status.observedGeneration==$g and any(.status.conditions[];
      .type==$condition and .status=="True" and .observedGeneration==$g)'
}
ENV
source "$WORK_DIR/operations/workstation.env"
```

Without `dns.provider`, `DNS_ZONE` is exactly `dns.root`, regardless of other provider entries. With a selected provider ID, it uses only that provider's `scope.zone`, falling back to `dns.root` when the selected provider has no zone. An invalid or unresolved provider reference or malformed effective zone stops helper loading.

The helpers use only `HOSTINGDE_OPERATOR_API_KEY` with the [hosting.de DNS API](https://www.hosting.de/api/#list-records) and stop on incomplete pagination. After a pending update, zone reads wait for `active`, with at most 24 five-second waits (120 seconds plus API request time). Only `pending` and the API's update-time `blocked` state are retried; API errors, missing or different zones and other states fail immediately. A timeout stops the operation without retrying its write. Reread the exact records after activation; after an uncertain response, reconcile by reading, never retry a write blindly. The helpers refuse an empty request or absent operator credential before any HTTP call, even when a certificate runtime key is available.

For each additional workstation terminal, start Bash with its direnv hook, enter the **same retained installation root**, and wait for the next prompt. The default example is:

```bash
eval "$(direnv hook bash)"
cd "${WORK_DIR_ROOT:-$HOME/bartl}/acme/acme-installation"
```

Then source `"$WORK_DIR/operations/workstation.env"` before entering the package's named deployment directory. Use the actual selected root when it differs. A new terminal does not inherit another terminal's exports: supply provider/DNS credentials from the same authorized source for terminals executing those operations. Do not carry generic package variables across terminals or recreate the installation.

Protected inputs remain independently usable outside B/C and their Keycloak. Synthetic payloads live on A under `/root/bartl-reference/{forgejo,paperless}`. Configuration is only `VALUES`; derived remote `installation.env` exports test-client endpoints and identity but is never authoritative installation configuration.

## Cleanup

After authorized data disposition, remove reachable Paperless and Forgejo targets through their package finalization/uninstall steps, not the subsequent reinstall blocks. Remove Paperless's operator-owned review Ingress/Middleware if still present. Remove Keycloak next and Restic last. Keep backup access and DNS usable until required publication and package finalization finish. Preserve independently required history and keys; do not restart retired B for cosmetic uninstall.

In each reachable application's selected shell, use its retained connection declaration after application finalization. Resumption does not retain the issuance shell's variables:

| Package   | Connection declaration under `INSTALL_DIR` |
| --------- | ------------------------------------------ |
| Keycloak  | `connections.yaml`                         |
| Restic    | `restic-connections.yaml`                  |
| Forgejo   | `forgejo-connections.yaml`                 |
| Paperless | `paperless-connections.yaml`               |

```bash
CONNECTIONS="$INSTALL_DIR/restic-connections.yaml"  # Use this package's filename from the table.
TLS_HOST=$(yq -er '.services[strenv(INSTANCE)].endpoints.https.hostname' "$CONNECTIONS")
TLS_SECRET=$(yq -er '.credentials.bindings[strenv(INSTANCE)].tls.secretName' "$CONNECTIONS")
kubectl --context "$KUBE_CONTEXT" -n "$NS" delete "certificate/$TLS_SECRET" --wait=true
kubectl --context "$KUBE_CONTEXT" -n "$NS" get challenges
for resolver in $(dig +short "$DNS_ZONE" NS); do
  dig @"$resolver" "_acme-challenge.$TLS_HOST" TXT +norecurse +noall +comments +answer
done
```

Keep cert-manager, the webhook and credentials running until challenge cleanup completes. Require no run-owned TXT values at every authoritative server. B is already off; inspect its challenge names through DNS without restarting it, and remove only confirmed run-owned leftover values from their RRsets if needed.

If a failed target reports `Stopped` but not `Quiescent`, its normal uninstall precondition has not passed. Do not erase the failure to satisfy it. For explicitly authorized disposal of this entire synthetic lab, retain diagnostics, enforce host retirement and destroy only the inspected, independently owned VM and its local data through Base. This is destructive failed-target disposal, not successful application uninstall or recovery.

Retain `VALUES` and access files until all cloud deletions finish. Inspect this run's retained A records, comparing the live names and addresses with `operations.dns`; never delete the zone or unrelated names:

```bash
hostingde_zone
hostingde_records | jq .
yq '.operations.dns' "$VALUES"
```

For each inspected, run-owned hostname, select it once. If it is already absent, skip deletion and verify DNS. Delete only the exact expected exclusive A record; an additional value stops this block rather than deleting unrelated data. The [hosting.de recordsUpdate API](https://www.hosting.de/api/#updating-records-in-a-zone) changes only the supplied records, not the zone or unrelated values:

```bash
HOST="$BACKUP_HOST"  # Then repeat for KC_HOST, FORGEJO_HOST and PAPERLESS_HOST.
case "$HOST" in *."$DNS_ZONE") ;; *) exit 1 ;; esac
EXPECTED_IP=$(HOST="$HOST" yq -er '.operations.dns[strenv(HOST)].address' "$VALUES")
hostingde_records | jq -e --arg host "$HOST" --arg ip "$EXPECTED_IP" '
  [.[] | select(.name == $host and .type == "A")] |
  select(length == 1 and .[0].content == $ip) |
  {recordsToDelete:map({id,name,type,content,ttl}),recordsToAdd:[],recordsToModify:[]}' |
  jq --arg zone "$DNS_ZONE" '. + {zoneName:$zone}' | hostingde recordsUpdate
hostingde_records | jq -e --arg host "$HOST" 'all(.[]; .name != $host or .type != "A")'
for resolver in $(dig +short "$DNS_ZONE" NS); do
  dig @"$resolver" "$HOST" A +norecurse +noall +comments +answer
  dig @"$resolver" "_acme-challenge.$HOST" TXT +norecurse +noall +comments +answer
done
```

Require authoritative replies with no A answer or run-owned challenge TXT value; timeout/SERVFAIL is not proof of deletion. After interruption, inspect current records and continue only with remaining owned records. Respect provider retry intervals. API acceptance can precede authoritative convergence: wait for all authoritative servers before releasing addresses.

Then select each cluster's separate Hetzner machine context for `cluster-2`, `cluster-3`, and finally `cluster-1`, and follow Base's [Remove the selected cluster](https://github.com/bartlapp/base-k3s/blob/main/README.md#remove-the-selected-cluster). Inspect remaining consumers and compare live resources with retained observations before authorizing deletion. Base removes cluster/VM and retired deployment records only after resource absence is verified. For interrupted provisioning/deletion, reconcile the provider inventory and remove only remaining owned resources instead of replaying the normal recipe. Deleting A destroys the synthetic backup history. Confirm no run-owned provider allocations remain. Local deletion is a separate authorized retention decision.

## Qualification

The November 29 run completed this reference exercise. The unexercised cutover-interruption and returning-source scenarios recorded below are evidence limits, not outstanding ACME acceptance tasks under the [service responsibility and qualification boundary](../application-contract.md#service-authority-and-promotion). This clarification adds no runtime evidence and does not qualify provider-loss recovery or automatic failover.

### November 29 stable composition

The complete planned-retirement reference exercise passed on 2026-11-29 with three independent Debian 13 amd64 hosts in `hel1`: CPX32 on A and CPX42 on B/C, K3s `v1.36.5+k3s1`, cert-manager `v1.21.3` and Helm `v4.3.2`. It started from walkthrough source `35465d9fc129313abe0b09bea2df43c88c631171` and incorporated the exercised issuer-handoff correction `173992d1ee16cc6235b227074c083381aa17f448`. Base source was `7f4007afa223ec69b5ee0079c16b40ad72e18b08`.

Native unversioned Helm acquisition supplied these public stable packages; no local runtime build or prerelease substitution was used. Source and target resolved to the same releases and native versions, so this is reconstruction evidence, not a manufactured upgrade. Running controller, worker and native container identities on the accepted composition matched their immutable workload pins. Package release records retain their full image identities and standalone qualification; this record owns the composed result.

| Package / release record                                                           | Native version  | OCI chart manifest SHA-256                                         |
| ---------------------------------------------------------------------------------- | --------------- | ------------------------------------------------------------------ |
| [Restic 0.4.1](https://github.com/bartlapp/bartl-restic/releases/tag/v0.4.1)       | Restic 0.19.1   | `20a11309a261589a25fef3cfd2b4c740c4420c28eaf1f581babb75c793abf248` |
| [Keycloak 0.9.1](https://github.com/bartlapp/bartl-keycloak/releases/tag/v0.9.1)   | Keycloak 26.6.2 | `cea667ff557c605ce668f0317c37fc1565c98022879132308c76faee3e2ad910` |
| [Paperless 0.3.0](https://github.com/bartlapp/bartl-paperless/releases/tag/v0.3.0) | Paperless 3.3.1 | `8566c95870d2151522f669baaf9e16f61cf06248b3516fdae97a38567410b7e4` |
| [Forgejo 0.3.0](https://github.com/bartlapp/bartl-forgejo/releases/tag/v0.3.0)     | Forgejo 17.0.1  | `5582ffd883f1c658ed93312fbbebb0199a0859613035f5df703a7eb9244c3688` |

Source acceptance covered native administration, real browser OIDC, private Git HTTP/SSH and LFS, issue/PR/attachment/package/release data, and Paperless ingestion, indexed search, original bytes and distinct reader/denied-user permissions. All three applications restarted with Restic unavailable, then passed dependency-ordered whole-application stop/start. Restic retained its claim and all three repository identities through finalization/uninstall/reinstall; native reader restoration of each saved application point and new writer/reader round trips passed on A.

After final consumer captures followed by Keycloak capture, B was confirmed powered off and stayed off through disposal. C reconstructed the exact final points on independent claims, preserving Keycloak realm/user/client IDs, Forgejo SSH identity and read-only collaboration, and Paperless user IDs, tokens, document grants and original bytes. Fresh OIDC passed through both restored consumers using isolated staging trust. Keycloak and Paperless rejected A before its explicit admission, including forged forwarding headers. Withdrawing A's provider rules produced TCP timeouts on ports 80, 443 and 30222 before readmission.

| Application | Final source snapshot                                              | Accepted target snapshot                                           |
| ----------- | ------------------------------------------------------------------ | ------------------------------------------------------------------ |
| Keycloak    | `27be90e609d916b64e78b889117c367d15627612d5cfde66ba73ca1954a2b5c7` | `21cec37fe7625636b6ccc5feb8fc41d065bacf25324b38acc3a912f7217a8835` |
| Paperless   | `6b02770f5e117c17961a91b160c84e7f061d004adfa401ba5dd8e01a09205968` | `10117f226e588cba151684d6fb39e2203b68c8b11ac3c98e203c1d2760028789` |
| Forgejo     | `628874db81f96ea47dabcbf1a0b1063f9fb8b9813765236ee1dd45daa995baa0` | `d6dcbf8b86599f0aa8354dc466fb38144ede30be4b70b742d10ee6971d48ae1c` |

Keycloak accepted creation/read/deletion of a disposable user and a subsequent verified backup. Paperless's new document survived independent backup readback, including manifest checksums, both original PDFs and native database content. Forgejo also passed retained-state reinstall with unchanged PVCs, fresh OIDC and new HTTP/SSH work. Its accepted point above is the post-reinstall backup: Git content, every manifest checksum, native SQLite integrity and the new issue/package bytes passed independent readback on A.

Dependency-first activation, ordinary fresh browser OIDC and retained-data/permission checks passed. All three resumed schedules then produced new successful points, distinct from the manual acceptance captures. Scheduled capture's documented intake interruption was observed; acceptance continued after native completion, without replaying writes or cancelling admitted work.

The concrete procedure correction replaced a hard-coded `acme` realm in recovery checks with the issuer from the retained Keycloak declaration. With a distinct installation identity, the former discovery URL returned 404 and the declared issuer returned 200. The corrected workstation/A handoff and restricted deny/admit checks passed. DNS movement also required expiry of the operator's stale resolver cache; no resolver changes, cache flushes, certificate bypasses, copied predecessor certificates or cleared lifecycle markers were used.

Reachable applications finalized through their package procedures. The retired B was not restarted for cosmetic uninstall. Both authoritative DNS servers confirmed absence of all four run-owned A records before address release. By 13:54:17 UTC all three servers, six primary IPs and three dedicated firewalls returned 404; provider inventories contained no servers, addresses, firewalls, volumes, snapshots/backups, floating IPs, load balancers or networks. Selected receipts and credential-free observations were retained outside the disposed VMs; run-owned local access files, synthetic credentials, trust inputs, charts and working scripts were removed. Shared identities and the zone delegation were preserved. The conservative compute/IPv4 estimate, with rounded billing and a 19% tax reserve, was **EUR 0.86** against the approved EUR 10 ceiling; traffic remained within included allowances. This is not an invoice.

This establishes the complete synthetic planned B-to-C path, including its additional lifecycle and backup-content exercises. A and the provider remained available. It does not establish provider-loss recovery, interrupted activation, a returning-predecessor case, production capacity or an uninterrupted production RTO. Provider MFA was not selected. The synthetic records review had no unrecorded post-backup retention, hold or access decisions. Unaffected standalone/native-transition matrices remain attributed to their original package evidence rather than relabelled as this run.

### Selected prerelease baseline

Preflight on 2026-11-28 independently acquired all four charts through native Helm with an absent registry credential file. Their OCI manifests and archive SHA-256 values matched the public release records. No package rebuild or cloud provisioning was performed. The matching procedure sources are distinct from image-build and chart-packaging sources; the linked release records retain that provenance and all image pins.

| Package / release record                                                                         | Matching procedure source                                                                                                             | OCI chart manifest SHA-256                                         | Chart archive SHA-256                                              |
| ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------ |
| [Keycloak 0.9.0-dev.7](https://github.com/bartlapp/bartl-keycloak/releases/tag/v0.9.0-dev.7)     | [96e08755d0457b33c5072efc0326c43e62d7662f](https://github.com/bartlapp/bartl-keycloak/tree/96e08755d0457b33c5072efc0326c43e62d7662f)  | `3a3edf58f03ed95ffae336a12b89e1495dada824d216819a50d0827265792e97` | `772d2455951e4a69621e2500cc2e404eebf3364d7a590b59888792bdf69619f6` |
| [Paperless 0.3.0-dev.10](https://github.com/bartlapp/bartl-paperless/releases/tag/v0.3.0-dev.10) | [8a200fcf3e9cfb51e5d0ee475823d7ff3a1db9ce](https://github.com/bartlapp/bartl-paperless/tree/8a200fcf3e9cfb51e5d0ee475823d7ff3a1db9ce) | `d6e017bc6a0db5ce749edb64fe605dad92597b35b8f442459fdc1ea227442edd` | `c7f0a72a07de36328028ca1497f15a786a8265dfbd09ed39a345600fe4778379` |
| [Restic 0.4.0-dev.2](https://github.com/bartlapp/bartl-restic/releases/tag/v0.4.0-dev.2)         | [8ef96adf9ba7f746acf48696195cdd2521d1a50f](https://github.com/bartlapp/bartl-restic/tree/8ef96adf9ba7f746acf48696195cdd2521d1a50f)    | `432f5e406e9561c6050f0fd060729b6f55c947ad20fb77507f6adca528a45aa6` | `eea3185c470e2a1b1dc93442f4db51eb04e5e7a033d0034f2f3ed67085b3c721` |
| [Forgejo 0.3.0-dev.4](https://github.com/bartlapp/bartl-forgejo/releases/tag/v0.3.0-dev.4)       | [260fe65291bac2d3201aeb8e4388a47028e82fa6](https://github.com/bartlapp/bartl-forgejo/tree/260fe65291bac2d3201aeb8e4388a47028e82fa6)   | `b4e54a82333fe1c1d1cd640af6d4c855cedfb813d11d75215216f3e48e4ffcf8` | `b0a95b3c1185d2d17e444d00618e2b963c84b970f0dc2def365f022f2a90725c` |

This is the historical prerelease acquisition preflight, not the latest-stable selection for a new run. Package acceptance and unresolved version-specific failures remain in the linked release records.

The preflight rejected the former Paperless native-version overrides and identified its obsolete format-1 readback. The maintained exercise now uses package defaults and complete database/file capture; it no longer requires a manufactured 3.3.0 source. The package's separately recorded native-transition proof is not a new composed upgrade result.

**Stable acquisition preflight, 2026-11-28:** native unversioned Helm pulls with an absent registry credential file resolved Keycloak 0.8.0, Paperless 0.2.1, Restic 0.3.1 and Forgejo 0.2.3. All four failed the maintained `v1alpha2`/CR-owned-running interface check; the local maintained chart definitions passed it. This establishes a stable-delivery blocker, not a runtime qualification failure. No infrastructure was provisioned and no release was published.

The composed interrupted-activation and returning-predecessor cases were not exercised for this package set. This remains an evidence limit, not a pending requirement for the reference exercise under the [service responsibility boundary](../application-contract.md#service-authority-and-promotion). The Forgejo qualification authorization is closed; any separately commissioned run needs its own resource, budget, lifetime and disposal approval.

### November 25–26 staging profile

Package-specific candidate evidence belongs to the [Restic](https://github.com/bartlapp/bartl-restic/releases/tag/v0.3.1), [Paperless](https://github.com/bartlapp/bartl-paperless/releases/tag/v0.2.1), [Forgejo](https://github.com/bartlapp/bartl-forgejo/releases/tag/v0.2.3) and [Keycloak](https://github.com/bartlapp/bartl-keycloak/releases/tag/v0.8.0) release records. The following record owns only their exercised composition.

The selected planned-retirement path of the three-host LE-staging walkthrough passed after corrective work on 2026-11-25–26 using Debian 13 amd64, K3s `v1.36.5+k3s1`, cert-manager `v1.21.3` and Helm `v4.3.2`. Fresh public downloads, not substituted local build outputs, supplied these OCI charts under `ghcr.io/bartlapp/bartl-<package>`. Running container identities matched the released pins.

| Package   | Chart | Native path                           | OCI chart manifest SHA-256                                         |
| --------- | ----- | ------------------------------------- | ------------------------------------------------------------------ |
| Restic    | 0.3.1 | Restic 0.19.1; retained endpoint on A | `9bd0f7c6464ca731e0c54180fa4dad5d68a1964e25dac4836077dd21fb2a2849` |
| Keycloak  | 0.8.0 | Keycloak 26.6.2 reconstruction        | `8e345cc00442470da72e2369e27cdd777a4d1a52a6a71bc9f607ed6d211357d8` |
| Paperless | 0.2.1 | 3.3.0 → 3.3.1 replacement             | `41cf9289d420101a03bda22c5d7b41692023eafcf9e6cf1b57d34695f7f40e7d` |
| Forgejo   | 0.2.3 | 16.0.7 → 17.0.1 replacement           | `a7b2a36e553397ff034d8bd3427e062ab5fa2ed1a5a4e1d9449cceea59d20e60` |

Source operation passed native/OIDC/TOTP login, useful data and permission checks, capture, backup-independent restart and persistent stop/start. Restic retained its PVC and all three repository identities through finalization/uninstall/reinstall; native reader restores and new writer/reader round trips passed on A. Independently cloned private retention supplied decryptable original inputs and new target database credentials without revealing them.

After final captures, B was confirmed powered off and remained off. Independent C reconstructed the exact selected points, preserved Keycloak realm/user/client IDs and TOTP, Forgejo SSH identity and read-only collaboration, and Paperless users, document grants and original bytes. Fresh browser OIDC/TOTP passed through both rebuilt native client-CA images. Independent ordinary and forged-forwarding denial checks passed for Keycloak and Paperless; withdrawing A's provider rules produced TCP timeouts on all three Forgejo-facing ports before readmission.

| Application | Final source snapshot                                              | Accepted subsequent snapshot                                       |
| ----------- | ------------------------------------------------------------------ | ------------------------------------------------------------------ |
| Keycloak    | `ccff524c64faa6ec40f5e49ce8e0dd0685d8e090a62d411bcd866dc2d7872884` | `79d510b66833a674b280dbf67297e838a798facb976708d2e8f1d1820066718a` |
| Paperless   | `56944c0229ec51e65b0996c9b6b354e2f8d5f9bbcc45737efc25ad8f84ce5591` | `6c323aaca15336963ca4f3ba592cbc75e6f928618ed1b20158dbae8e9613f5f9` |
| Forgejo     | `42f72124cb1c4301e63d9cc8e21f04bebd4fa835f82753d4f5e843d299d23c36` | `015becfd5741fb91f0a09b1ddc1e9fcee74d672787ed92870066d4d1b8494388` |

Paperless processed new work whose exported title and original PDF bytes passed independent subsequent-backup readback. Forgejo preserved Git/LFS, issue/PR, attachment, package and release content, then passed retained-state reinstall with unchanged PVCs, fresh OIDC access and new SSH writes. Its post-reinstall point passed Git readback, every manifest checksum, native SQLite integrity and exact new issue/package checks on A. Keycloak accepted creation/read/deletion of a synthetic user and another native backup. Dependency-first ordinary activation, renewed useful access and successful resumed scheduled captures passed for all three consumers.

The run required corrected procedure handoffs: source capture admission during acceptance, isolated browser transport and role state, target-specific Paperless version selection, staging trust in independent probes, and current-generation readiness after Paperless activation. Failed probes were not counted as acceptance; affected checks were repeated after diagnosis. This is not an uninterrupted RTO measurement, production-scale qualification, provider-loss recovery or source-independent fencing. A and the provider remained available. The synthetic records review had no unrecorded later business decisions; real records and post-backup authority changes require their own review.

All reachable applications finalized through their package procedures before disposal. By 2026-11-26 00:45:55 UTC, all three VMs, six primary IPs and three dedicated firewalls were absent; provider inventories also contained no volumes, snapshots/backups, floating IPs, load balancers or networks. Both authoritative servers confirmed absence of all four service A records before address release. Paid resources lived at most 10h33m; the approved 12-hour configuration's conservative €2.874 resource ceiling remained below the €10 cap, with traffic below included allowances. This is a spending bound, not a final invoice. The two run-created private repositories, local working copies/fresh-check clones, protected test inputs and owned browser profiles were disposed of after durable artifact retention and external-cleanup verification. Shared provider credentials, operator identities, the empty ACME project and the DNS zone were preserved.

#### Contract coverage and limits

This run establishes the composed behavior described above, not complete standalone qualification of every package. Consult the linked release records for their exact cases, reused evidence and limitations; do not infer package failure or full contract acceptance from this integration result.

The composed authority evidence is confirmed source stop and power-off, restricted target acceptance, dependency-first activation and continued source retirement through disposal. It does not exercise a lost activation acknowledgement, interrupted promotion or an attempted return of the predecessor. Under the [service responsibility boundary](../application-contract.md#service-authority-and-promotion), these are limits of this run, not outstanding package or reference-exercise acceptance tasks. Component-level lost-acknowledgement or stop-precedence evidence does not establish those unexercised scenarios.

Provider-loss recovery and independence from a compromised provider-administration domain were explicitly outside this run: A, B and C used the same provider/project. Portability of native artifacts and independent credentials does not establish those service-level claims. A future claim needs independently available history, target access and authority enforcement before an exercise is authorized. No such infrastructure change or additional failure model follows from this reconciliation.

The corrected handoffs were exercised, but the run was not a fresh, uninterrupted execution of the final combined instructions. Its exact artifacts and recovery points remain valid only for the recorded scope. Later package releases and edits do not extend that evidence to a new composition.

### Prior production-CA run

The production-CA procedure at [revision 893817b](https://github.com/bartlapp/bartl-app/tree/893817bc0be5629a81a53d0986b7ae787c2b574d/docs/reference-installation) passed on 2026-11-24 using three independent Debian 13 amd64/K3s `v1.36.5+k3s1` hosts, cert-manager `v1.21.3` and Helm `v4.3.2`. That run did not use LE staging and does not qualify the current staging profile. The operated chart caches matched fresh anonymous downloads of these OCI artifacts under `ghcr.io/bartlapp/bartl-<package>`:

| Package   | Chart | Native path                           | OCI chart manifest SHA-256                                         |
| --------- | ----- | ------------------------------------- | ------------------------------------------------------------------ |
| Restic    | 0.3.0 | Restic 0.19.1; retained endpoint on A | `958ac989470226eaabdec179ec07b568a1145e2cb841cf1aec454bb25488b925` |
| Keycloak  | 0.8.0 | Keycloak 26.6.2 reconstruction        | `8e345cc00442470da72e2369e27cdd777a4d1a52a6a71bc9f607ed6d211357d8` |
| Paperless | 0.2.0 | 3.3.0 → 3.3.1 replacement             | `3622dd641e4e43f8fc3035f46a0eeb1cfe58094c1765f79a6661b81124624122` |
| Forgejo   | 0.2.2 | 16.0.7 → 17.0.1 replacement           | `6e65e13f9d1e55c2c03f5e553ae535d9b186991b9c23774b55b6e85daf88a9a4` |

Source installation, native/OIDC/MFA access, useful data and permissions, manual capture, backup-independent restart and persistent stop/start passed. Restic retained its claim and repository identities through supported uninstall/reinstall, restored each saved application point and accepted new writer/reader round trips through its public HTTPS endpoint. All native Restic checks ran on A.

With B retired and powered off, C reconstructed the exact final application points on independent claims. Restricted acceptance preserved identities, SSH host keys, Git/LFS/issue/PR/attachment/package/release content, document bytes and grants. New application work survived subsequent backup readback; Forgejo also passed retained-state reinstall, fresh OIDC access and new Git work in another verified point. Ordinary activation and successful scheduled captures passed for all three consumers. Application finalization, VM/firewall/IP disposal and authoritative absence of all run-owned DNS records were verified; the shared zone and operator identity were retained.

That run included corrective repeats of the TLS, DNS and access handoffs recorded in that revision, not an uninterrupted production-RTO measurement. It establishes planned B→C retirement with A available, not backup-provider loss or source-independent fencing. Authentication and authorization changes after the selected backup remain outside the recovery point. Raw output and protected inputs remain in private custody; this is the selected integration record, not renewed standalone qualification for every package.

## Historical version evidence

The preceding Restic 0.3.0 / Keycloak 0.7.0 / Paperless 0.2.0 / Forgejo 0.2.2 run established source operation only. Its exact-point Keycloak reconstruction failed closed at the mandatory session-reset step; restricted target acceptance, consumer reconstruction and activation were not reached. That limit remains attached to 0.7.0. The later run used fresh targets, not cleared failure markers.

The preceding walkthrough used Restic 0.2.0 (`sha256:aeaa22dd009fd505c86049de285c81e0a44ab68640f528dc297d6d67efd306de`) then 0.2.1 (`sha256:78d118df791192bcc8dc08ce7ce13ded3ac01b51c33cd19090c30cb7c2d8f20a`), Keycloak 0.5.0 (`sha256:e5ec4b622b6b1aec736ae9aecec298c706d12aeed78215c154ddeacbb59257c4`) then 0.5.1 (`sha256:05e664e8c561685ba605a5a02ccc6649aafbb7c3bf3a0c808abc91cffae53aa0`), and Forgejo 0.1.0 (`sha256:c9d6e7189d29b7b2923a61c5036e38197005912fdd68c6acec6a78654e297f3c`). References were OCI charts under `ghcr.io/bartlapp/bartl-<package>`. Native Keycloak stayed at 26.6.2; Forgejo moved from 16.0.7 to 17.0.1. Historical package qualification remains attached to those artifacts; it does not qualify this shared-file composition. Retain the original Git revision with any historical execution record rather than interpreting these current commands as its transcript.
