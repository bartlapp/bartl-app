// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const read = file => readFileSync(new URL(`./${file}.md`, import.meta.url), 'utf8');
const reference = read('README');
const verification = read('verification');
const recovery = read('recovery');
const chapters = { README: reference, verification, recovery };
const blocks = text => [...text.matchAll(/```bash\n([\s\S]*?)```/g)].map(match => match[1]);

test('literal Paperless proof distinguishes consumed documents from independent index visibility', () => {
  const setup = blocks(verification).find(script => script.includes('paperless_prove_consumed()'));
  assert.match(setup, /Accept: application\/json; version=10/);
  const proofCalls = blocks(verification).filter(script => /^paperless_prove_consumed (baseline|recovered) /m.test(script));
  assert.equal(proofCalls.length, 2);
  for (const phase of ['baseline', 'recovered']) {
    const title = phase === 'baseline' ? 'Synthetic Baseline' : 'Synthetic Recovered';
    const document = {id: 42, title, content: `BARTL${phase.toUpperCase()} synthetic document`, owner: 7};
    const successTask = {count: 1, next: null, results: [{task_id: 'upload-uuid', status: 'success',
      owner: 7, result_data: {document_id: 42}}]};
    const scenarios = ['immediate', 'delayed', 'deadline', 'malformed', 'schema', 'http', 'http-zero-exit', 'transport', 'transport-empty',
      'wrong-task', 'failed-task', 'pending-task', 'string-id', 'zero-id', 'fractional-id',
      'array-task', 'wrong-direct', 'wrong-title', 'wrong-owner', 'wrong-bytes', 'wrong-search'];
    for (const scenario of scenarios) {
      const fixture = mkdtempSync(join(tmpdir(), 'paperless-proof-'));
      const dir = join(fixture, 'paperless');
      mkdirSync(dir);
      try {
        mkdirSync(join(dir, 'tokens'));
        writeFileSync(join(dir, 'tokens/admin'), 'synthetic');
        writeFileSync(join(dir, `${phase}-task.json`), '"upload-uuid"');
        writeFileSync(join(dir, `${phase}.pdf`), 'original bytes');
        const task = structuredClone(successTask);
        if (scenario === 'wrong-task') task.results[0].task_id = 'another-task';
        if (scenario === 'failed-task') task.results[0].status = 'failure';
        if (scenario === 'pending-task') task.results[0].status = 'pending';
        if (scenario === 'string-id') task.results[0].result_data.document_id = '42';
        if (scenario === 'zero-id') task.results[0].result_data.document_id = 0;
        if (scenario === 'fractional-id') task.results[0].result_data.document_id = 1.5;
        writeFileSync(join(dir, 'task-response'), JSON.stringify(scenario === 'array-task' ? task.results : task));
        const direct = {...document};
        if (scenario === 'wrong-direct') direct.id = 99;
        if (scenario === 'wrong-title') direct.title = 'Other title';
        if (scenario === 'wrong-owner') direct.owner = 99;
        writeFileSync(join(dir, 'direct-response'), JSON.stringify(direct));
        writeFileSync(join(dir, 'search-present'), JSON.stringify({count: 1, next: null,
          results: [{...document, id: scenario === 'wrong-search' ? 99 : 42}]}));
        writeFileSync(join(dir, 'search-absent'), '{"count":0,"next":null,"results":[]}');
        writeFileSync(join(dir, 'calls'), '');
        const harness = `
curl() {
  local output= url= arg
  for arg in "$@"; do printf '%s\\n' "$arg" >> calls; done
  while (( $# )); do
    case "$1" in
      -o) output=$2; shift 2 ;;
      --max-time) printf '%s\\n' "$2" >> timeouts; shift 2 ;;
      *) url=$1; shift ;;
    esac
  done
  cat > /dev/null
  case "$url" in
    */api/tasks/) cat task-response ;;
    *full_perms=true) cat direct-response ;;
    *original=true) if test "$SCENARIO" = wrong-bytes; then printf wrong; else printf 'original bytes'; fi ;;
    */api/documents/)
      local count=0
      test ! -f searches || count=$(cat searches)
      count=$((count+1)); printf '%s' "$count" > searches
      case "$SCENARIO" in
        deadline) cp search-absent "$output" ;;
        delayed) if test "$count" = 1; then cp search-absent "$output"; else cp search-present "$output"; fi ;;
        malformed) printf '{broken' > "$output" ;;
        schema) printf '{"results":[]}' > "$output" ;;
        http-zero-exit) printf 'unexpected redirect' > "$output"; printf 302; return 0 ;;
        http) printf 'upstream failed' > "$output"; printf 502; return 22 ;;
        transport) printf 'partial body' > "$output"; printf 000; return 28 ;;
        transport-empty) printf 000; return 28 ;;
        *) cp search-present "$output" ;;
      esac
      printf 200 ;;
    *) return 99 ;;
  esac
}
sleep() { SECONDS=$((SECONDS + 300)); }
date() { printf '2026-12-17T00:00:00Z\\n'; }
SECONDS=0
${setup}
${proofCalls.find(script => script.includes(`paperless_prove_consumed ${phase} `)).split('\n').find(line => line.startsWith('paperless_prove_consumed '))}
`;
        const result = spawnSync('bash', ['-c', harness], {encoding: 'utf8',
          env: {...process.env, REFERENCE_DIR: join(dir, '..'), PAPERLESS_HOST: 'unused.invalid', SCENARIO: scenario},
          cwd: dir});
        assert.equal(result.status === 0, ['immediate', 'delayed'].includes(scenario), `${phase}/${scenario}: ${result.stderr}`);
        const calls = readFileSync(join(dir, 'calls'), 'utf8');
        assert.doesNotMatch(calls, /post_document|--request|PATCH|POST|reindex/);
        const observations = readdirSync(dir).filter(name => name.includes('-search-observation.'));
        if (['immediate', 'delayed', 'deadline', 'malformed', 'schema', 'http', 'http-zero-exit', 'transport', 'transport-empty', 'wrong-search'].includes(scenario)) {
          assert.equal(observations.length, 1);
          const evidence = join(dir, observations[0]);
          const count = Number(readFileSync(join(dir, 'searches'), 'utf8'));
          assert.equal(count, scenario === 'delayed' || scenario === 'deadline' ? 2 : 1);
          for (let i = 1; i <= count; i++) {
            for (const suffix of ['timestamp', 'http', 'body', 'exit', 'stderr']) assert.ok(existsSync(join(evidence, `${i}.${suffix}`)));
          }
          assert.equal(readFileSync(join(evidence, '1.http'), 'utf8'), scenario === 'http' ? '502' :
            scenario === 'http-zero-exit' ? '302' : scenario.startsWith('transport') ? '000' : '200');
          if (scenario === 'deadline') {
            assert.match(result.stderr, /deadline exceeded/);
            assert.equal(readFileSync(join(evidence, '2.body'), 'utf8'), readFileSync(join(dir, 'search-absent'), 'utf8'));
            assert.equal(readFileSync(join(dir, 'timeouts'), 'utf8'), '600\n300\n');
          }
          if (scenario === 'malformed') assert.equal(readFileSync(join(evidence, '1.body'), 'utf8'), '{broken');
          if (scenario === 'transport-empty') assert.equal(readFileSync(join(evidence, '1.body'), 'utf8'), '');
        } else assert.equal(observations.length, 0, 'identity/byte/task failures stop before search');
        assert.ok(existsSync(join(dir, `${phase}-task-settled.json`)));
        if (result.status === 0) {
          assert.equal(readFileSync(join(dir, `${phase}-id`), 'utf8'), '42\n');
          assert.deepEqual(JSON.parse(readFileSync(join(dir, `${phase}-document.json`), 'utf8')), document);
          assert.ok(existsSync(join(dir, `${phase}.sha256`)));
        }
      } finally { rmSync(fixture, {recursive: true, force: true}); }
    }
  }
});

test('the fixture uses the public service entry point rather than a parallel installer', () => {
  assert.match(reference, /operator-manual\.md#add-a-service/);
  assert.match(reference, /base-k3s\/blob\/main\/README\.md#prepare-service-dns/);
  assert.equal(blocks(reference).length, 0);
  for (const script of [...blocks(verification), ...blocks(recovery)]) {
    assert.doesNotMatch(script, /helm (install|upgrade|uninstall)|kubectl .*patch .*application|restic init/);
  }
});

test('the consumer DNS handoff uses the selected zone and addresses from the source record and target context', () => {
  const move = recovery.split('## Move a consumer hostname\n')[1].split('\n## ')[0];
  assert.match(move, /base-k3s\/blob\/main\/README\.md#change-a-service-address/);
  assert.doesNotMatch(blocks(move)[0], /\b(?:curl|wget|ssh|nsupdate)\b/, 'the snippet only prepares inputs');
  const dir = mkdtempSync(join(tmpdir(), 'reference-dns-'));
  try {
    const values = join(dir, 'installation.json');
    const record = {
      clusters:{'cluster-2':{nodes:{'retained-vm':{role:'server'}}}},
      vms:{'retained-vm':{observed:{primaryIPv4:{address:'192.0.2.1'}}}},
    };
    writeFileSync(values, JSON.stringify(record));
    const script = `${blocks(move)[0]}
printf '%s\\n' "$DNS_SOURCE_IPV4" "$DNS_IPV4" "$DNS_ZONE"`;
    const run = (options = {}) => spawnSync('bash', ['--noprofile', '--norc', '-c', `
kubectl() {
  test "$*" = '--context target-fixture -n kube-system get service traefik -o jsonpath={.status.loadBalancer.ingress[0].ip}' || return 7
  printf '%s' "$TARGET_ADDRESS"
}
${script}`], {
      encoding:'utf8',
      env:{PATH:process.env.PATH, VALUES:values, KUBE_CONTEXT:'target-fixture',
        DNS_ZONE:'fixture.example.test', TARGET_ADDRESS:'192.0.2.2', ...options},
    });
    for (const zone of ['fixture.example.test', 'isolated.example.test']) {
      const result = run({ DNS_ZONE: zone });
      assert.equal(result.status, 0, result.stderr);
      assert.equal(result.stdout, `192.0.2.1\n192.0.2.2\n${zone}\n`);
    }
    for (const badInput of [{ DNS_ZONE: '' }, { TARGET_ADDRESS: '' }, { KUBE_CONTEXT: 'wrong-context' }]) {
      assert.notEqual(run(badInput).status, 0);
    }
    record.clusters['cluster-2'].nodes['another-node'] = {role:'server'};
    writeFileSync(values, JSON.stringify(record));
    assert.notEqual(run().status, 0, 'ambiguous source cluster');
    delete record.clusters['cluster-2'].nodes['another-node'];
    record.vms['retained-vm'].observed.primaryIPv4.address = '';
    writeFileSync(values, JSON.stringify(record));
    assert.notEqual(run().status, 0, 'empty retained source address');
    delete record.vms['retained-vm'];
    writeFileSync(values, JSON.stringify(record));
    assert.notEqual(run().status, 0, 'missing retained source VM');
  } finally {
    rmSync(dir, {recursive:true,force:true});
  }
});

test('native recovery operations stay with their owners and return at exact restricted checkpoints', () => {
  for (const anchor of ['capture-final-writes-before-source-stop', 'final-capture-and-source-stop',
    '2-capture-final-writes-and-retire-a-reachable-source', 'supported-uninstall', 'reinstall-retained-state',
    '6-open-service', 'activate-the-replacement']) assert.ok(recovery.includes(`#${anchor}`), anchor);
  for (const receipt of ['keycloak-final-backup.json', 'forgejo-final-backup.json',
    'paperless-final-backup.json', 'keycloak-recovered-backup.json']) assert.ok(recovery.includes(receipt), receipt);
  const activation = recovery.indexOf('## Open the dependency before its consumer');
  for (const check of ['#5-accept-under-restricted-access', '#read-paperless-new-work-from-the-subsequent-backup',
    '#reconstruct-and-accept', '#removal-and-retained-state-reinstall']) {
    const index = recovery.indexOf(check);
    assert.ok(index >= 0 && index < activation, `${check} must precede ordinary activation`);
  }
  const forgejo = recovery.split('## Recover Forgejo while all applications remain restricted\n')[1].split('\n## ')[0];
  assert.doesNotMatch(forgejo, /ingressEnabled=false|ingressEnabled=true|acceptance-route checkpoint/);
});

test('qualification chapters link their lifecycle, target-preparation and acceptance owners', () => {
  for (const [repo, anchor] of [
    ['restic', 'stop-and-start'], ['restic', 'supported-uninstall'], ['restic', 'reinstall-retained-state'],
    ['keycloak', 'restart-keycloak'], ['keycloak', 'persistently-stop-and-start-keycloak'],
    ['forgejo', 'restart'], ['forgejo', 'stop-and-start'], ['forgejo', 'prepare-the-replacement'],
    ['forgejo', 'reconstruct-and-accept'], ['forgejo', 'removal-and-retained-state-reinstall'],
    ['paperless', 'restart-an-independent-component'], ['paperless', 'stop-start-and-restart'],
    ['paperless', 'prepare-the-independent-target'], ['paperless', 'reconstruct-review-and-activate'],
  ]) assert.ok(recovery.includes(`https://github.com/bartlapp/bartl-${repo}/blob/main/README.md#${anchor}`), `${repo}#${anchor}`);
});

test('backup readback keeps independent integrity checks and clients keep TLS and SSH verification', () => {
  assert.doesNotMatch(verification + recovery, /\/root\/bartl-reference|client\.env|installation\.env|apt-get|linux_amd64/);
  assert.match(recovery, /cat config \| jq -er \.id/);
  assert.match(recovery, /forgejo-reinstalled-backup\.json/);
  assert.match(recovery, /git --git-dir="\$repo" show main:reinstalled\.txt/);
  assert.match(recovery, /PRAGMA integrity_check/);
  assert.match(recovery, /reinstalled-members\.sha256/);
  assert.match(recovery, /recovery-package\.txt/);
  assert.match(recovery, /paperless-members\.sha256/);
  assert.match(recovery, /for name in baseline recovered/);
  assert.match(recovery, /pg_restore --data-only/);
  assert.match(verification, /BatchMode=yes -o StrictHostKeyChecking=yes/);
  assert.doesNotMatch(verification + recovery, /--insecure|--no-check-certificate|--ignore-certificate-errors/);
});

test('repository clients consume existing package working inputs without credential copies or remote setup', () => {
  const dir = mkdtempSync(join(tmpdir(), 'reference repository '));
  try {
    const inputs = join(dir, 'protected/repositories/keycloak');
    mkdirSync(inputs, { recursive: true });
    const original = { password: 'retained-encryption', restPassword: 'retained-transport', username: 'declared-user' };
    for (const [name, value] of Object.entries(original)) writeFileSync(join(inputs, name), value);
    writeFileSync(join(dir, 'protected/ca.crt'), 'public-ca');
    writeFileSync(join(dir, 'restic-connections.yaml'), JSON.stringify({ backup: { providers: {
      alternate: { repositories: {
        keycloak: { repository: 'rest:https://selected.example.test/custom/' },
        paperless: { repository: 'rest:https://selected.example.test/paperless-custom/' },
      } },
    } } }));
    const script = blocks(verification).find(script => script.includes('REPOSITORY_URL=$(yq'));
    assert.ok(script);
    const harness = 'set -euo pipefail\n' + script + '\nprintf \'%s|%s\' "$REPOSITORY_URL" "$REPOSITORY_INPUTS"';
    const env = { ...process.env, INSTALL_DIR: dir, INSTANCE: 'alternate' };
    delete env.REPOSITORY;
    const result = spawnSync('bash', ['-c', harness], { env, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, 'rest:https://selected.example.test/custom/|' + inputs);
    for (const [name, value] of Object.entries(original)) assert.equal(readFileSync(join(inputs, name), 'utf8'), value);
    const paperlessInputs = join(dir, 'protected/repositories/paperless');
    mkdirSync(paperlessInputs, { recursive: true });
    for (const [name, value] of Object.entries(original)) writeFileSync(join(paperlessInputs, name), `paperless-${value}`);
    const selected = spawnSync('bash', ['-c', harness], {
      env: { ...env, REPOSITORY: 'paperless' }, encoding: 'utf8',
    });
    assert.equal(selected.status, 0, selected.stderr);
    assert.equal(selected.stdout, 'rest:https://selected.example.test/paperless-custom/|' + paperlessInputs);
    for (const [name, value] of Object.entries(original)) {
      assert.equal(readFileSync(join(paperlessInputs, name), 'utf8'), `paperless-${value}`);
      assert.equal(readFileSync(join(inputs, name), 'utf8'), value);
    }
    for (const name of Object.keys(original)) {
      rmSync(join(inputs, name));
      assert.notEqual(spawnSync('bash', ['-c', harness], { env, encoding: 'utf8' }).status, 0, name);
      writeFileSync(join(inputs, name), original[name]);
    }
    assert.doesNotMatch(script, /ssh|pass (?:generate|insert)|cat >|client\.env/);
    assert.equal(readFileSync(join(inputs, 'ca.crt'), 'utf8'), 'public-ca');
    rmSync(join(dir, 'protected/ca.crt'));
    assert.notEqual(spawnSync('bash', ['-c', harness], { env, encoding: 'utf8' }).status, 0);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('post-reinstall receipt handoff uses only the resumed package terminal inputs', () => {
  const dir = mkdtempSync(join(tmpdir(), 'reference receipt '));
  try {
    const installDir = join(dir, 'package');
    const evidence = join(dir, 'evidence');
    mkdirSync(installDir);
    mkdirSync(evidence);
    const inventory = JSON.stringify({ items: [{ metadata: { uid: 'retained-claim' } }] });
    const receipt = '{"status":{"backup":{"snapshot":"exact-published-point"}}}\n';
    writeFileSync(join(evidence, 'forgejo-before-reinstall-pvc.json'), inventory);
    writeFileSync(join(installDir, 'backup-result.json'), receipt);
    const script = blocks(recovery).find(script => script.includes('cp ') && script.includes('forgejo-reinstalled-backup.json'));
    assert.ok(script);
    const env = { ...process.env, WORK_DIR: dir, INSTALL_DIR: installDir,
      KUBE_CONTEXT: 'selected-package-context', NS: 'selected-package-namespace', PVC_INVENTORY: inventory };
    delete env.FJ_TARGET_DIR;
    const run = inventory => spawnSync('bash', ['-c',
      'set -euo pipefail\nkubectl() {\n' +
      '  test "$*" = "--context selected-package-context -n selected-package-namespace get pvc -o json" || return 7\n' +
      '  printf \'%s\' "$PVC_INVENTORY"\n}\n' + script],
    { env: { ...env, PVC_INVENTORY: inventory }, encoding: 'utf8' });
    const result = run(inventory);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(readFileSync(join(evidence, 'forgejo-reinstalled-backup.json'), 'utf8'), receipt);
    assert.equal(readFileSync(join(installDir, 'backup-result.json'), 'utf8'), receipt);
    rmSync(join(evidence, 'forgejo-reinstalled-backup.json'));
    assert.notEqual(run(inventory.replace('retained-claim', 'other-claim')).status, 0);
    assert.equal(existsSync(join(evidence, 'forgejo-reinstalled-backup.json')), false);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('integration recipe shell blocks parse without executing live operations', () => {
  for (const [name, text] of Object.entries(chapters)) {
    for (const [index, script] of blocks(text).entries()) {
      const result = spawnSync('bash', ['-n'], { input: script, encoding: 'utf8' });
      assert.equal(result.status, 0, `${name} block ${index + 1}: ${result.stderr}`);
    }
  }
});

test('Workstation declaration reads retain distinct declared HTTPS and nondefault SSH endpoints and fail closed', () => {
  const dir = mkdtempSync(join(tmpdir(), 'reference-endpoints-'));
  try {
    const declarations = [
      ['cluster-1', 'restic', 'restic-connections.yaml', { https: { hostname: 'backup.example.test' } }],
      ['cluster-2', 'keycloak', 'connections.yaml', { https: { hostname: 'login.example.test' } }],
      ['cluster-2', 'forgejo', 'forgejo-connections.yaml', {
        https: { hostname: 'web.example.test' }, ssh: { hostname: 'git.example.test', port: 2244 },
      }],
      ['cluster-2', 'paperless', 'paperless-connections.yaml', { https: { hostname: 'docs.example.test' } }],
    ];
    for (const [cluster, service, file, endpoints] of declarations) {
      const path = join(dir, 'clusters', cluster, 'applications', service);
      mkdirSync(path, { recursive: true });
      writeFileSync(join(path, file), JSON.stringify({ services: {
        [service]: { endpoints, oidc: { issuer: 'https://login.example.test/realms/reference' } },
      } }));
    }
    const values = join(dir, 'installation.yaml');
    const home = join(dir, 'home');
    mkdirSync(join(home, '.local/share/bartl/test-trust'), { recursive: true });
    writeFileSync(join(home, '.local/share/bartl/test-trust/ca-bundle.pem'), 'public test CA');
    writeFileSync(values, JSON.stringify({ installation: 'reference' }));
    const script = blocks(verification).find(script => script.includes('export REFERENCE_DIR='));
    assert.ok(script);
    const harness = script + '\nprintf \'%s|%s|%s\' "$FORGEJO_HOST" "$FORGEJO_SSH_HOST" "$FORGEJO_SSH_PORT"';
    const env = { ...process.env, HOME: home, WORK_DIR: dir, VALUES: values };
    const result = spawnSync('bash', ['-c', harness], { env, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, 'web.example.test|git.example.test|2244');
    assert.equal(existsSync(join(dir, 'installation.env')), false);
    const source = join(dir, 'clusters/cluster-2/applications/forgejo/forgejo-connections.yaml');
    writeFileSync(source, JSON.stringify({ services: { forgejo: {
      endpoints: { https: { hostname: 'web.example.test' }, ssh: { hostname: 'git.example.test' } },
    } } }));
    assert.notEqual(spawnSync('bash', ['-c', harness], { env, encoding: 'utf8' }).status, 0);
    assert.equal(existsSync(join(dir, 'installation.env')), false);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('recovery endpoint comparison rejects changed or missing advertised targets before retained trust acceptance', () => {
  const dir = mkdtempSync(join(tmpdir(), 'reference-target-'));
  try {
    const source = join(dir, 'source');
    const target = join(dir, 'target');
    mkdirSync(source);
    mkdirSync(target);
    const endpoints = { https: { hostname: 'web.example.test' }, ssh: { hostname: 'git.example.test', port: 2244 } };
    const declaration = endpoints => JSON.stringify({ services: { forgejo: { endpoints } } });
    writeFileSync(join(source, 'forgejo-connections.yaml'), declaration(endpoints));
    const script = blocks(recovery).find(script => script.includes('TARGET_FORGEJO_SSH_HOST=$(yq'));
    assert.ok(script);
    for (const [selected, succeeds] of [
      [endpoints, true],
      [{ ...endpoints, ssh: { ...endpoints.ssh, port: 2255 } }, false],
      [{ ...endpoints, ssh: { ...endpoints.ssh, hostname: 'other.example.test' } }, false],
      [{ ...endpoints, ssh: { hostname: endpoints.ssh.hostname } }, false],
      [{ ...endpoints, https: { hostname: 'changed-web.example.test' } }, false],
    ]) {
      writeFileSync(join(target, 'forgejo-connections.yaml'), declaration(selected));
      const result = spawnSync('bash', ['-c', script], {
        encoding: 'utf8', env: { ...process.env, FJ_SOURCE_DIR: source, FJ_TARGET_DIR: target },
      });
      assert.equal(result.status === 0, succeeds, result.stderr);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('every Git SSH URI expands to the declared SSH endpoint rather than the HTTPS host', () => {
  const uris = [...(verification + recovery).matchAll(/ssh:\/\/git@[^"\s]+/g)].map(match => match[0]);
  assert.equal(uris.length, 4, 'TOFU, source, recovered and reinstalled SSH must remain covered');
  for (const uri of uris) {
    assert.equal(uri, 'ssh://git@$FORGEJO_SSH_HOST:$FORGEJO_SSH_PORT/$FORGEJO_OWNER/reference.git');
    const result = spawnSync('bash', ['-c', `printf '%s' "${uri}"`], {
      encoding: 'utf8', env: { ...process.env, FORGEJO_HOST: 'web.example.test',
        FORGEJO_SSH_HOST: 'git.example.test', FORGEJO_SSH_PORT: '2244', FORGEJO_OWNER: 'operator-z9' },
    });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, 'ssh://git@git.example.test:2244/operator-z9/reference.git');
  }
});

test('Forgejo client retains bootstrap credentials and derives canonical owner from the source repository receipt', () => {
  const dir = mkdtempSync(join(tmpdir(), 'reference owner '));
  try {
    const client = join(dir, 'forgejo');
    const receipt = join(client, 'repository.json');
    mkdirSync(join(client, 'protected/bootstrap'), { recursive: true });
    writeFileSync(join(client, 'protected/bootstrap/username'), 'Operator-Z9\n');
    writeFileSync(join(client, 'protected/bootstrap/email'), 'existing-operator@example.test\n');
    writeFileSync(join(client, 'protected/bootstrap/password'), 'synthetic-password\n');
    const body = blocks(verification).find(script => script.includes('forgejo_api()'));
    assert.ok(body);
    const setup = `set -euo pipefail
curl() { cat > "$AUTH_CONFIG"; }
base64() { command base64 | tr -d '\\n'; }
${body}
`;
    const env = { ...process.env, AUTH_CONFIG: join(dir, 'auth'), REFERENCE_DIR: dir, FJ_SOURCE_DIR: client, FORGEJO_HOST: 'web.example.test' };
    const beforeCreation = spawnSync('bash', ['-c', setup + 'test -z "${FORGEJO_OWNER+x}"'],
      { env, encoding: 'utf8' });
    assert.equal(beforeCreation.status, 0, beforeCreation.stderr);
    assert.equal(existsSync(env.AUTH_CONFIG), false, 'client loading does not make an extra native user request');
    const expectedReceipt = '{"owner":{"login":"operator-Z9"},"name":"reference"}';
    writeFileSync(receipt, expectedReceipt);
    const harness = setup + `
forgejo_api "$FORGEJO_URL/api/v1/repos/$FORGEJO_OWNER/reference"
printf '%s|%s|%s|%s' "$FORGEJO_ADMIN" "$FORGEJO_OWNER" "$GIT_AUTHOR_EMAIL" "$GIT_CONFIG_VALUE_0"
`;
    const result = spawnSync('bash', ['-c', harness], { env, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, 'Operator-Z9|operator-Z9|existing-operator@example.test|Authorization: Basic ' +
      Buffer.from('Operator-Z9:synthetic-password').toString('base64'));
    assert.equal(readFileSync(env.AUTH_CONFIG, 'utf8'), 'user = "Operator-Z9:synthetic-password"\n');
    assert.equal(readFileSync(receipt, 'utf8'), expectedReceipt, 'source receipt stays unchanged on resume');
    const archiveOwner = recovery.match(/FORGEJO_OWNER=\$\(jq -er .*\/forgejo\/repository\.json"?\)\n[\s\S]*?\nrepo=.*$/m)[0]
      .replaceAll('$REFERENCE_DIR', dir);
    const normalized = spawnSync('bash', ['-c', `set -euo pipefail\n${archiveOwner}\nprintf '%s' "$repo"`],
      { encoding: 'utf8' });
    assert.equal(normalized.status, 0, normalized.stderr);
    assert.equal(normalized.stdout, `${dir}/reinstalled-restore/capture/state/data/repositories/operator-z9/reference.git`);
    for (const nativeReceipt of [
      '{}', '{"owner":{"login":null}}', '{"owner":{"login":""}}', '{"owner":{"login":17}}',
      '{"owner":{"login":"reference-user"}}', '{"owner":{"login":"unexpected-other-owner"}}',
    ]) {
      writeFileSync(receipt, nativeReceipt);
      assert.notEqual(spawnSync('bash', ['-c', harness], { env, encoding: 'utf8' }).status, 0,
        'missing or conflicting native owner must stop acceptance');
      assert.equal(readFileSync(receipt, 'utf8'), nativeReceipt, 'failures do not replace source evidence');
    }
    rmSync(receipt);
    assert.notEqual(spawnSync('bash', ['-c', harness], { env, encoding: 'utf8' }).status, 0,
      'Git/API acceptance requires the retained source repository receipt');
    assert.notEqual(spawnSync('bash', ['-c', `set -euo pipefail\n${archiveOwner}`],
      { encoding: 'utf8' }).status, 0, 'archive comparison requires the retained source repository receipt');
    assert.match(verification, /"\$FORGEJO_URL\/api\/v1\/user\/repos" > repository\.json\nFORGEJO_OWNER=/);
    assert.doesNotMatch(verification + recovery, /reference-admin|api\/v1\/user"|CLIENT\/owner/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('independent denial loops fail on an unexpected success or failed transport before later probes', () => {
  const dir = mkdtempSync(join(tmpdir(), 'reference-denial-'));
  try {
    const calls = join(dir, 'calls');
    const scripts = blocks(recovery).filter(script =>
      script.includes('for url in "$KC_ISSUER/account/"') || script.includes('for header in ordinary forged'));
    assert.equal(scripts.length, 2);
    for (const script of scripts) {
      assert.match(script, /^set -euo pipefail\n/);
      const harness = `ssh() {
  count=$(cat "$DENIAL_CALLS"); count=$((count + 1))
  printf '%s' "$count" > "$DENIAL_CALLS"
  if [ "$count" -eq 1 ]; then
    printf '%s' "$FIRST_CODE"
    return "$FIRST_EXIT"
  fi
  printf 403
}
` + script;
      for (const [first, exit, expected] of [['403', '0', true], ['200', '0', false], ['403', '255', false]]) {
        writeFileSync(calls, '0');
        const result = spawnSync('bash', ['-c', harness], {
          encoding: 'utf8',
          env: { ...process.env, DENIAL_CALLS: calls, FIRST_CODE: first, FIRST_EXIT: exit, ADMIN_IP: '192.0.2.10',
            KC_HOST: 'login.example.test', KC_ISSUER: 'https://login.example.test/realms/test',
            PAPERLESS_HOST: 'paperless.example.test', WORK_DIR: dir, TEST_CA_BUNDLE: calls },
        });
        assert.equal(result.status === 0, expected, result.stderr);
        assert.equal(Number(readFileSync(calls, 'utf8')), expected ?
          script.includes('for url in') ? 4 : 2 : 1, 'failure must stop before any later 403');
      }
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('workstation fixture, retained-data, new-work and archive-readback blocks have fail-fast setup', () => {
  for (const [text, marker, expected] of [
    [verification, 'forgejo_api() {', 1],
    [verification, 'DOC_ID=$(cat baseline-id)', 2],
    [verification, 'document=@recovered.pdf', 1],
    [recovery, 'RECOVERY_MARKER="reference-recovered-', 1],
    [recovery, 'git checkout -b verify-reinstalled-write', 1],
    [recovery, 'SNAPSHOT=$(jq', 2],
  ]) {
    const scripts = blocks(text).filter(script => script.includes(marker));
    assert.equal(scripts.length, expected, marker);
    for (const script of scripts) assert.match(script, /^set -euo pipefail\nset \+x\n/, marker);
    const at = text.indexOf(marker);
    const previousHeading = [...text.slice(0, at).matchAll(/^#{2,3} /gm)].at(-1)?.index ?? 0;
    assert.match(text.slice(previousHeading, at), /workstation|Workstation/, `${marker}: workstation context must be explicit`);
  }
});

test('integration cross-links land on their owner headings', () => {
  const slug = heading => heading.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s/g, '-');
  const anchors = text => new Set([...text.matchAll(/^#{1,6} (.+)$/gm)].map(match => slug(match[1])));
  for (const [name, text] of Object.entries(chapters)) {
    assert.doesNotMatch(text, /<a\b[^>]*\bid=/i, 'no dead-anchor aliases');
    for (const [, file, anchor] of text.matchAll(/\]\((?:(README|verification|recovery)\.md)?#([^\s)]+)\)/g)) {
      assert.ok(anchors(chapters[file || name]).has(anchor), `${name}: ${file || name}#${anchor}`);
    }
  }
});
