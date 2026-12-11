// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { validateInstallation } from '../scripts/validate-installation.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const manualPath = join(root, 'docs/operator-workstation.md');
const manual = readFileSync(manualPath, 'utf8');
const section = heading => manual.split(`## ${heading}\n`)[1]?.split('\n## ')[0];
const blocks = (heading, language = 'bash') => [...section(heading).matchAll(new RegExp('```' + language + '\\n([\\s\\S]*?)```', 'g'))].map(match => match[1]);
const run = (script, env = {}, cwd = root) => spawnSync('bash', ['-c', script], {
  cwd, env: { ...process.env, ...env }, encoding: 'utf8',
});
const success = result => assert.equal(result.status, 0, result.stderr);
const temporary = t => {
  const path = mkdtempSync(join(tmpdir(), 'operator-manual-'));
  t.after(() => rmSync(path, { recursive: true, force: true }));
  return path;
};
const put = (path, content = '') => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
};

function passFixture(t) {
  const path = temporary(t);
  const store = join(path, 'store');
  const bin = join(path, 'bin');
  mkdirSync(store);
  mkdirSync(bin);
  writeFileSync(join(bin, 'pass'), `#!/bin/bash
[ "$1" = show ] || exit 2
if [ "$2" = "$FAIL_ENTRY" ]; then
  printf 'synthetic partial plaintext'
  exit 1
fi
cat "$PASSWORD_STORE_DIR/$2.gpg"
`, { mode: 0o700 });
  return { path, store, env: { PASSWORD_STORE_DIR: store, PATH: `${bin}:${process.env.PATH}`, FAIL_ENTRY: '' } };
}

function repositoryFixture(path, locations = true, secretsLocation, extraFiles = {}) {
  const remote = join(path, 'fixture.git');
  success(spawnSync('git', ['init', '--bare', '--quiet', remote], { encoding: 'utf8' }));
  const location = { url: remote, branch: 'handover' };
  const inventory = JSON.stringify({ credentials: { passStore: 'retained-secrets' },
    ...(locations ? { repositoryLocations: { installation: location, secrets: secretsLocation ?? location } } : {}) });
  const files = Object.entries({ 'installation.yaml': inventory, '.gpg-id': inventory,
    'required/credential.gpg': inventory, ...extraFiles });
  const fixture = [
    ...files.flatMap(([, content], index) => ['blob', `mark :${index + 1}`, `data ${Buffer.byteLength(content)}`, content]),
    'commit refs/heads/handover', 'committer Fixture <fixture@example.invalid> 1 +0000',
    'data 7', 'fixture',
    ...files.map(([name], index) => `M 100644 :${index + 1} ${name}`), '', '',
  ].join('\n');
  success(spawnSync('git', ['-C', remote, 'fast-import', '--quiet'], { input: fixture, encoding: 'utf8' }));
  return { remote, inventory };
}

const anchors = source => new Set([
  ...[...source.matchAll(/^#{1,6} (.+)$/gm)].map(match => match[1].toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/ /g, '-')),
  ...[...source.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]),
]);

test('manual retains setup anchors and exposes the new operating entry points', () => {
  assert.match(manual, /^# Operator manual$/m);
  const expected = [
    'operator-workstation', 'tools', 'install-and-configure', 'verification-and-recovery-clients',
    'select-the-operating-identity', 'verify-recipient-identities', 'working-files-and-context',
    'optional-pass-backed-public-profiles', 'use-supplied-cluster-access', 'check-the-workstation',
    'hetzner-operations', 'encrypted-pass-store', 'github-repository-administration',
    'daily-operation', 'add-a-service', 'package-operation', 'native-installation-ssh', 'retain-a-protected-input', 'retrieve-protected-inputs',
    'retrieve-installation-repositories', 'change-an-operators-access', 'operate-and-hand-over-an-installation',
    'retain-local-repositories', 'retrieve-local-repositories', 'retrieve-remote-repositories',
  ];
  for (const anchor of expected) assert.ok(anchors(manual).has(anchor), anchor);
  assert.match(section('Use supplied cluster access'), /without provisioning or adopting its infrastructure/);
  assert.match(section('Optional pass-backed public profiles'), /remains independent of `pass`/);
  const guide = readFileSync(join(root, 'docs/how-to-bartlize.md'), 'utf8');
  const compatibility = guide.split('## Operate and hand over an installation\n')[1].split('\n## ')[0];
  assert.match(compatibility, /operator-workstation\.md#operate-and-hand-over-an-installation/);
  assert.doesNotMatch(compatibility, /For a planned replacement upgrade/);
  assert.match(section('Operate and hand over an installation'), /For a planned replacement upgrade/);
});

test('daily interactive work is distinct from explicit package selection', () => {
  const daily = section('Daily operation');
  assert.match(daily, /cd \/actual\/path\/to\/customer-installation/);
  assert.match(daily, /ordinary Bash terminal/);
  assert.match(daily, /Pinentry if prompted/);
  assert.doesNotMatch(section('Select the operating identity'), /dedicated shell|KUBECONFIG=\/dev\/null|select `PASSWORD_STORE_DIR` explicitly/);
  assert.match(daily, /Wait for the next prompt/);
  assert.match(daily, /kubectx\nkubens\nkubectl config get-contexts/);
  for (const command of ['kubectl get nodes', 'kubectl get pods', 'kubectl get pods -A',
    'kubectl --context "$TARGET_CONTEXT" get nodes', 'ssh c1n1', 'cd "$HOME"']) {
    assert.ok(daily.includes(command), command);
  }
  assert.match(daily, /without guessing an active cluster/);
  assert.match(daily, /survive installation subdirectory changes/);
  assert.match(daily, /Each interactive terminal has its own/);
  assert.match(daily, /without falling back to personal configuration/);
  assert.match(daily, /restores the previous environment/);
  assert.doesNotMatch(daily, /Deployment key:|TARGET_DEPLOYMENT|load_deployment/);
  assert.match(section('Package operation'), /no interactive `kubectx`\/`kubens` selection is required/);
});

test('local documentation links and public manual links resolve to retained anchors', () => {
  for (const relative of ['README.md', 'docs/operator-workstation.md', 'docs/how-to-bartlize.md', 'docs/reference-installation/README.md', 'docs/reference-installation/recovery.md']) {
    const path = join(root, relative);
    for (const match of readFileSync(path, 'utf8').matchAll(/\]\(([^)]+)\)/g)) {
      let href = match[1];
      const publicManual = 'https://github.com/bartlapp/bartl-app/blob/main/docs/operator-workstation.md';
      if (href.startsWith(publicManual)) href = manualPath + href.slice(publicManual.length);
      else if (/^[a-z]+:/i.test(href)) continue;
      const [file, fragment] = href.split('#');
      const target = file ? resolve(dirname(path), file) : path;
      assert.ok(statSync(target).isFile(), `${relative}: ${href}`);
      if (fragment && target.endsWith('.md')) {
        assert.ok(anchors(readFileSync(target, 'utf8')).has(fragment), `${relative}: ${href}`);
      }
    }
  }
});

test('all added Bash snippets parse without executing external operations', () => {
  for (const heading of ['Daily operation', 'Add a service', 'Package operation', 'Native installation SSH', 'Retain a protected input', 'Retrieve protected inputs', 'Retrieve installation repositories', "Change an operator's access"]) {
    for (const script of blocks(heading)) {
      success(spawnSync('bash', ['-n'], { input: script, encoding: 'utf8' }));
    }
  }
});

test('adding a service hands package-owned creation back to retained operation', () => {
  const add = section('Add a service');
  assert.match(add, /existing `WORK_DIR`/);
  assert.match(manual, /first or fifth deployment/);
  assert.match(add, /same installation repository/);
  assert.match(add, /independent of Git, `pass` and the company Customer Journey/);
  assert.match(add, /Replace its example assignments with your choices once/);
  assert.match(add, /refuse occupied deployment and service keys before writing/);
  assert.match(add, /native stable acquisition once/);
  assert.match(add, /matching release procedure/);
  assert.match(add, /native `helm install`/);
  assert.match(add, /including TLS when required/);
  assert.match(add, /Prepare providers before consumers/);
  assert.match(add, /real access path/);
  assert.match(add, /same repositories/);
  assert.match(add, /\[package operation\]\(#package-operation\)/);
  assert.match(add, /\[supplied cluster access\]\(#use-supplied-cluster-access\)/);
  assert.match(add, /base-k3s\/blob\/main\/README\.md/);
  assert.doesNotMatch(add, /customer-journey\.md|bartl (add|install)|git init|pass init|git clone/);
  assert.match(section('Package operation'), /owner's status\/retry procedure with recorded choices/);
  assert.match(section('Package operation'), /Preserve partial resource identities and credentials/);
  for (const [repo, fragment] of [
    ['bartl-keycloak', 'install-a-new-deployment'],
    ['bartl-restic', 'prerequisites-and-release'],
    ['bartl-paperless', 'select-cluster-access-and-obtain-the-release'],
    ['bartl-forgejo', 'supported-profile-and-release'],
  ]) {
    assert.ok(add.includes(`https://github.com/bartlapp/${repo}/blob/main/README.md#${fragment}`));
  }
  // The manual selects local access only; installation remains a package procedure.
  assert.equal(blocks('Add a service').length, 2);
  for (const script of blocks('Add a service')) {
    assert.doesNotMatch(script, /helm (pull|install)|yq -i|kubectl (create|apply)|mkdir|cp /);
  }
});

test('new-service cluster selection is local, preserves inputs and refuses missing targets', t => {
  if (spawnSync('yq', ['--version']).status !== 0) return t.skip('Mike Farah yq v4 required');
  const work = temporary(t);
  const values = join(work, 'installation.yaml');
  const inventory = JSON.stringify({
    credentials: { passStore: 'same-secrets' },
    clusters: { 'cluster-2': { kubeconfig: { context: 'selected-context' } }, unprepared: {} },
    services: { existing: { hostname: 'keep.example.org' } },
    deployments: { existing: { instance: 'existing', cluster: 'cluster-2' } },
  });
  put(values, inventory);
  const target = join(work, 'clusters/cluster-2');
  const selector = 'source_env ../../.envrc\nload_cluster "${PWD##*/}"\n';
  put(join(target, '.envrc'), selector);
  const store = join(work, 'same-secrets');
  put(join(store, '.gpg-id'), 'retained-recipient\n');
  const env = { WORK_DIR: work, VALUES: values, PASSWORD_STORE_DIR: store };
  const script = blocks('Add a service')[1];
  const selected = run(script + '\nprintf "%s\\n%s\\n" "$PWD" "$PASSWORD_STORE_DIR"\n', {
    ...env, TARGET_CLUSTER: 'cluster-2', KUBE_CONTEXT: 'conflicting-context',
  });
  success(selected);
  assert.equal(selected.stdout, `${target}\n${store}\n`);
  for (const missing of ['absent', 'unprepared', '']) {
    const result = run(script, { ...env, TARGET_CLUSTER: missing });
    assert.notEqual(result.status, 0, missing);
  }
  assert.equal(readFileSync(values, 'utf8'), inventory);
  assert.equal(readFileSync(join(target, '.envrc'), 'utf8'), selector);
  assert.equal(readFileSync(join(store, '.gpg-id'), 'utf8'), 'retained-recipient\n');
  assert.deepEqual(readdirSync(join(work, 'clusters')), ['cluster-2']);
});

for (const [repo, heading, key] of [
  ['bartl-keycloak', 'Configure the installation', 'keycloak'],
  ['bartl-restic', 'Configure a new endpoint', 'restic'],
  ['bartl-paperless', 'Configure a new deployment', 'paperless'],
  ['bartl-forgejo', 'Configure a new deployment', 'forgejo'],
]) {
  test(`${repo} literal new-instance producer refuses occupied identities before mutation`, t => {
    if (spawnSync('yq', ['--version']).status !== 0) return t.skip('Mike Farah yq v4 required');
    const readme = join(root, '..', repo, 'README.md');
    if (!existsSync(readme)) return t.skip(`sibling ${repo} checkout required for cross-package recipe check`);
    const source = readFileSync(readme, 'utf8');
    const owner = source.split(new RegExp(`^#{2,3} ${heading}\\n`, 'm'))[1];
    assert.ok(owner, heading);
    // Execute the actual assignments, checks and first inventory mutation, not
    // a separately maintained guard. Stop before selector/cache operations.
    const producer = owner.match(/^```bash\n\{\n([\s\S]*?)^DEPLOYMENT_DIR=/m)?.[1];
    assert.ok(producer, 'literal producer block');
    const mutation = producer.indexOf('yq -i ');
    assert.ok(mutation > 0);
    for (const guard of [
      `yq -e '.deployments[strenv(DEPLOYMENT)] == null' "$VALUES" >/dev/null`,
      `yq -e '.services[strenv(INSTANCE)] == null' "$VALUES" >/dev/null`,
    ]) {
      assert.ok(producer.indexOf(guard) >= 0 && producer.indexOf(guard) < mutation, guard);
    }
    const work = temporary(t);
    const values = join(work, 'installation.yaml');
    for (const occupied of ['deployment', 'instance', 'neither']) {
      const record = {
        clusters: { 'cluster-9': {} },
        services: { unrelated: { hostname: 'keep.example.org' },
          ...(occupied === 'instance' ? { [key]: { hostname: 'occupied.example.org' } } : {}) },
        deployments: { unrelated: { instance: 'unrelated', cluster: 'cluster-9' },
          ...(occupied === 'deployment' ? { [key]: { instance: 'unrelated', cluster: 'cluster-9' } } : {}) },
      };
      const before = JSON.stringify(record);
      put(values, before);
      const result = run('set -euo pipefail\n' + producer, {
        VALUES: values, CLUSTER_ID: 'cluster-9', PACKAGE_VERSION: '9.8.7',
      });
      if (occupied !== 'neither') {
        assert.notEqual(result.status, 0, occupied);
        assert.equal(readFileSync(values, 'utf8'), before, 'refusal must precede every inventory write');
      } else {
        success(result);
        const parsed = run('yq -o=json "." "$VALUES"', { VALUES: values });
        success(parsed);
        const retained = JSON.parse(parsed.stdout);
        assert.deepEqual(retained.services.unrelated, record.services.unrelated);
        assert.deepEqual(retained.deployments.unrelated, record.deployments.unrelated);
        assert.equal(retained.deployments[key].instance, key);
        assert.equal(retained.deployments[key].cluster, 'cluster-9');
        assert.equal(retained.packages[key].version, '9.8.7');
      }
    }
  });
}

test('deployment selection uses inventory for ordinary and nested replacement selectors', t => {
  if (spawnSync('yq', ['--version']).status !== 0) return t.skip('Mike Farah yq v4 required');
  const work = temporary(t);
  const values = join(work, 'installation.yaml');
  put(values, JSON.stringify({ deployments: {
    app: { cluster: 'cluster-2', instance: 'app' },
    replacement: { cluster: 'cluster-7', instance: 'app' },
  } }));
  for (const [deployment, relative] of [
    ['app', 'clusters/cluster-2/applications/app'],
    ['replacement', 'clusters/cluster-7/applications/app/deployments/replacement'],
  ]) {
    const target = join(work, relative);
    put(join(target, '.envrc'));
    const result = run(blocks('Package operation')[1] + '\npwd\n', {
      WORK_DIR: work, VALUES: values, TARGET_DEPLOYMENT: deployment,
    });
    success(result);
    assert.equal(result.stdout.trim(), target);
  }
  const missing = run(blocks('Package operation')[1], { WORK_DIR: work, VALUES: values, TARGET_DEPLOYMENT: 'absent' });
  assert.notEqual(missing.status, 0);
  const procedure = run(blocks('Package operation')[2], {
    DEPLOYMENT: 'replacement', KUBE_CONTEXT: 'retained-context', NS: 'retained-namespace', RELEASE: 'retained-release',
    CHART_REF: 'oci://ghcr.io/bartlapp/bartl-example', PACKAGE_VERSION: '2.7.4',
  });
  success(procedure);
  assert.match(procedure.stdout, /https:\/\/github.com\/bartlapp\/bartl-example\/blob\/v2\.7\.4\/README\.md/);
});

test('reference base verification targets recorded contexts despite a conflicting current context', t => {
  if (spawnSync('yq', ['--version']).status !== 0) return t.skip('Mike Farah yq v4 required');
  const path = temporary(t);
  const bin = join(path, 'bin');
  const values = join(path, 'installation.yaml');
  const log = join(path, 'kubectl.log');
  mkdirSync(bin);
  const contexts = { 'cluster-1': 'recorded-a', 'cluster-2': 'recorded-b', 'cluster-3': 'recorded-c' };
  const inventory = { clusters: Object.fromEntries(Object.entries(contexts).map(([id, context]) => [id, { kubeconfig: { context } }])) };
  put(values, JSON.stringify(inventory));
  writeFileSync(join(bin, 'direnv'), `#!/bin/bash
[ "$1" = exec ] || exit 2
export FIXTURE_CLUSTER="\${2##*/}"
shift 2
exec "$@"
`, { mode: 0o700 });
  writeFileSync(join(bin, 'kubectl'), `#!/bin/bash
target="$CURRENT_CONTEXT"
if [ "$1" = --context ]; then target="$2"; fi
printf '%s\\t' "$FIXTURE_CLUSTER" "$CURRENT_CONTEXT" "$target" "$@" >> "$KUBECTL_LOG"
printf '\\n' >> "$KUBECTL_LOG"
`, { mode: 0o700 });
  const reference = readFileSync(join(root, 'docs/reference-installation/README.md'), 'utf8');
  const base = reference.split('## Build three independent K3s bases\n')[1].split('\n## ')[0];
  const script = [...base.matchAll(/```bash\n([\s\S]*?)```/g)][1][1];
  const env = {
    PATH: `${bin}:${process.env.PATH}`, WORK_DIR: path, VALUES: values,
    CURRENT_CONTEXT: contexts['cluster-3'], KUBECTL_LOG: log,
  };
  const calls = () => readFileSync(log, 'utf8').split('\n').filter(Boolean).map(line => line.split('\t').slice(0, -1));
  const expected = Object.entries(contexts).flatMap(([cluster, context]) => [
    [cluster, contexts['cluster-3'], context, '--context', context, 'get', 'nodes,storageclass'],
    [cluster, contexts['cluster-3'], context, '--context', context, 'get', 'namespace', 'kube-system', '-o', 'jsonpath={.metadata.uid}{"\\n"}'],
  ]);
  expected.push(['cluster-3', contexts['cluster-3'], contexts['cluster-3'], '--context', contexts['cluster-3'], 'get', 'namespaces,pvc', '--all-namespaces']);
  success(run(script, env));
  assert.deepEqual(calls(), expected);
  for (const [index, cluster] of Object.keys(contexts).entries()) {
    for (const missing of [undefined, '']) {
      const incomplete = structuredClone(inventory);
      incomplete.clusters[cluster].kubeconfig.context = missing;
      put(values, JSON.stringify(incomplete));
      put(log);
      assert.notEqual(run(script, env).status, 0, `${cluster}: missing context must stop verification`);
      assert.deepEqual(calls(), expected.slice(0, index * 2));
    }
  }
  // Exercise the final C lookup independently: it must not reuse the loop's context.
  put(log);
  assert.notEqual(run(script.split('\ndone\n')[1], { ...env, context: contexts['cluster-3'] }).status, 0);
  assert.deepEqual(calls(), []);
});

test('reference literal workstation helper binds A/B/C access and resolves exactly one DNS zone', t => {
  if (spawnSync('yq', ['--version']).status !== 0) return t.skip('Mike Farah yq v4 required');
  const path = temporary(t);
  const bin = join(path, 'bin');
  const values = join(path, 'installation.yaml');
  const log = join(path, 'kubectl.log');
  mkdirSync(bin);
  mkdirSync(join(path, 'operations'));
  mkdirSync(join(path, 'evidence'));
  const contexts = { 'cluster-1': 'recorded-a', 'cluster-2': 'recorded-b', 'cluster-3': 'recorded-c' };
  const inventory = {
    clusters: Object.fromEntries(Object.entries(contexts).map(([id, context], index) => [
      id, { kubeconfig: { context }, nodes: { [`vm-${index + 1}`]: { role: 'server' } } },
    ])),
    vms: Object.fromEntries([1, 2, 3].map(index => [`vm-${index}`, { observed: { primaryIPv4: { address: `192.0.2.${index}` } } }])),
    dns: { root: 'example.invalid' },
    providers: { hetzner: { type: 'hetzner' }, hostingde: { type: 'hostingde', scope: { zone: 'delegated.example.invalid' } } },
  };
  put(values, JSON.stringify(inventory));
  put(join(bin, 'direnv'), `#!/bin/bash
[ "$1" = exec ] || exit 2
export KUBECONFIG="\${FIXTURE_ACCESS_FILE:-$FIXTURE_ACCESS/\${2##*/}.yaml}"
shift 2
exec "$@"
`);
  put(join(bin, 'curl'), '#!/bin/bash\nprintf 192.0.2.10\n');
  put(join(bin, 'pass'), '#!/bin/bash\nexit 99\n');
  put(join(bin, 'kubectl'), `#!/bin/bash
[ "$1" = --kubeconfig ] && [ -f "$2" ] || exit 2
config="$2"
shift 2
[ "$1" = --context ] && [ -n "$2" ] || exit 3
context="$2"
shift 2
CONTEXT="$context" yq -e '.contexts[] | select(.name == strenv(CONTEXT))' "$config" >/dev/null || exit 4
printf '%s\\t' "$config" "$context" "$CURRENT_CONTEXT" "$@" >> "$KUBECTL_LOG"
printf '\\n' >> "$KUBECTL_LOG"
printf '%s\\n' '{"metadata":{"generation":7},"status":{"observedGeneration":7,"conditions":[{"type":"Ready","status":"True","observedGeneration":7}]},"items":[{"spec":{"podCIDR":"10.42.0.0/24"}}]}'
`);
  for (const command of ['direnv', 'curl', 'pass', 'kubectl']) {
    success(spawnSync('chmod', ['700', join(bin, command)], { encoding: 'utf8' }));
  }
  const chapter = name => readFileSync(join(root, `docs/reference-installation/${name}.md`), 'utf8');
  const reference = chapter('README');
  const preparation = reference.split('## Prepare workstation commands\n')[1].match(/```bash\n([\s\S]*?)```/)[1];
  const conditionCall = chapter('applications').match(/^current_condition .*$/m)[0];
  const serviceCall = chapter('forgejo').match(/^kubectl --kubeconfig .*$/m)[0];
  const recovery = chapter('recovery');
  const nodeCall = recovery.match(/^C_POD_CIDR=\$\(kubectl[\s\S]*?\n[^\n]*\n/m)[0];
  const pvcCall = recovery.match(/^kubectl --kubeconfig .* > .*$/m)[0];
  // Every direct consumer must bind the matching recorded context, including
  // calls inside loops and package-source/target acceptance blocks.
  for (const name of ['README', 'applications', 'forgejo', 'recovery', 'verification']) {
    for (const match of chapter(name).matchAll(/kubectl --kubeconfig "\$(K[ABC])"([^\n]*)/g)) {
      assert.match(match[2], new RegExp(` --context "\\$${{ KA: 'A', KB: 'B', KC: 'C' }[match[1]]}_CONTEXT"`));
    }
  }
  const calls = () => readFileSync(log, 'utf8').trim().split('\n').filter(Boolean).map(line => line.split('\t'));
  for (const mode of ['public-exec', 'supplied']) {
    const access = join(path, mode);
    const config = selected => JSON.stringify({
      apiVersion: 'v1', kind: 'Config', 'current-context': 'interactive-other',
      contexts: selected.map(context => ({ name: context, context: { cluster: context, user: context } })),
      clusters: selected.map(context => ({ name: context, cluster: { server: `https://${context}.invalid` } })),
      users: selected.map(context => ({ name: context, user: mode === 'public-exec'
        ? { exec: { apiVersion: 'client.authentication.k8s.io/v1', command: 'pass', args: ['show', `access/${context}`], interactiveMode: 'Never' } }
        : { token: 'synthetic-supplied-token' } })),
    });
    const shared = mode === 'public-exec' ? join(access, 'shell-public.yaml') : '';
    if (shared) put(shared, config(Object.values(contexts)));
    else for (const [cluster, context] of Object.entries(contexts)) put(join(access, `${cluster}.yaml`), config([context]));
    const selectedFile = cluster => shared || join(access, `${cluster}.yaml`);
    const env = {
      PATH: `${bin}:${process.env.PATH}`, WORK_DIR: path, VALUES: values,
      CURRENT_CONTEXT: 'interactive-other', KUBECONFIG: '/absent/interactive-kubeconfig',
      FIXTURE_ACCESS: access, FIXTURE_ACCESS_FILE: shared, KUBECTL_LOG: log,
    };
    put(log);
    success(run(`set -euo pipefail\n${preparation}\n${conditionCall}\n${serviceCall}\n${nodeCall}\n${pvcCall}`, env));
    assert.deepEqual(calls().map(parts => parts.slice(0, 3)), [
      [selectedFile('cluster-1'), contexts['cluster-1'], 'interactive-other'],
      [selectedFile('cluster-2'), contexts['cluster-2'], 'interactive-other'],
      [selectedFile('cluster-3'), contexts['cluster-3'], 'interactive-other'],
      [selectedFile('cluster-3'), contexts['cluster-3'], 'interactive-other'],
    ]);
    assert.equal(statSync(join(path, 'evidence/forgejo-before-reinstall-pvc.json')).isFile(), true);
    // Execute the complete literal helper, not a copied zone expression. Other
    // providers must neither supply a zone nor multiply the fallback root.
    const zoneCases = [
      ['no selector, two providers', { root: 'example.invalid' }, inventory.providers, 'example.invalid'],
      ['selected operator provider', { root: 'example.invalid', provider: 'hostingde' }, inventory.providers, 'delegated.example.invalid'],
      ['selected existing provider without zone', { root: 'example.invalid', provider: 'hetzner' }, inventory.providers, 'example.invalid'],
      ['selected existing provider with null zone', { root: 'example.invalid', provider: 'hostingde' }, { ...inventory.providers, hostingde: { scope: { zone: null } } }, 'example.invalid'],
      ['selected zone without fallback root', { provider: 'hostingde' }, inventory.providers, 'delegated.example.invalid'],
      ['unresolved selected provider', { root: 'example.invalid', provider: 'missing' }, inventory.providers],
      ['null selected provider', { root: 'example.invalid', provider: null }, inventory.providers],
      ['empty selected provider', { root: 'example.invalid', provider: '' }, inventory.providers],
      ['nonstring selected provider', { root: 'example.invalid', provider: ['hostingde'] }, inventory.providers],
      ['invalid selected provider entry', { root: 'example.invalid', provider: 'hostingde' }, { hostingde: null }],
      ['missing root without selector', {}, inventory.providers],
      ['missing selected zone and root', { provider: 'hetzner' }, inventory.providers],
      ...[null, '', false, 17, [], {}, 'bad zone', 'bad\nzone', 'bad..zone', '-bad.zone'].map(zone => [
        `malformed root ${JSON.stringify(zone)}`, { root: zone }, inventory.providers,
      ]),
      ...['', false, 17, [], {}, 'bad zone', 'bad\nzone', 'bad..zone'].map(zone => [
        `malformed selected zone ${JSON.stringify(zone)}`, { root: 'example.invalid', provider: 'hostingde' },
        { ...inventory.providers, hostingde: { scope: { zone } } },
      ]),
    ];
    for (const [label, dns, providers, expected] of zoneCases) {
      put(values, JSON.stringify({ ...inventory, dns, providers }));
      put(log);
      const result = run(`set -euo pipefail\n${preparation}\nprintf '%s\\n' "$DNS_ZONE"\n`, env);
      if (expected === undefined) assert.notEqual(result.status, 0, label);
      else {
        success(result);
        assert.equal(result.stdout, `${expected}\n`, label);
      }
      assert.deepEqual(calls(), [], label);
    }
    put(values, JSON.stringify(inventory));
    for (const cluster of Object.keys(contexts)) {
      assert.throws(() => statSync(join(path, 'clusters', cluster, 'base/kubeconfig')), /ENOENT/);
      for (const missing of [undefined, '']) {
        const incomplete = structuredClone(inventory);
        incomplete.clusters[cluster].kubeconfig.context = missing;
        put(values, JSON.stringify(incomplete));
        put(log);
        assert.notEqual(run(`set -euo pipefail\n${preparation}\n${conditionCall}`, env).status, 0);
        assert.deepEqual(calls(), []);
      }
    }
    put(values, JSON.stringify(inventory));
    put(log);
    assert.notEqual(run(`set -euo pipefail\n${preparation}\ncurrent_condition "$KA" "" backup resticapplication/backup-restic Ready`, env).status, 0);
    assert.deepEqual(calls(), []);
  }
});

test('literal reference trust bundling preserves every certificate and supplies certificate-only inventory trust', t => {
  const path = temporary(t);
  const trust = join(path, 'test-trust');
  const certificates = Array.from({ length: 6 }, (_, index) => {
    const result = spawnSync('openssl', ['req', '-x509', '-newkey', 'ec', '-pkeyopt',
      'ec_paramgen_curve:prime256v1', '-nodes', '-subj', `/CN=trust-${index}.example.invalid`,
      '-days', '1', '-keyout', '/dev/null'], { encoding: 'utf8' });
    success(result);
    return result.stdout;
  });
  const sources = {
    'public.pem': `##\n## Bundle of CA Root Certificates\n## Generated from Mozilla trust data\n##\n\nPublic Root One\n===============\n${certificates[0]}\nPublic Root Two\n===============\n${certificates[1]}`,
    ...Object.fromEntries(['x1', 'x2', 'ye', 'yr'].map((name, index) => [`${name}.pem`, certificates[index + 2]])),
  };
  for (const [name, content] of Object.entries(sources)) put(join(trust, name), content);
  const reference = readFileSync(join(root, 'docs/reference-installation/README.md'), 'utf8');
  const preparation = reference.split('### Prepare test client trust\n')[1].match(/```bash\n([\s\S]*?)```/)[1];
  const bundling = preparation.slice(preparation.indexOf("awk '/-----BEGIN CERTIFICATE-----/"));
  assert.ok(bundling.startsWith('awk '));
  success(run(`set -euo pipefail\n${bundling}`, { TRUST_DIR: trust }));
  const bundle = readFileSync(join(trust, 'ca-bundle.pem'), 'utf8');
  const blocks = text => text.match(/-----BEGIN CERTIFICATE-----\r?\n[A-Za-z0-9+/=\r\n]+-----END CERTIFICATE-----/g) ?? [];
  assert.deepEqual(blocks(bundle), Object.values(sources).flatMap(blocks));
  assert.equal(blocks(bundle).length, 6);
  assert.equal(blocks(bundle).reduce((rest, certificate) => rest.replace(certificate, ''), bundle).trim(), '');
  for (const [name, content] of Object.entries(sources)) assert.equal(readFileSync(join(trust, name), 'utf8'), content);
  const inventory = certificates => ({
    schemaVersion: 1, customer: 'acme', installation: 'production',
    certificateAuthorities: { staging: { certificates, files: ['trust/ca-bundle.pem'] } },
  });
  assert.equal(validateInstallation(inventory(Object.values(sources).join('\n'))).valid, false);
  assert.deepEqual(validateInstallation(inventory(bundle)), { valid: true, errors: [] });
});

test('binding producer preserves matching inventory and refuses conflicts or unknown owners', t => {
  const path = temporary(t);
  const values = join(path, 'installation.yaml');
  const file = join(path, 'protected/password');
  put(file, 'synthetic secret');
  const binding = { owner: { kind: 'service', id: 'keycloak' }, purpose: 'Administrator password',
    credential: { passEntry: 'chosen/admin' }, destination: { file: 'protected/password' } };
  const script = blocks('Retain a protected input')[0];
  const execute = (owner = 'keycloak') => spawnSync('bash', ['-c', script], {
    env: { ...process.env, WORK_DIR: path, VALUES: values }, encoding: 'utf8',
    input: ['admin', 'service', owner, 'Administrator password', 'chosen/admin', file, ''].join('\n'),
  });
  const initial = { services: { keycloak: {} }, unrelated: 'preserve' };
  put(values, JSON.stringify(initial));
  success(execute());
  const readInventory = () => {
    const result = run('yq -o=json \'.\' "$VALUES"', { VALUES: values });
    success(result);
    return JSON.parse(result.stdout);
  };
  assert.deepEqual(readInventory(), { ...initial, protectedInputs: { admin: binding } });
  const retained = { ...initial, protectedInputs: { admin: { ...binding,
    consumers: [{ kind: 'service', id: 'keycloak' }] } } };
  put(values, JSON.stringify(retained));
  success(execute());
  assert.deepEqual(readInventory(), retained);
  const before = readFileSync(values, 'utf8');
  assert.notEqual(execute('missing').status, 0);
  assert.equal(readFileSync(values, 'utf8'), before);
  retained.protectedInputs.admin.credential.passEntry = 'other/admin';
  put(values, JSON.stringify(retained));
  assert.notEqual(execute().status, 0);
  assert.deepEqual(readInventory(), retained);
});

test('file retrieval is private, silent, refuses overwrites and cleans partial decryption', t => {
  const { path, store, env } = passFixture(t);
  put(join(store, 'credentials/admin.gpg'), 'synthetic credential\n');
  const file = join(path, 'working/admin');
  const script = blocks('Retrieve protected inputs')[3];
  const selected = { ...env, ENTRY: 'credentials/admin', FILE: file };
  assert.notEqual(run(script, { ...selected, PASSWORD_STORE_DIR: '' }).status, 0);
  assert.notEqual(run(script, { ...selected, PASSWORD_STORE_DIR: '/dev/null' }).status, 0);
  const result = run(script, selected);
  success(result);
  assert.equal(result.stdout, '');
  assert.equal(readFileSync(file, 'utf8'), 'synthetic credential\n');
  assert.equal(statSync(file).mode & 0o777, 0o600);
  put(join(store, 'credentials/admin.gpg'), 'different synthetic value');
  assert.notEqual(run(script, selected).status, 0);
  assert.equal(readFileSync(file, 'utf8'), 'synthetic credential\n');
  rmSync(file);
  const failed = run(script, { ...selected, FAIL_ENTRY: 'credentials/admin' });
  assert.notEqual(failed.status, 0);
  assert.equal(failed.stdout, '');
  assert.deepEqual(readdirSync(dirname(file)), []);
  symlinkSync(join(path, 'absent'), file);
  assert.notEqual(run(script, selected).status, 0);
});

test('required operation bindings fail missing inputs before retrieval, without directory discovery', t => {
  const { path, store, env } = passFixture(t);
  const values = join(path, 'installation.yaml');
  const binding = id => ({ owner: { kind: 'service', id: 'keycloak' }, purpose: id,
    credential: { passEntry: `admin/${id}` }, destination: { file: `protected/${id}` } });
  const inputs = { 'keycloak-admin-username': binding('username'), 'keycloak-admin-password': binding('password') };
  inputs['identity-provider-access'] = { ...binding('identity'), owner: { kind: 'service', id: 'other' },
    consumers: [{ kind: 'service', id: 'keycloak' }] };
  const work = join(path, 'installation');
  mkdirSync(work);
  const selected = { ...env, VALUES: values, WORK_DIR: work };
  const script = blocks('Retrieve protected inputs')[0];
  for (const protectedInputs of [{}, { 'keycloak-admin-username': inputs['keycloak-admin-username'] }, inputs]) {
    put(values, JSON.stringify({ protectedInputs }));
    const result = run(script, selected);
    assert.equal(result.status === 0, protectedInputs === inputs, result.stderr);
    assert.equal(result.stdout, '');
    assert.deepEqual(readdirSync(store), [], 'completeness does not enumerate/decrypt store content');
  }
  const candidates = run(blocks('Retrieve protected inputs')[1], selected);
  success(candidates);
  assert.deepEqual(candidates.stdout.trim().split('\n').sort(), Object.keys(inputs).sort());
  const source = blocks('Retrieve protected inputs')[2];
  put(values, JSON.stringify({ credentials: { passStore: 'store' }, protectedInputs: inputs }));
  const resolved = run(`set -e\n${source}\nprintf '%s|%s' "$ENTRY" "$FILE"`, selected);
  success(resolved);
  assert.equal(resolved.stdout, `admin/password|${work}/protected/password`);
  const symlinkParent = join(work, 'protected');
  symlinkSync(join(path, 'outside'), symlinkParent);
  assert.notEqual(run(source, selected).status, 0, 'parent symlinks are refused without relying on errexit');
  rmSync(symlinkParent);
  inputs['keycloak-admin-password'].credential = {};
  put(values, JSON.stringify({ credentials: { passStore: 'store' }, protectedInputs: inputs }));
  assert.notEqual(run(source, selected).status, 0, 'missing pass references stop the block itself');
  rmSync(values);
  assert.notEqual(run(`set -e\n${source}`, selected).status, 0);
});

test('native OpenSSH aliases select only the active installation and fail closed otherwise', t => {
  const path = temporary(t);
  const installation = join(path, 'installation');
  const alias = join(installation, 'ssh.config');
  const configs = blocks('Native installation SSH', 'sshconfig');
  const example = '/home/operator/bartl/acme/acme-installation';
  // Model Base's generated installation binding; the manual owns only the native Include/fallback.
  const generated = `Match originalhost c1n1 exec "test \\"$BARTL_SSH_CONFIG\\" = \\"${installation}/ssh.config\\""
    HostName 192.0.2.10
    User debian
    IdentityFile ${installation}/administrator.pub
    IdentitiesOnly yes
    AddKeysToAgent no
    StrictHostKeyChecking ask
    ProxyCommand none
Match all
`;
  put(alias, generated);
  const config = join(path, 'ssh.config');
  put(config, configs[0].replaceAll(example, installation));
  const effective = (host, selected) => {
    const env = { ...process.env };
    delete env.BARTL_SSH_CONFIG;
    if (selected !== undefined) env.BARTL_SSH_CONFIG = selected;
    const result = spawnSync('ssh', ['-F', config, '-G', host], { env, encoding: 'utf8' });
    success(result);
    return result.stdout;
  };
  const selected = effective('c1n1', alias);
  assert.match(selected, /^hostname 192\.0\.2\.10$/m);
  assert.match(selected, /^user debian$/m);
  assert.match(selected, /^stricthostkeychecking ask$/m);
  assert.ok(selected.includes(`identityfile ${installation}/administrator.pub`));
  assert.match(selected, /^userknownhostsfile .*\/\.ssh\/known_hosts(?: |$)/m);
  assert.doesNotMatch(selected, new RegExp(`^userknownhostsfile ${installation}/`, 'm'));
  assert.doesNotMatch(generated, /UserKnownHostsFile|HostKeyAlgorithms|BatchMode/);
  assert.match(section('Native installation SSH'), /first interactive connection/);
  assert.match(section('Native installation SSH'), /before running checks with `BatchMode=yes`/);
  assert.match(section('Native installation SSH'), /For every installation, SSH uses Trust on First Use \(TOFU\)/);
  assert.match(section('Native installation SSH'), /accept the first presented host key/);
  assert.match(section('Native installation SSH'), /No independent console or fingerprint channel is required/);
  assert.match(section('Native installation SSH'), /does not exclude a man-in-the-middle attack/);
  assert.match(section('Native installation SSH'), /changed-key warning must stop/);
  assert.match(section('Native installation SSH'), /Never automatically remove or reset an existing entry/);
  assert.match(section('Native installation SSH'), /`BatchMode=yes` and `StrictHostKeyChecking=yes`/);
  assert.doesNotMatch(selected, /^proxycommand \/usr\/bin\/false$/m);
  for (const output of [effective('c1n1'), effective('c1n1', `${path}/other/ssh.config`), effective('c2n3', alias)]) {
    assert.match(output, /^hostname installation-alias-unavailable\.invalid$/m);
    assert.match(output, /^proxycommand \/usr\/bin\/false$/m);
  }
  assert.match(effective('ordinary.example'), /^hostname ordinary\.example$/m);
});

test('Forgejo reference bootstraps ordinary SSH trust before batch checks without key exports', t => {
  const forgejo = readFileSync(join(root, 'docs/reference-installation/forgejo.md'), 'utf8');
  const verification = readFileSync(join(root, 'docs/reference-installation/verification.md'), 'utf8');
  assert.match(forgejo, /Operator manual's global TOFU procedure/);
  assert.match(verification, /accept the first presented host key/);
  assert.doesNotMatch(forgejo + verification, /cat \/data\/data\/ssh\/forgejo\.ed25519\.pub|authenticated cluster observation/);
  assert.doesNotMatch(forgejo + verification, /UserKnownHostsFile|forgejo-host-key\.pub|host-key\.pub|> known_hosts/);
  assert.match(verification, /BatchMode=yes -o StrictHostKeyChecking=yes/);
  const bootstrap = verification.match(/env -u GIT_SSH_COMMAND git -c core\.sshCommand=.*\\\n  ls-remote .*$/m)?.[0];
  assert.ok(bootstrap);
  const path = temporary(t);
  put(join(path, 'git'), '#!/bin/bash\n[ -z "${GIT_SSH_COMMAND+x}" ] || exit 1\nprintf "%s\\n" "$@"\n');
  success(spawnSync('chmod', ['+x', join(path, 'git')], { encoding: 'utf8' }));
  const result = run(bootstrap, {
    PATH: `${path}:${process.env.PATH}`, CLIENT: '/synthetic/client', FORGEJO_HOST: 'git.example',
    GIT_SSH_COMMAND: 'ssh -o BatchMode=yes',
  });
  success(result);
  assert.match(result.stdout, /BatchMode=no -o StrictHostKeyChecking=ask/);
  assert.match(result.stdout, /ls-remote\nssh:\/\/git@git\.example:30222/);
});

test('independent retrieval uses explicit branches, fresh clones and the cloned store for decryption', t => {
  const { path, env } = passFixture(t);
  const { remote } = repositoryFixture(path);
  const branch = 'handover';
  const script = blocks('Retrieve remote repositories')[0];
  const result = run(script + '\nprintf "%s" "$CHECK"\n', {
    INSTALLATION_REMOTE: remote, INSTALLATION_BRANCH: branch,
  });
  success(result);
  const check = result.stdout.trim();
  t.after(() => rmSync(check, { recursive: true, force: true }));
  for (const repository of ['installation', 'secrets']) {
    const cloned = spawnSync('git', ['branch', '--show-current'], { cwd: join(check, repository), encoding: 'utf8' });
    success(cloned);
    assert.equal(cloned.stdout.trim(), branch);
  }
  const sourceStore = join(path, 'source-store');
  success(spawnSync('git', ['clone', '--quiet', '--single-branch', '--branch', branch, remote, sourceStore], { encoding: 'utf8' }));
  put(join(sourceStore, '.gpg-id'), 'synthetic fingerprint\n');
  put(join(check, 'secrets/.gpg-id'), 'synthetic fingerprint\n');
  const comparison = blocks('Retrieve installation repositories')[0];
  const compared = run(comparison, {
    CHECK: check, WORK_DIR: sourceStore, PASSWORD_STORE_DIR: sourceStore,
  });
  success(compared);
  put(join(check, 'secrets/required/credential.gpg'), 'synthetic independent credential');
  const decrypted = run(blocks('Retrieve installation repositories')[1], {
    ...env, CHECK: check, ENTRY: 'required/credential', PASSWORD_STORE_DIR: sourceStore,
  });
  success(decrypted);
  assert.equal(decrypted.stdout, '');
  const failed = run(blocks('Retrieve installation repositories')[1], {
    ...env, CHECK: check, ENTRY: 'required/credential', FAIL_ENTRY: 'required/credential',
  });
  assert.notEqual(failed.status, 0);
  assert.equal(failed.stdout, '');
});

test('recipient change passes the preserved approved list to native pass and refuses an empty list', t => {
  const path = temporary(t);
  const bin = join(path, 'bin');
  mkdirSync(bin);
  const received = join(path, 'received');
  writeFileSync(join(bin, 'pass'), '#!/bin/bash\nprintf "%s\\n" "$@" > "$RECEIVED"\n', { mode: 0o700 });
  const recipients = join(path, '.gpg-id');
  const approved = ['A'.repeat(40), 'B'.repeat(40)];
  put(recipients, approved.join('\n') + '\n');
  const env = { PATH: `${bin}:${process.env.PATH}`, RECIPIENT_FILE: recipients, RECEIVED: received };
  const script = blocks("Change an operator's access")[2];
  success(run(script, env));
  assert.deepEqual(readFileSync(received, 'utf8').trim().split('\n'), ['init', ...approved]);
  assert.equal(readFileSync(recipients, 'utf8'), approved.join('\n') + '\n');
  rmSync(received);
  put(recipients);
  assert.notEqual(run(script, env).status, 0);
  assert.ok(!readdirSync(path).includes('received'));
});

test('permanent checkout derives the sibling store and refuses unrelated existing destinations', t => {
  if (spawnSync('yq', ['--version']).status !== 0) return t.skip('Mike Farah yq v4 required');
  const path = temporary(t);
  const { remote, inventory } = repositoryFixture(path);
  const script = blocks('Retrieve remote repositories')[1];
  assert.match(manual, /no preliminary `CHECK` copies are required/);
  const selected = {
    INSTALLATION_REMOTE: remote, INSTALLATION_BRANCH: 'handover',
    SECRETS_REMOTE: remote, SECRETS_BRANCH: 'handover',
  };
  const work = join(path, 'success/installation');
  const result = run(script.trimEnd() + ' && printf "%s" "$PASSWORD_STORE_DIR"\n', { ...selected, WORK_DIR: work });
  success(result);
  assert.equal(result.stdout, join(path, 'success/retained-secrets'));
  for (const checkout of [work, result.stdout]) {
    assert.equal(readFileSync(join(checkout, 'installation.yaml'), 'utf8'), inventory);
    const branch = spawnSync('git', ['branch', '--show-current'], { cwd: checkout, encoding: 'utf8' });
    success(branch);
    assert.equal(branch.stdout.trim(), 'handover');
  }
  const existingWork = join(path, 'existing-installation');
  put(join(existingWork, 'unrelated'), 'keep installation target');
  assert.notEqual(run(script, { ...selected, WORK_DIR: existingWork }).status, 0);
  assert.deepEqual(readdirSync(existingWork), ['unrelated']);
  assert.equal(readFileSync(join(existingWork, 'unrelated'), 'utf8'), 'keep installation target');
  const blockedWork = join(path, 'blocked/installation');
  const existingStore = join(path, 'blocked/retained-secrets');
  put(join(existingStore, 'unrelated'), 'keep store target');
  assert.notEqual(run(script, { ...selected, WORK_DIR: blockedWork }).status, 0);
  assert.deepEqual(readdirSync(existingStore), ['unrelated']);
  assert.equal(readFileSync(join(existingStore, 'unrelated'), 'utf8'), 'keep store target');
  assert.equal(readFileSync(join(blockedWork, 'installation.yaml'), 'utf8'), inventory);
});

test('documented local retrieval works without origin or repositoryLocations and checks copied credentials', t => {
  const { path, env } = passFixture(t);
  const { remote, inventory } = repositoryFixture(path, false);
  const installationSource = join(path, 'source-installation');
  const secretsSource = join(path, 'source-secrets');
  for (const source of [installationSource, secretsSource]) {
    success(spawnSync('git', ['clone', '--quiet', '--branch', 'handover', remote, source], { encoding: 'utf8' }));
    success(spawnSync('git', ['-C', source, 'remote', 'remove', 'origin'], { encoding: 'utf8' }));
    assert.equal(spawnSync('git', ['-C', source, 'remote'], { encoding: 'utf8' }).stdout, '');
  }
  const selected = {
    INSTALLATION_SOURCE: installationSource, SECRETS_SOURCE: secretsSource,
    INSTALLATION_BRANCH: 'handover', SECRETS_BRANCH: 'handover',
  };
  assert.equal(spawnSync('git', ['-C', remote, 'remote'], { encoding: 'utf8' }).stdout, '');
  assert.equal(JSON.parse(inventory).repositoryLocations, undefined);
  const script = blocks('Retrieve local repositories')[0];
  const result = run(script.trimEnd() + ' && printf "%s" "$CHECK"', selected);
  success(result);
  const check = result.stdout;
  t.after(() => rmSync(check, { recursive: true, force: true }));
  for (const repository of ['installation', 'secrets']) {
    const cwd = join(check, repository);
    assert.equal(spawnSync('git', ['remote'], { cwd, encoding: 'utf8' }).stdout, '');
    assert.equal(spawnSync('git', ['branch', '--show-current'], { cwd, encoding: 'utf8' }).stdout.trim(), 'handover');
  }
  success(run(blocks('Retrieve installation repositories')[0], {
    CHECK: check, WORK_DIR: installationSource, PASSWORD_STORE_DIR: secretsSource,
  }));
  const decrypt = blocks('Retrieve installation repositories')[1];
  const decrypted = run(decrypt, { ...env, CHECK: check, ENTRY: 'required/credential' });
  success(decrypted);
  assert.equal(decrypted.stdout, '');
  const failed = run(decrypt, { ...env, CHECK: check, ENTRY: 'required/credential', FAIL_ENTRY: 'required/credential' });
  assert.notEqual(failed.status, 0);
  assert.equal(failed.stdout, '');
  const work = join(path, 'local/installation');
  const permanent = blocks('Retrieve local repositories')[1];
  success(run(permanent, { ...selected, WORK_DIR: work }));
  for (const cwd of [work, join(path, 'local/retained-secrets')]) {
    assert.equal(readFileSync(join(cwd, 'installation.yaml'), 'utf8'), inventory);
    assert.equal(spawnSync('git', ['remote'], { cwd, encoding: 'utf8' }).stdout, '');
  }
  assert.notEqual(run(permanent, { ...selected, WORK_DIR: work }).status, 0);
  // The documented local route never substitutes another branch or source.
  const failedCheck = join(path, 'failed-check');
  mkdirSync(failedCheck);
  const bad = run(script, { ...selected, SECRETS_BRANCH: 'missing', TMPDIR: failedCheck });
  assert.notEqual(bad.status, 0);
});

test('selected remote retrieval refuses missing, mismatched and unavailable locations', t => {
  const path = temporary(t);
  const { remote } = repositoryFixture(path);
  const script = blocks('Retrieve remote repositories')[0];
  const selected = { INSTALLATION_REMOTE: remote, INSTALLATION_BRANCH: 'handover', TMPDIR: path };
  // Inventory names the original remote: even an equivalent copied repository is not that selection.
  const alternate = join(path, 'alternate.git');
  success(spawnSync('git', ['clone', '--bare', '--quiet', remote, alternate], { encoding: 'utf8' }));
  assert.notEqual(run(script, { ...selected, INSTALLATION_REMOTE: alternate }).status, 0);
  assert.notEqual(run(script, { ...selected, INSTALLATION_BRANCH: 'missing' }).status, 0);
  assert.notEqual(run(script, { ...selected, INSTALLATION_REMOTE: join(path, 'unavailable.git') }).status, 0);
  const local = join(path, 'local-only');
  mkdirSync(local);
  const noLocations = repositoryFixture(local, false);
  assert.notEqual(run(script, { ...selected, INSTALLATION_REMOTE: noLocations.remote }).status, 0);
  const unavailable = join(path, 'unavailable-secrets');
  mkdirSync(unavailable);
  const broken = repositoryFixture(unavailable, true, { url: join(path, 'missing-secrets.git'), branch: 'handover' });
  assert.notEqual(run(script, { ...selected, INSTALLATION_REMOTE: broken.remote }).status, 0);
});

test('supplied-cluster registration derives distinct contexts and preserves original access and inventory', t => {
  const path = temporary(t), values = join(path, 'installation.yaml'), supplied = join(path, 'supplied.json');
  const ca = spawnSync('openssl', ['req', '-x509', '-newkey', 'ec', '-pkeyopt',
    'ec_paramgen_curve:prime256v1', '-nodes', '-subj', '/CN=fixture.invalid',
    '-days', '1', '-keyout', join(path, 'client.key')], { encoding: 'utf8' });
  success(ca);
  put(join(path, 'ca.pem'), ca.stdout);
  const original = {
    apiVersion: 'v1', kind: 'Config', 'current-context': 'unselected',
    clusters: [{ name: 'native', cluster: { server: 'https://supplied.invalid:6443',
      'certificate-authority': join(path, 'ca.pem') } }],
    contexts: [{ name: 'default', context: { cluster: 'native', user: 'native', namespace: 'selected' } },
      { name: 'unselected', context: { cluster: 'native', user: 'native' } }],
    users: [{ name: 'native', user: { token: 'SYNTHETIC-SUPPLIED-TOKEN' } }],
  };
  const inventory = { schemaVersion: 1, customer: 'sample', installation: 'production',
    dns: { root: 'example.invalid' }, services: { existing: { hostname: 'keep.invalid' } },
    clusters: { existing: { management: 'external', ownership: 'external',
      kubeconfig: { context: 'existing' }, observed: { api: { endpoint: 'https://existing.invalid' } } } } };
  inventory.credentials = { passStore: 'sample-secrets' };
  inventory.clusters.existing.kubeconfig.access = { certificateAuthorityData: Buffer.from(ca.stdout).toString('base64') };
  inventory.clusters.existing.kubeconfig.credential = { passEntry: 'clusters/existing/exec-credential' };
  const scripts = blocks('Use supplied cluster access');
  const register = scripts.find(script => script.includes('SUPPLIED_PUBLIC=$(kubectl'));
  const prepare = scripts.find(script => script.includes('SOURCE_CONTEXT='));
  const readiness = scripts.find(script => script.includes('get --raw=/readyz'));
  const env = { WORK_DIR: path, VALUES: values, SUPPLIED_KUBECONFIG: supplied, SUPPLIED_CONTEXT: 'default' };
  const initialize = scripts.find(script => script.includes('export CUSTOMER_ID='));
  success(run(initialize, env));
  put(supplied, JSON.stringify(original));
  success(run(register, { ...env, TARGET_CLUSTER: 'initial' }));
  const initial = JSON.parse(run('yq -o=json "." "$VALUES"', env).stdout);
  assert.deepEqual(validateInstallation(initial), { valid: true, errors: [] });
  assert.equal(initial.clusters.initial.kubeconfig.context, 'acme-acme-initial');
  assert.notEqual(run(initialize, env).status, 0, 'new-installation creation does not replace existing input');
  put(values, JSON.stringify(inventory));
  put(supplied, JSON.stringify(original));
  const originalBytes = readFileSync(supplied, 'utf8');
  const ambient = join(path, 'existing-public-profiles.json');
  put(ambient, JSON.stringify({
    apiVersion: 'v1', kind: 'Config', 'current-context': 'existing',
    clusters: [{ name: 'existing', cluster: { server: 'https://existing.invalid' } }],
    contexts: [{ name: 'existing', context: { cluster: 'existing', user: 'existing' } }],
    users: [{ name: 'existing', user: { exec: { apiVersion: 'client.authentication.k8s.io/v1',
      command: 'pass', args: ['show', 'clusters/existing/exec-credential'], interactiveMode: 'Never' } } }],
  }));
  for (const id of ['cluster-1', 'cluster-2']) {
    const sourceFile = join(path, `${id}-supplied.json`);
    const independent = structuredClone(original);
    independent.clusters[0].cluster.server = `https://${id}.invalid:6443`;
    put(sourceFile, JSON.stringify(independent));
    const selected = { ...env, SUPPLIED_KUBECONFIG: sourceFile, TARGET_CLUSTER: id };
    success(run(register, selected));
    const record = JSON.parse(run('yq -o=json "." "$VALUES"', selected).stdout);
    assert.deepEqual(validateInstallation(record), { valid: true, errors: [] });
    assert.deepEqual(record.services, inventory.services);
    assert.deepEqual(record.clusters.existing, inventory.clusters.existing);
    assert.equal(record.clusters[id].kubeconfig.context, `sample-production-${id}`);
    assert.equal(record.clusters[id].observed.api.endpoint, independent.clusters[0].cluster.server);
    success(run(`direnv() { :; }\n${prepare}`, selected));
    const viewed = run('kubectl --kubeconfig "$WORK_DIR/clusters/$TARGET_CLUSTER/base/kubeconfig" config view --raw -o json', selected);
    success(viewed);
    const working = JSON.parse(viewed.stdout);
    assert.equal(working['current-context'], `sample-production-${id}`);
    assert.equal(working.contexts.length, 1);
    assert.equal(working.contexts[0].context.namespace, 'selected');
    assert.equal(working.clusters[0].cluster['certificate-authority-data'], Buffer.from(ca.stdout).toString('base64'));
    assert.equal(statSync(join(path, `clusters/${id}/base/kubeconfig`)).mode & 0o777, 0o600);
    const nativeDirectory = join(path, `clusters/${id}/base`);
    const explicitReadiness = run(`set -euo pipefail
kubectl() {
  test "$1" = --kubeconfig && test "$2" = "$CLUSTER_WORK_DIR/kubeconfig" || return 90
  test "$3" = --context && test "$4" = "$KUBE_CONTEXT" || return 91
  command kubectl --kubeconfig "$2" --context "$4" config view --minify -o json |
    jq -e --arg endpoint "$EXPECTED_ENDPOINT" '.clusters[0].cluster.server == $endpoint' >/dev/null
}
${readiness}`, { ...selected, KUBECONFIG: ambient, CLUSTER_WORK_DIR: nativeDirectory,
      KUBE_CONTEXT: `sample-production-${id}`, EXPECTED_ENDPOINT: independent.clusters[0].cluster.server });
    success(explicitReadiness);
    assert.notEqual(run('kubectl --context "$KUBE_CONTEXT" config view --minify -o json',
      { KUBECONFIG: ambient, KUBE_CONTEXT: `sample-production-${id}` }).status, 0,
    'ambient existing public profiles cannot supply the newly registered native context');
    assert.equal(readFileSync(supplied, 'utf8'), originalBytes);
    assert.deepEqual(JSON.parse(readFileSync(sourceFile, 'utf8')), independent, 'each default-named supplied original remains unchanged');
    assert.notEqual(run(register, selected).status, 0, 'existing registration is not overwritten');
  }
  const retained = readFileSync(values, 'utf8');
  for (const mutate of [
    input => { input.users[0].user = { exec: { apiVersion: 'client.authentication.k8s.io/v1', command: 'false', interactiveMode: 'Never' } }; },
    input => { input.users[0].user['auth-provider'] = { name: 'oidc' }; },
    input => { input.users[0].user.tokenFile = join(path, 'token'); },
    input => { input.users[0].user.as = 'someone'; },
    input => { input.clusters[0].cluster['proxy-url'] = 'http://proxy.invalid'; },
    input => { input.clusters[0].cluster['tls-server-name'] = 'different.invalid'; },
    input => { input.clusters[0].cluster['insecure-skip-tls-verify'] = true; },
    input => { input.clusters[0].cluster.server = 'http://supplied.invalid'; },
  ]) {
    const incompatible = structuredClone(original); mutate(incompatible);
    put(supplied, JSON.stringify(incompatible));
    assert.notEqual(run(register, { ...env, TARGET_CLUSTER: 'unsupported' }).status, 0);
    assert.equal(readFileSync(values, 'utf8'), retained, 'unsupported access cannot partially register');
    assert.deepEqual(JSON.parse(readFileSync(supplied, 'utf8')), incompatible);
  }
  // The independent complete-record path still uses its recorded native name.
  put(supplied, originalBytes);
  const standalone = structuredClone(inventory);
  standalone.clusters.complete = { management: 'external', ownership: 'external',
    kubeconfig: { context: 'default' }, observed: { api: { endpoint: 'https://supplied.invalid:6443' } } };
  put(values, JSON.stringify(standalone));
  success(run(`direnv() { :; }\n${prepare}`, { ...env, SUPPLIED_CONTEXT: '', TARGET_CLUSTER: 'complete' }));
  assert.equal(JSON.parse(readFileSync(join(path, 'clusters/complete/base/kubeconfig'), 'utf8'))['current-context'], 'default');
});

test('one local or remote operational pair supports revision, recipient, decryption and day-2 acceptance', t => {
  const fixture = passFixture(t);
  const path = realpathSync(fixture.path), env = fixture.env;
  const recipient = 'A'.repeat(40) + '\n';
  const access = JSON.stringify({ apiVersion: 'v1', kind: 'Config', 'current-context': 'delivered',
    clusters: [{ name: 'delivered', cluster: { server: 'https://delivered.invalid' } }],
    contexts: [{ name: 'delivered', context: { cluster: 'delivered', user: 'delivered' } }],
    users: [{ name: 'delivered', user: { exec: { apiVersion: 'client.authentication.k8s.io/v1',
      command: 'pass', args: ['show', 'required/credential'], interactiveMode: 'Never' } } }],
  });
  const loader = `export WORK_DIR="$PWD"
export VALUES="$WORK_DIR/installation.yaml"
export PASSWORD_STORE_DIR="$(dirname "$WORK_DIR")/$(yq -er '.credentials.passStore' "$VALUES")"
export KUBECONFIG="$WORK_DIR/fixture-public.json"
`;
  const { remote } = repositoryFixture(path, true, undefined,
    { '.gpg-id': recipient, '.envrc': loader, 'fixture-public.json': access });
  const expected = run('git -C "$SOURCE" rev-parse refs/heads/handover', { SOURCE: remote }).stdout.trim();
  const approved = join(path, 'approved-recipients');
  put(approved, recipient);
  const nativeDirenv = spawnSync('which', ['direnv'], { encoding: 'utf8' });
  success(nativeDirenv);
  const checks = blocks('Verify the operational checkout');
  const operations = {
    local: blocks('Retrieve local repositories')[1],
    remote: blocks('Retrieve remote repositories')[1],
  };
  for (const [mode, clone] of Object.entries(operations)) {
    const destination = join(path, mode), work = join(destination, 'installation');
    const selected = { ...env, WORK_DIR: work, INSTALLATION_SOURCE: remote, SECRETS_SOURCE: remote,
      INSTALLATION_REMOTE: remote, INSTALLATION_BRANCH: 'handover', SECRETS_BRANCH: 'handover',
      EXPECTED_INSTALLATION_REVISION: expected, EXPECTED_SECRETS_REVISION: expected,
      APPROVED_RECIPIENTS_FILE: approved, ENTRY: 'required/credential',
      DIRENV_CONFIG: join(path, 'direnv-config'), XDG_DATA_HOME: join(path, 'direnv-data'),
      NATIVE_DIRENV: nativeDirenv.stdout.trim() };
    const retrieved = run(`${clone}\n${checks[0]}\n${checks[1]}`, selected);
    success(retrieved);
    assert.equal(retrieved.stdout, '', 'decryption exposes no credential bytes');
    const store = join(destination, 'retained-secrets');
    assert.deepEqual(readdirSync(destination).sort(), ['installation', 'retained-secrets'],
      'one operational pair, no inspection clones or hard-coded secrets directory');
    const operational = { ...selected, PASSWORD_STORE_DIR: store };
    for (const changed of [
      { EXPECTED_INSTALLATION_REVISION: '0'.repeat(40) },
      { EXPECTED_SECRETS_REVISION: '0'.repeat(40) },
      { APPROVED_RECIPIENTS_FILE: join(path, 'missing-approved-recipients') },
    ]) assert.notEqual(run(checks[0], { ...operational, ...changed }).status, 0);
    assert.notEqual(run(checks[1], { ...operational, FAIL_ENTRY: 'required/credential' }).status, 0);
    success(run(`direnv() { "$NATIVE_DIRENV" "$@"; }\n${checks[2]}`, operational));
    const activated = run(`"$NATIVE_DIRENV" exec "$WORK_DIR" bash -c '
      test "$WORK_DIR" = "$EXPECTED_WORK_DIR" &&
      test "$PASSWORD_STORE_DIR" = "$EXPECTED_STORE" &&
      test "$KUBECONFIG" = "$WORK_DIR/fixture-public.json" &&
      test "$(kubectl config current-context)" = delivered &&
      pass show required/credential >/dev/null
    '`, { ...operational, EXPECTED_WORK_DIR: work, EXPECTED_STORE: store,
      KUBECONFIG: '/absent/personal-kubeconfig', PASSWORD_STORE_DIR: '/absent/personal-store' });
    success(activated);
    assert.equal(activated.stdout, '', 'day-2 target selection and decryption use the same retrieved pair');
    assert.deepEqual(readdirSync(destination).sort(), ['installation', 'retained-secrets']);
  }
});
