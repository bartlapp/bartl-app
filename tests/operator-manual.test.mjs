// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import { existsSync, lstatSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { validateInstallation } from '../scripts/validate-installation.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const manualPath = join(root, 'docs/operator-manual.md');
const manual = readFileSync(manualPath, 'utf8');

const procedures = manual;
const section = heading => {
  // Preserve offsets but do not mistake shell comments for Markdown headings.
  const prose = procedures.replace(/^```[^\n]*\n[\s\S]*?^```/gm,
    fence => fence.replace(/[^\n]/g, ' '));
  const headings = [...prose.matchAll(/^(#{1,6}) (.+)$/gm)];
  const index = headings.findIndex(match => match[2] === heading);
  assert.ok(index >= 0, `missing procedure: ${heading}`);
  const start = headings[index];
  const end = headings.slice(index + 1).find(match => match[1].length <= start[1].length);
  return procedures.slice(start.index + start[0].length + 1, end?.index ?? procedures.length);
};
const blocks = (heading, language = 'bash') => [...section(heading).matchAll(new RegExp('```' + language + '\\n([\\s\\S]*?)```', 'g'))].map(match => match[1]);
const snippet = (heading, marker) => {
  const matches = blocks(heading).filter(script => script.includes(marker));
  assert.equal(matches.length, 1, `${heading}: one executable block containing ${marker}`);
  return matches[0];
};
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
if [ "$1" = insert ]; then
  mkdir -p "$PASSWORD_STORE_DIR/$(dirname "$3")"
  cat > "$PASSWORD_STORE_DIR/$3.gpg"
  exit 0
fi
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

test('the operator manual runs the offline validator against the selected installation', t => {
  const readme = readFileSync(join(root, 'README.md'), 'utf8');
  assert.doesNotMatch(readme, /validate:installation/);
  const nodeRow = section('Tools').split('\n').find(line => line.includes('| Node.js and npm'));
  assert.match(nodeRow, /\(#check-changes-to-installationyaml\)/);
  assert.match(nodeRow, /\[package\.json\]\(\.\.\/package\.json\)/);
  assert.match(nodeRow, /engines\.node/);
  assert.match(nodeRow, /not the exact development\/CI/);

  const heading = 'Check changes to `installation.yaml`';
  assert.match(section(heading), /\[Node\.js and npm\]\(#tools\)/);
  const validate = snippet(heading, 'run validate:installation');
  const cwd = temporary(t);
  const env = { BARTL_APP: root, VALUES: join(cwd, 'selected installation', 'installation.yaml') };
  const valid = 'schemaVersion: 1\ncustomer: acme\ninstallation: acme\ndns:\n  root: example.org\n';
  put(env.VALUES, valid);
  const result = run(validate, env, cwd);
  success(result);
  assert.match(result.stdout, /Central installation record is valid offline\./);
  assert.equal(readFileSync(env.VALUES, 'utf8'), valid);

  const invalid = valid + 'customer: duplicate\n';
  put(env.VALUES, invalid);
  const rejected = run(validate, env, cwd);
  assert.equal(rejected.status, 1, rejected.stderr);
  assert.match(rejected.stderr, /parse/);
  assert.equal(readFileSync(env.VALUES, 'utf8'), invalid);
});

test('ordinary entry points are separate from one-time preparation and use native headings', () => {
  assert.match(manual, /^# Operating a Bartl installation$/m);
  assert.doesNotMatch(manual, /<a\b[^>]*\bid=/);
  const setup = section('One-time workstation preparation');
  for (const heading of ['Tools', 'Install and configure', 'Select the operating identity',
    'Native installation SSH', 'Check the workstation']) {
    assert.ok(setup.includes(`### ${heading}\n`), heading);
  }
  for (const heading of ['Explore the installation', 'Daily operation', 'Add a service', 'Work with a service']) {
    assert.ok(manual.indexOf(section(heading)) < manual.indexOf('## One-time workstation preparation\n'));
    for (const script of blocks(heading)) {
      assert.doesNotMatch(script, /brew install|pass init|git clone|gpg --import/);
    }
  }
  for (const heading of ['Working files and context', 'Use supplied cluster access', 'Retain a protected input',
    'Retrieve protected inputs', 'Retrieve installation repositories', "Change an operator's access"]) {
    assert.ok(manual.includes(`## ${heading}\n`), heading);
  }
  assert.doesNotMatch(manual, /## Operate and hand over an installation\n/);
  assert.doesNotMatch(procedures, /Assign alert delivery|replacement monitoring|During operation, check application health|Coordinate them in this order/);
});

test('daily interactive work is distinct from explicit package selection', () => {
  const daily = section('Daily operation');
  assert.match(section('Open the installation'), /cd \/actual\/path\/to\/customer-installation/);
  assert.ok(daily.includes('](#open-the-installation)'));
  assert.doesNotMatch(section('Select the operating identity'), /dedicated shell|KUBECONFIG=\/dev\/null|select `PASSWORD_STORE_DIR` explicitly/);
  assert.match(daily, /kubectx\nkubens\nkubectl config get-contexts/);
  const supplied = daily.indexOf('(#prepare-supplied-native-access)');
  assert.ok(supplied >= 0 && supplied < daily.indexOf('\nkubectx'));
  for (const command of ['kubectl get nodes', 'kubectl get pods', 'kubectl get pods -A',
    'ssh c1n1', 'cd "$HOME"']) {
    assert.ok(daily.includes(command), command);
  }
  assert.ok(daily.indexOf('ssh c1n1') < daily.indexOf('\nexit'));
  assert.ok(daily.indexOf('\nexit') < daily.indexOf('cd "$HOME"'));
  assert.doesNotMatch(daily, /Deployment key:|TARGET_DEPLOYMENT|load_deployment/);
});

test('local documentation links and public repository links resolve to their actual owners', () => {
  const documents = ['README.md', ...readdirSync(join(root, 'docs'), { recursive: true })
    .filter(path => path.endsWith('.md')).map(path => join('docs', path))];
  for (const relative of documents) {
    const path = join(root, relative);
    for (const match of readFileSync(path, 'utf8').matchAll(/\]\(([^)]+)\)/g)) {
      let href = match[1];
      const publicRoot = 'https://github.com/bartlapp/bartl-app/blob/main/';
      if (href.startsWith(publicRoot)) href = join(root, href.slice(publicRoot.length));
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

test('all workstation and access Bash snippets parse without executing external operations', () => {
  for (const match of procedures.matchAll(/```bash\n([\s\S]*?)```/g)) {
    success(spawnSync('bash', ['-n'], { input: match[1], encoding: 'utf8' }));
  }
});

test('adding a service hands package-owned creation back to retained operation', () => {
  const add = section('Add a service');
  for (const target of ['retain-local-repositories', 'retain-a-protected-input', 'use-supplied-cluster-access']) {
    assert.ok(add.includes(`](#${target})`), target);
  }
  assert.ok(add.includes('](#work-with-a-service)'));
  assert.doesNotMatch(add, /FIXME|helm \.\.\.|customer-journey\.md|bartl (add|install)|git init|pass init|git clone/);
  for (const [repo, fragment] of [
    ['bartl-keycloak', 'install-a-new-deployment'],
    ['bartl-restic', 'prerequisites-and-release'],
    ['bartl-paperless', 'select-cluster-access-and-obtain-the-release'],
    ['bartl-forgejo', 'supported-profile-and-release'],
  ]) {
    assert.ok(add.includes(`https://github.com/bartlapp/${repo}/blob/main/README.md#${fragment}`));
  }
  // The manual selects local access only; installation remains a package procedure.
  assert.ok(blocks('Add a service').length > 0);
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

test('discovery selects either placement of an instance without exposing other settings or assuming authority', t => {
  const work = join(realpathSync(temporary(t)), 'installation with spaces');
  const values = join(work, 'installation.yaml');
  const env = { WORK_DIR: work, VALUES: values, DEPLOYMENT: 'unrelated', KUBE_CONTEXT: 'unrelated' };
  const inventory = {
    schemaVersion: 1, customer: 'example', installation: 'production',
    services: { archive: { setting: 'not-for-listing' }, unplaced: {} },
    clusters: Object.fromEntries(['east', 'west'].map(id => [id, {
      management: 'external', ownership: 'external', kubeconfig: { context: id },
      observed: { api: { endpoint: `https://${id}.example.org` } },
    }])),
    packages: {
      old: { chart: 'oci://registry.example.org/documents', version: '1.0.0' },
      next: { chart: 'oci://registry.example.org/documents', version: '2.0.0' },
    },
    deployments: {
      archive: { instance: 'archive', cluster: 'east', namespace: 'one', release: 'files', package: 'old' },
      replacement: { instance: 'archive', cluster: 'west', namespace: 'two', release: 'files', package: 'next' },
    },
  };
  assert.deepEqual(validateInstallation(inventory), { valid: true, errors: [] });
  const list = snippet('List applications and deployments', 'jq ');
  const select = snippet('Select a deployment', 'read -r');
  const pick = id => run(`{\n${select}\n} <<< "$PICK" && pwd`, { ...env, PICK: id }, work);
  put(values, JSON.stringify(inventory));
  const listing = run(list, env, work);
  success(listing);
  assert.match(listing.stdout, /example.*production/);
  assert.match(listing.stdout, /unplaced/);
  assert.doesNotMatch(listing.stdout, /not-for-listing|unrelated/);
  for (const [id, d] of Object.entries(inventory.deployments)) {
    const row = [id, d.instance, d.cluster, d.namespace, d.release, d.package, inventory.packages[d.package].version];
    assert.ok(listing.stdout.split('\n').includes(row.join('\t')));
    const ordinary = join(work, 'clusters', d.cluster, 'applications', d.instance);
    const destination = id === d.instance ? ordinary : join(ordinary, 'deployments', id);
    mkdirSync(destination, { recursive: true });
    const missing = pick(id);
    assert.notEqual(missing.status, 0, 'a directory without a selector is not a deployment context');
    assert.match(missing.stderr, /Missing deployment context/);
    put(join(destination, '.envrc'), 'exit 1\n');
    const entered = pick(id);
    success(entered);
    assert.equal(entered.stdout.trim(), destination, 'selection changes directory without sourcing .envrc');
  }
  for (const id of ['', 'unplaced', 'unknown', '../archive']) assert.notEqual(pick(id).status, 0);
  assert.equal(readFileSync(values, 'utf8'), JSON.stringify(inventory));
  put(values, 'schemaVersion: 1\ncustomer: example\ninstallation: empty\n');
  const empty = run(list, env, work);
  success(empty);
  assert.match(empty.stdout, /example.*empty/);
  assert.notEqual(pick('archive').status, 0);
});

test('operation checks the selected release and looks up provider bindings by instance, not deployment', t => {
  const work = temporary(t);
  const env = { VALUES: join(work, 'installation.yaml'), DEPLOYMENT: 'replacement', INSTANCE: 'archive',
    CLUSTER_ID: 'west', KUBE_CONTEXT: 'target', NS: 'two', RELEASE: 'files', PACKAGE: 'next', PACKAGE_VERSION: '2.0.0' };
  const inspect = snippet('Work with a service', 'PACKAGE_VERSION');
  const result = run(inspect, env);
  success(result);
  for (const key of ['DEPLOYMENT', 'INSTANCE', 'CLUSTER_ID', 'KUBE_CONTEXT', 'NS', 'RELEASE', 'PACKAGE', 'PACKAGE_VERSION']) {
    assert.ok(result.stdout.includes(env[key]), key);
    assert.notEqual(run(inspect, { ...env, [key]: '' }).status, 0, key);
  }
  const lookup = snippet('Find connections and backups', '.resolved');
  const oidc = { provider: 'login', issuer: 'https://login.example.org/realms/staff' };
  const backup = { endpoint: 'store', repository: 'rest:https://backup.example.org/files/' };
  const bindings = archive => ({ bindings: { archive, replacement: { repository: 'wrong', issuer: 'wrong' } } });
  put(env.VALUES, JSON.stringify({ resolved: { oidc: bindings(oidc), backup: bindings(backup) } }));
  const connections = run(lookup, env);
  success(connections);
  assert.deepEqual(JSON.parse(connections.stdout), { ...oidc, ...backup });
  put(env.VALUES, 'services:\n  archive: {}\n');
  const direct = run(lookup, env);
  success(direct);
  assert.deepEqual(JSON.parse(direct.stdout), { provider: null, issuer: null, endpoint: null, repository: null });
});

test('one-time workstation trust bundling preserves every certificate and supplies certificate-only inventory trust', t => {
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
  const verification = readFileSync(join(root, 'records/reference-installation/verification.md'), 'utf8');
  const preparation = verification.split('### Staging TLS test clients\n')[1].match(/```bash\n([\s\S]*?)```/)[1];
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

test('reference runs reuse workstation trust without modifying it and refuse missing preparation', t => {
  const path = temporary(t);
  const home = join(path, 'home');
  const trust = join(home, '.local/share/bartl/test-trust/ca-bundle.pem');
  put(trust, 'prepared trust fixture\n');
  const reference = readFileSync(join(root, 'records/reference-installation/verification.md'), 'utf8');
  const selection = reference.split('## Prepare test client trust\n')[1].match(/```bash\n([\s\S]*?)```/)[1];
  for (const installation of ['first', 'second']) {
    const work = join(path, installation);
    const result = run(`${selection}\nprintf '%s\\n' "$TEST_CA_BUNDLE" "$CURL_CA_BUNDLE" "$GIT_SSL_CAINFO"`, {
      HOME: home, WORK_DIR: work,
    });
    success(result);
    assert.deepEqual(result.stdout.trim().split('\n'), [trust, trust, trust]);
    assert.equal(readFileSync(trust, 'utf8'), 'prepared trust fixture\n');
    assert.equal(existsSync(join(work, 'test-trust')), false);
  }
  assert.notEqual(run(selection, { HOME: join(path, 'unprepared'), WORK_DIR: join(path, 'third') }).status, 0);
  assert.equal(existsSync(join(path, 'third/evidence')), false);
});

test('binding producer preserves matching inventory and refuses conflicts or unknown owners', t => {
  const path = temporary(t);
  const work = join(path, 'installation');
  const store = join(path, 'store');
  mkdirSync(store);
  const values = join(work, 'installation.yaml');
  const file = join(work, 'protected/password');
  put(file, 'synthetic secret');
  const binding = { owner: { kind: 'service', id: 'keycloak' }, purpose: 'Administrator password',
    credential: { passEntry: 'chosen/admin' }, destination: { file: 'protected/password' } };
  const script = blocks('Retain a protected input').slice(0, 2).join('\n');
  const execute = (owner = 'keycloak') => spawnSync('bash', ['-c', script], {
    env: { ...process.env, WORK_DIR: work, VALUES: values, PASSWORD_STORE_DIR: store }, encoding: 'utf8',
    input: ['admin', 'service', owner, 'Administrator password', 'chosen/admin', file, ''].join('\n'),
  });
  const initial = { credentials: { passStore: 'store' }, services: { keycloak: {} }, unrelated: 'preserve' };
  put(values, JSON.stringify(initial));
  success(execute());
  const readInventory = () => {
    const result = run('yq -o=json \'.\' "$VALUES"', { VALUES: values });
    success(result);
    return JSON.parse(result.stdout);
  };
  assert.deepEqual(readInventory(), { ...initial, protectedInputs: { admin: binding } });
  const repeated = spawnSync('bash', ['-c', `${script}\n${script}`], {
    env: { ...process.env, WORK_DIR: work, VALUES: values, PASSWORD_STORE_DIR: store }, encoding: 'utf8',
    input: [
      'admin', 'service', 'keycloak', 'Administrator password', 'chosen/admin', file,
      'second', 'service', 'keycloak', 'Another purpose', 'chosen/second', join(work, 'protected/second'), '',
    ].join('\n'),
  });
  success(repeated);
  assert.equal(readInventory().protectedInputs.second.credential.passEntry, 'chosen/second');
  assert.equal(readInventory().protectedInputs.admin.credential.passEntry, 'chosen/admin');
  const retained = { ...initial, protectedInputs: { admin: { ...binding,
    consumers: [{ kind: 'service', id: 'keycloak' }] } } };
  put(values, JSON.stringify(retained));
  success(execute());
  assert.deepEqual(readInventory(), retained);
  rmSync(file);
  success(execute());
  assert.deepEqual(readInventory(), retained, 'binding can precede its plaintext working copy');
  rmSync(dirname(file), { recursive: true });
  symlinkSync(join(path, 'outside'), dirname(file));
  assert.notEqual(execute().status, 0, 'symlinked parent is refused');
  rmSync(dirname(file));
  const before = readFileSync(values, 'utf8');
  assert.notEqual(execute('missing').status, 0);
  assert.equal(readFileSync(values, 'utf8'), before);
  retained.protectedInputs.admin.credential.passEntry = 'other/admin';
  put(values, JSON.stringify(retained));
  assert.notEqual(execute().status, 0);
  assert.deepEqual(readInventory(), retained);
});

test('new secret custody refuses native overwrite, verifies decryption and retrieves exact bytes', t => {
  const { path, store, env } = passFixture(t);
  const work = join(path, 'installation');
  const values = join(work, 'installation.yaml');
  const file = join(work, 'protected/password');
  put(values, JSON.stringify({ credentials: { passStore: 'store' },
    protectedInputs: { chosen: { credential: { passEntry: 'explicit/secret' },
      destination: { file: 'protected/password' } } } }));
  const bin = join(path, 'bin');
  put(join(bin, 'openssl'), '#!/bin/bash\nif [ -n "${BAD_RANDOM:-}" ]; then printf "%s" "$BAD_RANDOM"; else printf "%064d\\n" 7; fi\nexit "${FAIL_GENERATOR:-0}"\n');
  put(join(bin, 'pass'), `#!/bin/bash
if [ "$1" = insert ]; then
  # Deliberately overwrites if called, like native pass with non-TTY stdin.
  mkdir -p "$PASSWORD_STORE_DIR/$(dirname "$3")"
  cat > "$PASSWORD_STORE_DIR/$3.gpg"
  exit "\${FAIL_INSERT:-0}"
fi
[ "$1" = show ] || exit 2
if [ -n "\${MISMATCH:-}" ]; then printf 'wrong retained bytes'; else cat "$PASSWORD_STORE_DIR/$2.gpg"; fi
exit "\${FAIL_DECRYPT:-0}"
`);
  run('chmod 700 "$BIN/openssl" "$BIN/pass"', { BIN: bin });
  const selected = { ...env, WORK_DIR: work, VALUES: values, INPUT_ID: 'chosen' };
  const generate = blocks('Generate a genuinely new secret')[0];
  const created = run(generate, selected);
  success(created);
  assert.equal(created.stdout, '');
  const bytes = readFileSync(join(store, 'explicit/secret.gpg'));
  assert.equal(bytes.length, 64);
  assert.match(bytes.toString(), /^[0-9a-f]{64}$/);
  assert.notEqual(run(generate, selected).status, 0);
  assert.deepEqual(readFileSync(join(store, 'explicit/secret.gpg')), bytes);
  const retrieve = blocks('Retrieve protected inputs')[3];
  success(run(retrieve, { ...selected, ENTRY: 'explicit/secret', FILE: file }));
  assert.deepEqual(readFileSync(file), bytes);
  assert.equal(statSync(file).mode & 0o777, 0o600);
  rmSync(join(store, 'explicit/secret.gpg'));
  assert.notEqual(run(generate, { ...selected, FAIL_GENERATOR: '1' }).status, 0);
  assert.equal(existsSync(join(store, 'explicit/secret.gpg')), false, 'failed producer never calls pass');
  for (const bad of ['short', 'f'.repeat(63), 'g'.repeat(64), `${'f'.repeat(64)}extra`]) {
    assert.notEqual(run(generate, { ...selected, BAD_RANDOM: bad }).status, 0);
    assert.equal(existsSync(join(store, 'explicit/secret.gpg')), false, 'malformed producer output never reaches pass');
  }
  assert.notEqual(run(generate, { ...selected, FAIL_INSERT: '1' }).status, 0);
  rmSync(join(store, 'explicit/secret.gpg'));
  const failed = run(generate, { ...selected, FAIL_DECRYPT: '1' });
  assert.notEqual(failed.status, 0);
  assert.equal(failed.stdout, '');
  rmSync(join(store, 'explicit/secret.gpg'));
  assert.notEqual(run(generate, { ...selected, MISMATCH: '1' }).status, 0);
  rmSync(join(store, 'explicit/secret.gpg'));
  symlinkSync(join(path, 'absent'), join(store, 'explicit/secret.gpg'));
  assert.notEqual(run(generate, selected).status, 0);
  assert.notEqual(run(generate, { ...selected, PASSWORD_STORE_DIR: path }).status, 0);
});

test('native secret formats encode exactly 32 bytes and never export generated values', t => {
  const { path, store, env } = passFixture(t);
  const work = join(path, 'installation');
  const values = join(work, 'installation.yaml');
  put(values, JSON.stringify({ credentials: { passStore: 'store' },
    protectedInputs: { chosen: { credential: { passEntry: 'chosen' } } } }));
  const selected = { ...env, WORK_DIR: work, VALUES: values, INPUT_ID: 'chosen',
    NEW_SECRET: 'inherited export must be removed' };
  const pass = join(path, 'bin/pass');
  put(pass, readFileSync(pass, 'utf8').replace('#!/bin/bash',
    '#!/bin/bash\n[ "${NEW_SECRET+x}" != x ] || exit 91'));
  const script = blocks('Generate a genuinely new secret')[0];
  for (const format of ['hex', 'base64url']) {
    const result = run(script, { ...selected, SECRET_FORMAT: format });
    success(result);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr, '');
    const encoded = readFileSync(join(store, 'chosen.gpg'), 'utf8');
    assert.match(encoded, format === 'hex' ? /^[0-9a-f]{64}$/ : /^[A-Za-z0-9_-]{43}$/);
    assert.equal(Buffer.from(encoded, format).length, 32);
    assert.equal(existsSync(join(work, 'protected')), false, 'no plaintext staging');
    rmSync(join(store, 'chosen.gpg'));
  }
  assert.notEqual(run(script, { ...selected, SECRET_FORMAT: 'unsupported' }).status, 0);
  assert.equal(existsSync(join(store, 'chosen.gpg')), false);
  put(join(path, 'bin/openssl'), '#!/bin/bash\nprintf "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=\\n"\nexit "${FAIL_GENERATOR:-0}"\n');
  success(run('chmod 700 "$BIN/openssl"', { BIN: join(path, 'bin') }));
  assert.notEqual(run(script, { ...selected, SECRET_FORMAT: 'base64url', FAIL_GENERATOR: '1' }).status, 0);
  assert.equal(existsSync(join(store, 'chosen.gpg')), false, 'pipeline propagates failed random generation');
});

test('supplied secret custody compares exact bytes without exporting, staging or replacing values', t => {
  const { path, store, env } = passFixture(t);
  const work = join(path, 'installation');
  const values = join(work, 'installation.yaml');
  put(values, JSON.stringify({ credentials: { passStore: 'store' },
    protectedInputs: { supplied: { credential: { passEntry: 'provider/client' } } } }));
  const pass = join(path, 'bin/pass');
  put(pass, readFileSync(pass, 'utf8').replace('#!/bin/bash', `#!/bin/bash
[ "\${INPUT_VALUE+x}" != x ] || exit 91
for arg in "$@"; do [[ "$arg" != *"provider actual"* ]] || exit 92; done
if [ "$1" = insert ] && [ -n "\${FAIL_INSERT:-}" ]; then exit 1; fi`));
  const selected = { ...env, WORK_DIR: work, VALUES: values, INPUT_ID: 'supplied',
    INPUT_VALUE: 'inherited export must be removed' };
  const body = blocks('Retain a supplied secret')[0];
  const script = `set +x\nunset INPUT_VALUE\nINPUT_VALUE='provider actual $bytes with spaces'\n${body}\ntest "\${INPUT_VALUE+x}" != x`;
  const result = run(script, selected);
  success(result);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr, '');
  const encrypted = join(store, 'provider/client.gpg');
  const retained = readFileSync(encrypted);
  assert.equal(retained.toString(), 'provider actual $bytes with spaces');
  success(run(script, selected));
  assert.notEqual(run(script.replace("INPUT_VALUE='provider actual $bytes with spaces'", "INPUT_VALUE=different"), selected).status, 0);
  assert.deepEqual(readFileSync(encrypted), retained);
  assert.notEqual(run(script, { ...selected, FAIL_ENTRY: 'provider/client' }).status, 0);
  assert.deepEqual(readFileSync(encrypted), retained);
  assert.equal(existsSync(join(work, 'protected')), false);
  rmSync(encrypted);
  assert.notEqual(run(script, { ...selected, FAIL_INSERT: '1' }).status, 0);
  assert.equal(existsSync(encrypted), false);
  assert.notEqual(run(script, { ...selected, FAIL_ENTRY: 'provider/client' }).status, 0);
  assert.deepEqual(readFileSync(encrypted), retained, 'failed readback leaves acquired custody intact for diagnosis');
  rmSync(encrypted);
  symlinkSync(join(path, 'absent'), encrypted);
  assert.notEqual(run(script, selected).status, 0);
});

test('supplied input import keeps exact bytes and refuses differing custody or failed decryption', t => {
  const { path, store, env } = passFixture(t);
  const work = join(path, 'installation');
  const values = join(work, 'installation.yaml');
  const file = join(work, 'supplied/password');
  put(file, 'externally supplied bytes without newline');
  put(values, JSON.stringify({ credentials: { passStore: 'store' },
    protectedInputs: { supplied: { credential: { passEntry: 'external/chosen' },
      destination: { file: 'supplied/password' } } } }));
  const selected = { ...env, VALUES: values, WORK_DIR: work, INPUT_ID: 'supplied' };
  const script = blocks('Import an existing protected file')[0];
  const first = run(script, selected);
  success(first);
  assert.equal(first.stdout, '');
  const encrypted = join(store, 'external/chosen.gpg');
  assert.deepEqual(readFileSync(encrypted), readFileSync(file));
  success(run(script, selected));
  const before = readFileSync(encrypted);
  put(file, 'different externally supplied value');
  assert.notEqual(run(script, selected).status, 0);
  assert.deepEqual(readFileSync(encrypted), before);
  put(file, before);
  assert.notEqual(run(script, { ...selected, FAIL_ENTRY: 'external/chosen' }).status, 0);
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
  const reused = run(script, selected);
  success(reused);
  assert.equal(reused.stdout, '', 'matching working copy is verified and reused silently');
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

test('complete-set retrieval verifies existing repository inputs and reconstructs only absent inputs', t => {
  const { path, store, env } = passFixture(t);
  const work = join(path, 'installation');
  const values = join(work, 'installation.yaml');
  const protectedInputs = {};
  const names = ['alpha-password', 'alpha-rest-password', 'beta-password', 'beta-rest-password'];
  for (const name of names) {
    protectedInputs[name] = { owner: { kind: 'service', id: 'backup' }, purpose: name,
      credential: { passEntry: `explicit/${name}` }, destination: { file: `protected/${name}` } };
    put(join(store, `explicit/${name}.gpg`), `retained-${name}`);
    if (name.startsWith('alpha-')) put(join(work, `protected/${name}`), `retained-${name}`);
  }
  put(values, JSON.stringify({ credentials: { passStore: 'store' }, protectedInputs }));
  const complete = snippet('Retrieve protected inputs', 'declare -p REQUIRED_INPUTS');
  const resolveSource = blocks('Retrieve protected inputs')[2];
  const retrieve = blocks('Retrieve protected inputs')[3];
  const script = `REQUIRED_INPUTS=(${names.join(' ')})\n${complete}\nfor INPUT in "\${REQUIRED_INPUTS[@]}"; do\n${resolveSource}\n${retrieve}\ndone`;
  const selected = { ...env, VALUES: values, WORK_DIR: work };
  const result = run(script, selected);
  success(result);
  assert.equal(result.stdout, '');
  for (const name of names) assert.equal(readFileSync(join(work, `protected/${name}`), 'utf8'), `retained-${name}`);
  success(run(script, selected), 'a resumed operation reuses the whole verified set');
  put(join(work, 'protected/alpha-rest-password'), 'unapproved replacement');
  assert.notEqual(run(script, selected).status, 0, 'differing existing credentials block use');
});

test('Restic bindings validate through creation, destination replacement and subsequent transport rotation', t => {
  const { path, store, env } = passFixture(t);
  const work = join(path, 'installation');
  const values = join(work, 'installation.yaml');
  const source = join(work, 'clusters/first/applications/backup');
  const target = join(work, 'clusters/second/applications/backup/deployments/replacement');
  mkdirSync(source, { recursive: true });
  mkdirSync(target, { recursive: true });
  put(values, JSON.stringify({ schemaVersion: 1, customer: 'acme', installation: 'production',
    credentials: { passStore: 'store' }, services: { backup: { repositories: [{ name: 'alpha' }] }, app: {} } }));
  const restic = readFileSync(join(root, '..', 'bartl-restic/README.md'), 'utf8');
  const packageBlock = (heading, marker) => {
    const text = restic.split(`### ${heading}\n`)[1]?.split('\n### ')[0];
    const matches = [...(text ?? '').matchAll(/```bash\n([\s\S]*?)```/g)].map(m => m[1]).filter(s => s.includes(marker));
    assert.equal(matches.length, 1, `${heading}: one executable block containing ${marker}`);
    return matches[0];
  };
  const select = packageBlock('Prepare repository inputs', 'INPUT_ID=');
  const bind = blocks('Retain a protected input')[1];
  const selected = { ...env, WORK_DIR: work, VALUES: values, INSTANCE: 'backup', REPOSITORY: 'alpha', INSTALL_DIR: source };
  for (const key of ['password', 'restPassword']) {
    success(run(`${select}\nINPUT_ENTRY="explicit/$INPUT_SUFFIX"\n${bind}`, { ...selected, INPUT_KEY: key }));
  }
  const readRecord = () => {
    const result = run('yq -o=json \'.\' "$VALUES"', { VALUES: values });
    success(result);
    return JSON.parse(result.stdout);
  };
  const validate = () => assert.deepEqual(validateInstallation(readRecord()), { valid: true, errors: [] });
  validate();
  let record = readRecord();
  assert.deepEqual(Object.keys(record.protectedInputs).sort(), ['backup-alpha-password', 'backup-alpha-rest-password']);
  const transport = record.protectedInputs['backup-alpha-rest-password'];
  assert.ok(transport.destination.file.endsWith('/restPassword'), 'native filename keeps its required case');
  transport.consumers = [{ kind: 'service', id: 'app' }];
  put(values, JSON.stringify(record));
  const before = structuredClone(record.protectedInputs);
  const rebind = packageBlock('Retarget retained input destinations', 'INPUT_DESTINATION=');
  success(run(rebind, { ...selected, INSTALL_DIR: target }));
  validate();
  record = readRecord();
  for (const [id, input] of Object.entries(record.protectedInputs)) {
    assert.deepEqual({ ...input, destination: before[id].destination }, before[id], 'rebind preserves encrypted source, owner and consumers');
    assert.ok(input.destination.file.startsWith(`${target.slice(work.length + 1)}/`));
  }
  const rotate = packageBlock('Change a transport password', 'PREVIOUS_ENTRY=');
  success(spawnSync('bash', ['-c', `${select}\n${rotate}\n${bind}`], {
    env: { ...process.env, ...selected, INSTALL_DIR: target, INPUT_KEY: 'restPassword' },
    encoding: 'utf8', input: 'explicit/rotated-transport\n',
  }));
  validate();
  record = readRecord();
  assert.equal(record.protectedInputs['backup-alpha-rest-password'].credential.passEntry, 'explicit/rotated-transport');
  assert.deepEqual(record.protectedInputs['backup-alpha-rest-password'].consumers, transport.consumers);
  assert.equal(record.protectedInputs['backup-alpha-password'].credential.passEntry, 'explicit/password');
  assert.equal(readdirSync(store).length, 0, 'selection, replacement rebinding and rotation reference changes never generate credentials');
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
  const complete = snippet('Retrieve protected inputs', 'declare -p REQUIRED_INPUTS');
  const script = `REQUIRED_INPUTS=(keycloak-admin-username keycloak-admin-password)\n${complete}`;
  for (const protectedInputs of [{}, { 'keycloak-admin-username': inputs['keycloak-admin-username'] }, inputs]) {
    put(values, JSON.stringify({ protectedInputs }));
    const result = run(script, selected);
    assert.equal(result.status === 0, protectedInputs === inputs, result.stderr);
    assert.equal(result.stdout, '');
    assert.deepEqual(readdirSync(store), [], 'completeness does not enumerate/decrypt store content');
  }
  assert.notEqual(run(`unset REQUIRED_INPUTS\n${complete}`, selected).status, 0);
  assert.notEqual(run(`REQUIRED_INPUTS=()\n${complete}`, selected).status, 0);
  const find = snippet('Retrieve protected inputs', 'to_entries[]');
  const candidates = run(find, { ...selected, INSTANCE: 'keycloak' });
  success(candidates);
  assert.deepEqual(candidates.stdout.trim().split('\n').sort(), Object.keys(inputs).sort());
  const source = blocks('Retrieve protected inputs')[2];
  put(values, JSON.stringify({ credentials: { passStore: 'store' }, protectedInputs: inputs }));
  assert.notEqual(run(`unset INPUT\n${source}`, selected).status, 0);
  selected.INPUT = 'keycloak-admin-password';
  const resolved = run(`set -e\n${source}\nprintf '%s|%s' "$ENTRY" "$FILE"`, selected);
  success(resolved);
  assert.equal(resolved.stdout, `admin/password|${work}/protected/password`);
  const symlinkParent = join(work, 'protected');
  symlinkSync(join(path, 'outside'), symlinkParent);
  assert.notEqual(run(source, selected).status, 0, 'parent symlinks are refused without relying on errexit');
  rmSync(symlinkParent);
  const knownHosts = join(work, 'known_hosts');
  put(knownHosts, 'preserved native host trust\n');
  for (const file of ['known_hosts', 'KNOWN_HOSTS/child', 'ssh.config', 'SSH.CONFIG/child']) {
    const unsafe = structuredClone(inputs);
    unsafe['keycloak-admin-password'].destination.file = file;
    put(values, JSON.stringify({ credentials: { passStore: 'store' }, protectedInputs: unsafe }));
    assert.notEqual(run(source, selected).status, 0, `${file}: native SSH destinations are not decrypted outputs`);
    assert.equal(readFileSync(knownHosts, 'utf8'), 'preserved native host trust\n');
    assert.deepEqual(readdirSync(store), [], 'reserved destinations fail before credential retrieval');
  }
  inputs['keycloak-admin-password'].credential = {};
  put(values, JSON.stringify({ credentials: { passStore: 'store' }, protectedInputs: inputs }));
  assert.notEqual(run(source, selected).status, 0, 'missing pass references stop the block itself');
  rmSync(values);
  assert.notEqual(run(`set -e\n${source}`, selected).status, 0);
});

test('environment retrieval uses only the requested binding and never displays the value', t => {
  const { path, store, env } = passFixture(t);
  const work = join(path, 'installation');
  const selected = { ...env, VALUES: join(work, 'installation.yaml'), WORK_DIR: work, INPUT: 'chosen' };
  put(selected.VALUES, JSON.stringify({
    credentials: { passStore: 'store' },
    protectedInputs: { chosen: { credential: { passEntry: 'example' }, destination: { environment: 'FIXTURE_VALUE' } } },
  }));
  put(join(store, 'example.gpg'), 'synthetic input');
  const load = snippet('Retrieve protected inputs', 'destination.environment');
  const result = run(`${load}\ntest "$FIXTURE_VALUE" = 'synthetic input'`, selected);
  success(result);
  assert.equal(result.stdout, '');
  for (const change of [{ INPUT: '' }, { INPUT: 'unknown' }, { FAIL_ENTRY: 'example' }]) {
    const refused = run(load, { ...selected, ...change });
    assert.notEqual(refused.status, 0);
    assert.doesNotMatch(refused.stdout + refused.stderr, /synthetic/);
  }
});

test('documented SSH adapter preserves native selection, overrides and offline Git precedence', t => {
  const path = temporary(t);
  const home = join(path, 'operator home');
  const nativeBin = join(path, 'native bin');
  const userConfig = join(path, 'user config');
  const userDefaults = join(path, 'user defaults');
  const observed = join(path, 'effective');
  const argumentsFile = join(path, 'arguments');
  const nativeSSH = run('type -P ssh').stdout.trim();
  // User Include roots vary across native builds (passwd or HOME). Both paths
  // reference only this controlled fixture, never the operator's real config.
  mkdirSync(join(home, '.ssh'), { recursive: true });
  const fallbacks = blocks('Native installation SSH', 'sshconfig');
  assert.equal(fallbacks.length, 1, 'one complete documented global alias fallback');
  put(userConfig, `${fallbacks[0]}Include "${relative(join(homedir(), '.ssh'), userDefaults)}" "${relative(join(home, '.ssh'), userDefaults)}"\n`);
  put(userDefaults, 'Host *\n    ConnectTimeout 19\n    ServerAliveInterval 37\n    User common-user\n    ProxyCommand /usr/bin/false\n');
  put(join(nativeBin, 'ssh'), `#!/bin/bash
printf '%s\\n' "$@" > "$ARGUMENTS_FILE"
"$REAL_SSH" -G -F "$USER_CONFIG" "$@" > "$OBSERVED"
status=$?
cat "$OBSERVED"
if [ "\${PROBE_GIT:-}" = 1 ]; then exit 1; fi
exit "$status"
`);
  success(spawnSync('chmod', ['+x', join(nativeBin, 'ssh')], { encoding: 'utf8' }));
  const env = { ...process.env, HOME: home, PATH: `${nativeBin}:${process.env.PATH}`,
    REAL_SSH: nativeSSH, USER_CONFIG: userConfig, OBSERVED: observed, ARGUMENTS_FILE: argumentsFile,
    GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null', GIT_SSH_VARIANT: 'ssh' };
  for (const key of ['BARTL_SSH_CONFIG', 'GIT_SSH', 'GIT_SSH_COMMAND', 'GIT_CONFIG_COUNT']) delete env[key];
  const install = snippet('Native installation SSH', 'native_ssh=$(type -P ssh)');
  success(run(install, env));
  const adapter = join(home, '.local/bin/ssh');
  const body = readFileSync(adapter, 'utf8');
  assert.match(body, /^#!\/usr\/bin\/env bash\nif \[ -n "\$\{BARTL_SSH_CONFIG:-\}" \]; then\n  exec .+ -F "\$BARTL_SSH_CONFIG" "\$@"\nelse\n  exec .+ "\$@"\nfi\n$/);
  env.PATH = `${dirname(adapter)}:${env.PATH}`;
  assert.notEqual(run(install, env).status, 0, 'reinstallation cannot capture the adapter');
  assert.equal(readFileSync(adapter, 'utf8'), body);
  const secondHome = join(path, 'second home');
  assert.notEqual(run(install, { ...env, HOME: secondHome }).status, 0,
    'an adapter found on PATH is not a native executable');
  assert.equal(existsSync(join(secondHome, '.local/bin/ssh')), false);
  const projection = (directory, address) => {
    const config = join(directory, 'ssh.config');
    put(config, `Host c1n1
    HostName ${address}
    User debian
    ProxyCommand none
Match originalhost c*n* exec "printf '%%s' '%n' | grep -Eq '^c[0-9]+n[0-9]+$'"
    HostName installation-alias-unavailable.invalid
    ProxyCommand /usr/bin/false
Host *
    StrictHostKeyChecking accept-new
    UserKnownHostsFile "${directory}/known_hosts"
Match all
Include "${userConfig}"
`);
    return config;
  };
  const first = projection(join(path, 'installation one'), '192.0.2.10');
  const second = projection(join(path, 'installation two'), '192.0.2.20');
  const effective = (selected, host = 'c1n1', options = []) => {
    const active = { ...env };
    if (selected !== undefined) active.BARTL_SSH_CONFIG = selected;
    const result = spawnSync(adapter, [...options, host], { env: active, encoding: 'utf8' });
    success(result);
    return result.stdout;
  };
  const selected = effective(first);
  assert.match(selected, /^hostname 192\.0\.2\.10$/m);
  assert.match(selected, /^user debian$/m);
  assert.match(selected, /^stricthostkeychecking accept-new$/m);
  assert.ok(selected.includes(`userknownhostsfile ${dirname(first)}/known_hosts`));
  assert.match(selected, /^identitiesonly no$/m);
  assert.match(selected, /^connecttimeout 19$/m, 'relative user Include still supplies common defaults');
  assert.match(selected, /^serveraliveinterval 37$/m, 'Match all permits user defaults after alias blocks');
  assert.doesNotMatch(readFileSync(first, 'utf8'), /IdentityFile|IdentitiesOnly|HostKeyAlgorithms|BatchMode/);
  const denied = effective(first, 'c2n3');
  assert.match(denied, /^hostname installation-alias-unavailable\.invalid$/m);
  assert.match(denied, /^proxycommand \/usr\/bin\/false$/m);
  assert.doesNotMatch(selected, /^proxycommand \/usr\/bin\/false$/m);
  const rejected = spawnSync(nativeSSH, ['-F', first, '-o', 'BatchMode=yes', 'c2n3'], {
    env, encoding: 'utf8', timeout: 5000 });
  assert.notEqual(rejected.status, 0, 'reserved aliases cannot connect');
  assert.equal(rejected.error, undefined, 'deny is immediate, not a network timeout');
  assert.match(effective(second), /^hostname 192\.0\.2\.20$/m);
  assert.match(effective(first, 'git.example.invalid'), /^hostname git\.example\.invalid$/m);
  assert.match(effective('', 'ordinary.example'), /^hostname ordinary\.example$/m);
  assert.deepEqual(readFileSync(argumentsFile, 'utf8').trim().split('\n'), ['ordinary.example'],
    'empty selection passes arguments unchanged');
  assert.ok(!effective('', 'ordinary.example').includes(`${dirname(first)}/known_hosts`));
  const unselected = spawnSync(adapter, ['ordinary.example'], { env, encoding: 'utf8' });
  success(unselected);
  assert.match(unselected.stdout, /^hostname ordinary\.example$/m, 'unset selection also runs native SSH unchanged');
  for (const selection of ['', undefined]) {
    const unavailable = effective(selection, 'c1n1');
    assert.match(unavailable, /^hostname installation-alias-unavailable\.invalid$/m,
      'documented user fallback rejects reserved aliases with empty or unset selection');
    assert.match(unavailable, /^proxycommand \/usr\/bin\/false$/m);
    assert.ok(!unavailable.includes(`${dirname(first)}/known_hosts`));
    const ordinary = spawnSync(nativeSSH, ['-G', '-F', userConfig, 'ordinary.example'], { env, encoding: 'utf8' });
    success(ordinary);
    assert.equal(effective(selection, 'ordinary.example'), ordinary.stdout,
      'ordinary hosts retain identical native user defaults without selection');
  }
  const missing = join(path, 'missing config');
  const failure = spawnSync(adapter, ['c1n1'], { env: { ...env, BARTL_SSH_CONFIG: missing }, encoding: 'utf8' });
  assert.notEqual(failure.status, 0, 'missing selected config does not fall back');
  assert.ok(failure.stderr.includes(missing));
  for (const selection of [first, missing]) {
    assert.match(effective(selection, 'c1n1', ['-F', second]), /^hostname 192\.0\.2\.20$/m,
      'last explicit -F wins, even when the initially selected file is missing');
  }
  assert.match(effective(first, 'c1n1', ['-o', 'User=explicit']), /^user explicit$/m);
  // Git starts its own executable through PATH, never an interactive function.
  const gitEnv = { ...env, PROBE_GIT: '1', BARTL_SSH_CONFIG: first };
  const probe = (settings, extra = {}) => {
    rmSync(observed, { force: true });
    const result = spawnSync('git', [...settings, 'ls-remote', 'ssh://git@git.example.invalid/reference.git'],
      { cwd: path, env: { ...gitEnv, ...extra }, encoding: 'utf8' });
    assert.notEqual(result.status, 0, 'configuration-only probe never contacts a server');
    const output = readFileSync(observed, 'utf8');
    assert.ok(output, result.stderr);
    return output;
  };
  assert.ok(probe([]).includes(`userknownhostsfile ${dirname(first)}/known_hosts`));
  assert.ok(probe([], { BARTL_SSH_CONFIG: second }).includes(`userknownhostsfile ${dirname(second)}/known_hosts`));
  assert.doesNotMatch(probe([], { BARTL_SSH_CONFIG: '' }), /stricthostkeychecking accept-new/);
  const explicitSSH = join(path, 'explicit ssh');
  put(explicitSSH, '#!/bin/bash\n"$REAL_SSH" -G -F "$USER_CONFIG" -o User=git-ssh "$@" > "$OBSERVED"\nexit 1\n');
  success(spawnSync('chmod', ['+x', explicitSSH], { encoding: 'utf8' }));
  assert.match(probe([], { GIT_SSH: explicitSSH }), /^user git-ssh$/m, 'GIT_SSH bypasses the PATH adapter');
  const core = 'ssh -o User=core-command';
  assert.match(probe(['-c', `core.sshCommand=${core}`], { GIT_SSH: explicitSSH }), /^user core-command$/m,
    'core.sshCommand outranks GIT_SSH and still resolves ssh on PATH');
  assert.match(probe(['-c', `core.sshCommand=${core}`], {
    GIT_SSH: explicitSSH, GIT_SSH_COMMAND: 'ssh -o User=environment-command',
  }), /^user environment-command$/m, 'GIT_SSH_COMMAND outranks core.sshCommand');
  assert.ok(probe(['-c', `core.sshCommand=ssh -F "${second}"`], { BARTL_SSH_CONFIG: missing })
    .includes(`userknownhostsfile ${dirname(second)}/known_hosts`), 'explicit Git -F also overrides a missing selection');
});

test('Forgejo reference bootstraps selected installation SSH trust before batch checks without key exports', t => {
  const verification = readFileSync(join(root, 'records/reference-installation/verification.md'), 'utf8');
  assert.match(verification, /\[Operator manual's prepared SSH policy\]\(\.\.\/\.\.\/docs\/operator-manual\.md#native-installation-ssh\)/);
  assert.match(verification, /selected installation-root SSH configuration stores trust in `\$WORK_DIR\/known_hosts`/);
  assert.doesNotMatch(verification, /global TOFU|normal `~\/\.ssh\/known_hosts`/);
  assert.match(verification, /accept the first presented host key/);
  assert.doesNotMatch(verification, /cat \/data\/data\/ssh\/forgejo\.ed25519\.pub|authenticated cluster observation/);
  assert.doesNotMatch(verification, /UserKnownHostsFile|forgejo-host-key\.pub|host-key\.pub|> known_hosts/);
  assert.doesNotMatch(verification, /^\s*(?:export|cp)\b[^\n]*known_hosts/m);
  assert.match(verification, /BatchMode=yes -o StrictHostKeyChecking=yes/);
  const bootstrap = verification.match(/env -u GIT_SSH_COMMAND git -c core\.sshCommand=.*\\\n  ls-remote .*$/m)?.[0];
  assert.ok(bootstrap);
  const path = temporary(t);
  put(join(path, 'git'), '#!/bin/bash\n[ -z "${GIT_SSH_COMMAND+x}" ] || exit 1\nprintf "%s\\n" "$@"\n');
  success(spawnSync('chmod', ['+x', join(path, 'git')], { encoding: 'utf8' }));
  const result = run(bootstrap, {
    PATH: `${path}:${process.env.PATH}`, CLIENT: '/synthetic/client', FORGEJO_HOST: 'web.example',
    FORGEJO_SSH_HOST: 'git.example', FORGEJO_SSH_PORT: '2244', FORGEJO_OWNER: 'operator-z9',
    GIT_SSH_COMMAND: 'ssh -o BatchMode=yes',
  });
  success(result);
  assert.match(result.stdout, /BatchMode=no -o StrictHostKeyChecking=ask/);
  assert.match(result.stdout, /ls-remote\nssh:\/\/git@git\.example:2244\/operator-z9\/reference\.git/);
});

test('new-key setup imports and certifies only the selected recipient in the prepared keyring', t => {
  const path = temporary(t), trace = join(path, 'gpg-calls');
  const key = join(path, 'new recipient.asc');
  put(key, 'synthetic public-key fixture');
  const recipient = 'A'.repeat(40), signer = 'B'.repeat(40);
  const importKey = snippet('Select the operating identity', 'gpg --import');
  const certifyKey = snippet('Select the operating identity', '--quick-lsign-key');
  const result = run(`set -euo pipefail
gpg() { printf '%s\\0' "$@" >> "$GPG_TEST_CALLS"; printf '\\n' >> "$GPG_TEST_CALLS"; }
${importKey}
{
${certifyKey}
} <<< "$TEST_SIGNER"`, {
    GNUPGHOME: join(path, 'unused-keyring'), GPG_TEST_CALLS: trace,
    RECIPIENT_PUBLIC_KEY_FILE: key, RECIPIENT_FINGERPRINT: recipient, TEST_SIGNER: signer,
  });
  success(result);
  const calls = readFileSync(trace, 'utf8').trimEnd().split('\n').map(line => line.split('\0').filter(Boolean));
  assert.deepEqual(calls, [
    ['--import', key], ['--fingerprint', recipient],
    ['--list-secret-keys', '--keyid-format', 'long'],
    ['--local-user', signer, '--quick-lsign-key', recipient],
  ]);
  assert.equal(existsSync(join(path, 'unused-keyring')), false, 'no real keyring is used by this fixture');
  for (const heading of ['Daily operation', 'Add a service', "Change an operator's access"]) {
    for (const script of blocks(heading)) assert.doesNotMatch(script, /--quick-lsign-key|--fingerprint|--list-secret-keys/);
  }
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
  const script = snippet("Change an operator's access", 'RECIPIENTS=(');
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
  const script = snippet('Remote operational checkout', 'git clone');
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
  const work = join(path, 'local/installation');
  const store = join(path, 'local/retained-secrets');
  const permanent = snippet('Local operational checkout', 'git clone');
  const expected = run('git -C "$SOURCE" rev-parse HEAD', { SOURCE: installationSource }).stdout.trim();
  const copied = { ...selected, ...env, WORK_DIR: work, PASSWORD_STORE_DIR: store,
    EXPECTED_INSTALLATION_REVISION: expected, EXPECTED_SECRETS_REVISION: expected,
    APPROVED_RECIPIENTS_FILE: join(secretsSource, '.gpg-id'), ENTRY: 'required/credential' };
  const sourceRefs = snippet('Retrieve local repositories', 'EXPECTED_INSTALLATION_REVISION=');
  success(run(`${sourceRefs}\n${permanent}\n${snippet('Verify the operational checkout', 'EXPECTED_INSTALLATION_REVISION')}`, copied));
  assert.notEqual(run(sourceRefs, { ...copied, SECRETS_BRANCH: 'missing' }).status, 0,
    'source expectations must resolve the explicit branches before retrieval');
  const decrypt = snippet('Verify the operational checkout', 'pass show');
  const decrypted = run(decrypt, copied);
  success(decrypted);
  assert.equal(decrypted.stdout, '');
  const failed = run(decrypt, { ...copied, FAIL_ENTRY: 'required/credential' });
  assert.notEqual(failed.status, 0);
  assert.equal(failed.stdout, '');
  for (const cwd of [work, join(path, 'local/retained-secrets')]) {
    assert.equal(readFileSync(join(cwd, 'installation.yaml'), 'utf8'), inventory);
    assert.equal(spawnSync('git', ['remote'], { cwd, encoding: 'utf8' }).stdout, '');
  }
  assert.notEqual(run(permanent, { ...selected, WORK_DIR: work }).status, 0);
  // Missing branches preserve the successful installation copy and both sources.
  const failedWork = join(path, 'failed/installation');
  assert.notEqual(run(permanent, { ...selected, WORK_DIR: failedWork, SECRETS_BRANCH: 'missing' }).status, 0);
  assert.equal(readFileSync(join(failedWork, 'installation.yaml'), 'utf8'), inventory);
  for (const source of [installationSource, secretsSource]) {
    assert.equal(readFileSync(join(source, 'installation.yaml'), 'utf8'), inventory);
    assert.equal(run('git -C "$SOURCE" rev-parse HEAD', { SOURCE: source }).stdout.trim(), expected);
  }
});

test('selected remote retrieval refuses missing, mismatched and unavailable locations', t => {
  const path = temporary(t);
  const { remote } = repositoryFixture(path);
  const script = snippet('Remote operational checkout', 'git clone');
  let attempt = 0;
  const selected = { INSTALLATION_REMOTE: remote, INSTALLATION_BRANCH: 'handover' };
  const retrieve = overrides => run(script, {
    ...selected, ...overrides, WORK_DIR: join(path, `attempt-${attempt++}/installation`),
  });
  // Inventory names the original remote: even an equivalent copied repository is not that selection.
  const alternate = join(path, 'alternate.git');
  success(spawnSync('git', ['clone', '--bare', '--quiet', remote, alternate], { encoding: 'utf8' }));
  assert.notEqual(retrieve({ INSTALLATION_REMOTE: alternate }).status, 0);
  assert.notEqual(retrieve({ INSTALLATION_BRANCH: 'missing' }).status, 0);
  assert.notEqual(retrieve({ INSTALLATION_REMOTE: join(path, 'unavailable.git') }).status, 0);
  const local = join(path, 'local-only');
  mkdirSync(local);
  const noLocations = repositoryFixture(local, false);
  assert.notEqual(retrieve({ INSTALLATION_REMOTE: noLocations.remote }).status, 0);
  const unavailable = join(path, 'unavailable-secrets');
  mkdirSync(unavailable);
  const broken = repositoryFixture(unavailable, true, { url: join(path, 'missing-secrets.git'), branch: 'handover' });
  assert.notEqual(retrieve({ INSTALLATION_REMOTE: broken.remote }).status, 0);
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

test('supplied access refuses symlink destinations and in-root traversal before writes', t => {
  const path = temporary(t);
  const initialize = snippet('Register a supplied cluster', 'export CUSTOMER_ID=');
  const register = snippet('Register a supplied cluster', 'SUPPLIED_PUBLIC=$(kubectl');
  const loader = snippet('Prepare supplied native access', 'cp "$BASE_REPO/installation.envrc"');
  const prepare = snippet('Prepare supplied native access', 'SOURCE_CONTEXT=');
  const record = JSON.stringify({ clusters: { target: { kubeconfig: { context: 'selected' } } } });
  const base = join(path, 'base-recipe');
  put(join(base, 'installation.envrc'), '# reviewed fixture loader\n');
  let index = 0;
  for (const [script, relative] of [
    [initialize, 'installation.yaml'], [register, 'installation.yaml'],
    [loader, '.envrc'], [prepare, 'clusters/target/.envrc'],
    [prepare, 'clusters/target/base/kubeconfig'],
    [prepare, 'clusters'], [prepare, 'clusters/target'], [prepare, 'clusters/target/base'],
    [initialize, '.'], [register, '.'], [loader, '.'], [prepare, '.'],
  ]) {
    for (const dangling of [false, true]) {
      const fixture = join(path, String(index++)), work = join(fixture, 'installation');
      const outside = join(fixture, 'outside'), link = join(work, relative);
      mkdirSync(work, { recursive: true });
      put(join(work, 'installation.yaml'), record);
      const directory = ['.', 'clusters', 'clusters/target', 'clusters/target/base'].includes(relative);
      if (!dangling) {
        if (directory) {
          put(join(outside, 'marker'), 'preserve');
          if (relative === '.') put(join(outside, 'installation.yaml'), record);
        } else put(outside, record);
      }
      if (relative === 'installation.yaml' || relative === '.') rmSync(link, { recursive: true });
      mkdirSync(dirname(link), { recursive: true });
      symlinkSync(outside, link);
      const calls = join(fixture, 'calls');
      const result = run(`kubectl() { printf called >> "$CALLS"; return 99; }\n${script}`, {
        WORK_DIR: work, VALUES: join(work, 'installation.yaml'), TARGET_CLUSTER: 'target',
        BASE_REPO: base, SUPPLIED_KUBECONFIG: '/unused', CALLS: calls,
      });
      assert.notEqual(result.status, 0, `${relative}, dangling=${dangling}`);
      assert.ok(lstatSync(link).isSymbolicLink());
      assert.equal(existsSync(calls), false, 'unsafe destination stops before native access reads');
      if (dangling) assert.equal(existsSync(outside), false, 'no target was created outside the installation');
      else if (directory) {
        assert.deepEqual(readdirSync(outside).sort(), relative === '.' ? ['installation.yaml', 'marker'] : ['marker']);
        assert.equal(readFileSync(join(outside, 'marker'), 'utf8'), 'preserve');
      } else assert.equal(readFileSync(outside, 'utf8'), record);
      if (relative !== 'installation.yaml' && relative !== '.') {
        assert.equal(readFileSync(join(work, 'installation.yaml'), 'utf8'), record);
      }
    }
  }
  // An ordinary ancestor alias outside WORK_DIR is not an in-installation escape.
  const actual = join(path, 'actual-parent'), alias = join(path, 'parent-alias');
  mkdirSync(actual);
  symlinkSync(actual, alias);
  const work = join(alias, 'installation'), env = {
    WORK_DIR: work, VALUES: join(work, 'installation.yaml'), TARGET_CLUSTER: 'target',
    BASE_REPO: base, SUPPLIED_CONTEXT: 'selected', SUPPLIED_KUBECONFIG: '/fixture',
  };
  success(run(initialize, env));
  put(env.VALUES, record);
  success(run(loader, env));
  success(run(`kubectl() { printf '{}'; }\ndirenv() { :; }\n${prepare}`, env));
  assert.ok(existsSync(join(actual, 'installation/clusters/target/base/kubeconfig')));
  assert.equal(statSync(join(actual, 'installation/clusters/target/base/kubeconfig')).mode & 0o777, 0o600);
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
  const loader = `touch "$ACTIVATION_MARKER"
export WORK_DIR="$PWD"
export VALUES="$WORK_DIR/installation.yaml"
export PASSWORD_STORE_DIR="$(dirname "$WORK_DIR")/$(yq -er '.credentials.passStore' "$VALUES")"
export KUBECONFIG="$WORK_DIR/fixture-public.json"
`;
  const { remote } = repositoryFixture(path, true, undefined,
    { '.gpg-id': recipient, '.envrc': loader, 'fixture-public.json': access });
  const expected = run('git -C "$SOURCE" rev-parse refs/heads/handover', { SOURCE: remote }).stdout.trim();
  const approved = join(path, 'approved-recipients');
  put(approved, recipient);
  const differentRecipients = join(path, 'different-recipients');
  put(differentRecipients, 'B'.repeat(40) + '\n');
  const nativeDirenv = spawnSync('which', ['direnv'], { encoding: 'utf8' });
  success(nativeDirenv);
  const checks = blocks('Verify the operational checkout');
  const operations = {
    local: snippet('Local operational checkout', 'git clone'),
    remote: snippet('Remote operational checkout', 'git clone'),
  };
  for (const [mode, clone] of Object.entries(operations)) {
    const destination = join(path, mode), work = join(destination, 'installation');
    const selected = { ...env, WORK_DIR: work, INSTALLATION_SOURCE: remote, SECRETS_SOURCE: remote,
      INSTALLATION_REMOTE: remote, INSTALLATION_BRANCH: 'handover', SECRETS_BRANCH: 'handover',
      EXPECTED_INSTALLATION_REVISION: expected, EXPECTED_SECRETS_REVISION: expected,
      APPROVED_RECIPIENTS_FILE: approved, ENTRY: 'required/credential',
      DIRENV_CONFIG: join(path, 'direnv-config'), XDG_DATA_HOME: join(path, 'direnv-data'),
      NATIVE_DIRENV: nativeDirenv.stdout.trim(), ACTIVATION_MARKER: join(path, `${mode}-activated`) };
    const retrieved = run(`${clone}\n${checks[0]}\n${checks[1]}`, selected);
    success(retrieved);
    assert.equal(retrieved.stdout, '', 'decryption exposes no credential bytes');
    assert.equal(existsSync(selected.ACTIVATION_MARKER), false,
      'inspection verifies retained bytes without executing delivered code');
    const store = join(destination, 'retained-secrets');
    assert.deepEqual(readdirSync(destination).sort(), ['installation', 'retained-secrets'],
      'one operational pair, no inspection clones or hard-coded secrets directory');
    const operational = { ...selected, PASSWORD_STORE_DIR: store };
    for (const changed of [
      { EXPECTED_INSTALLATION_REVISION: '0'.repeat(40) },
      { EXPECTED_SECRETS_REVISION: '0'.repeat(40) },
      { APPROVED_RECIPIENTS_FILE: join(path, 'missing-approved-recipients') },
      { APPROVED_RECIPIENTS_FILE: differentRecipients },
    ]) assert.notEqual(run(checks[0], { ...operational, ...changed }).status, 0);
    assert.notEqual(run(checks[1], { ...operational, FAIL_ENTRY: 'required/credential' }).status, 0);
    const review = run(checks[2], operational);
    success(review);
    assert.equal(review.stdout, loader);
    assert.equal(existsSync(selected.ACTIVATION_MARKER), false);
    success(run(`direnv() { "$NATIVE_DIRENV" "$@"; }\n${checks[3]}`, operational, work));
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
    assert.equal(existsSync(selected.ACTIVATION_MARKER), true,
      'only the later explicitly approved operating path activates the loader');
    assert.deepEqual(readdirSync(destination).sort(), ['installation', 'retained-secrets']);
  }
});
