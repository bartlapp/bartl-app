// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const read = file => readFileSync(new URL(`../docs/${file}`, import.meta.url), 'utf8');
const reference = read('reference-installation/README.md');
const applications = read('reference-installation/applications.md');
const recovery = read('reference-installation/recovery.md');
const blocks = text => [...text.matchAll(/```bash\n([\s\S]*?)```/g)].map(m => m[1]);
const helpers = reference.slice(reference.indexOf('DNS_API=https://secure.hosting.de'), reference.indexOf('current_condition()'));
const run = (script, env = {}) => spawnSync('bash', ['-euo', 'pipefail', '-c', script], {
  encoding: 'utf8', env: { PATH: process.env.PATH, ...env },
});

test('current hosting.de walkthrough Bash blocks parse without execution', () => {
  for (const [file, text] of [['reference', reference], ['applications', applications], ['recovery', recovery], ['composition', read('how-to-bartlize.md')]]) {
    for (const block of blocks(text)) {
      const result = spawnSync('bash', ['-n'], { input: block, encoding: 'utf8' });
      assert.equal(result.status, 0, `${file}: ${result.stderr}`);
    }
  }
  for (const text of [reference, applications, recovery]) assert.doesNotMatch(text, /DESEC_TOKEN|UNITED_DOMAINS_DNS|desec\(\)|#desec/);
  const setup = blocks(reference)[0];
  assert.match(setup, /HOSTINGDE_API_KEY:\?Supply the authorized zone-scoped certificate runtime credential/);
  assert.match(setup, /HOSTINGDE_OPERATOR_API_KEY:\?Supply the separately authorized service-DNS operator credential/);
  assert.match(setup, /export HCLOUD_TOKEN HOSTINGDE_API_KEY HOSTINGDE_OPERATOR_API_KEY/);
});

test('hosting.de service-DNS transport uses only the operator credential and refuses empty requests', () => {
  const temporary = mkdtempSync(join(tmpdir(), 'hostingde-reference-'));
  try {
    const request = join(temporary, 'request.json');
    const mock = `curl() { cat > "$REQUEST"; printf '%s' "$RESPONSE"; }\n`;
    const env = { REQUEST: request, RESPONSE: JSON.stringify({ status: 'success', response: { data: [] } }),
      HOSTINGDE_OPERATOR_API_KEY: 'synthetic-operator-key', HOSTINGDE_API_KEY: 'runtime-key-must-never-authenticate-service-dns' };
    const result = run(helpers + mock + `printf '%s' '{"limit":2}' | hostingde zoneConfigsFind`, env);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(JSON.parse(readFileSync(request)), { limit: 2, authToken: 'synthetic-operator-key' });
    assert.doesNotMatch(readFileSync(request, 'utf8'), /runtime-key-must-never-authenticate-service-dns/);
    writeFileSync(request, 'not called');
    assert.notEqual(run(helpers + mock + ': | hostingde recordsUpdate', env).status, 0);
    assert.equal(readFileSync(request, 'utf8'), 'not called');
    assert.notEqual(run(helpers + mock + `printf '{}' | hostingde recordsUpdate`, { ...env, HOSTINGDE_OPERATOR_API_KEY: '' }).status, 0,
      'a supplied runtime key cannot substitute for the operator credential');
    assert.equal(readFileSync(request, 'utf8'), 'not called');
    const error = run(helpers + mock + `printf '{}' | hostingde recordsUpdate`, { ...env, RESPONSE: '{"status":"error","errors":[{"value":"must-not-print"}]}' });
    assert.notEqual(error.status, 0);
    assert.doesNotMatch(error.stdout + error.stderr, /must-not-print|synthetic-operator-key|runtime-key-must-never-authenticate-service-dns/);
    for (const pages of [1, 2]) {
      const records = run(helpers + `hostingde_zone() { printf '%s' '{"id":"zone-id"}'; }
hostingde() { cat >/dev/null; printf '%s' "$RECORDS_RESPONSE"; }
hostingde_records`, { RECORDS_RESPONSE: JSON.stringify({ totalPages: pages, data: [] }) });
      assert.equal(records.status === 0, pages === 1, records.stderr);
    }
  } finally { rmSync(temporary, { recursive: true, force: true }); }
});

test('hosting.de zone reads wait only for pending updates and return the final exact zone', () => {
  const temporary = mkdtempSync(join(tmpdir(), 'hostingde-zone-wait-'));
  try {
    const calls = join(temporary, 'calls');
    const sleeps = join(temporary, 'sleeps');
    const active = { id: 'zone-id', name: 'example.org', status: 'active' };
    const response = zone => JSON.stringify({ status: 'success', response: { totalEntries: 1, data: [zone] } });
    const mock = `curl() {
      cat >/dev/null
      local n
      n=$(cat "$CALLS"); n=$((n + 1)); printf %s "$n" > "$CALLS"
      if [ "$MODE" = transition ] && [ "$n" -gt 1 ]; then
        printf %s "$ACTIVE_RESPONSE"
      else
        printf %s "$FIRST_RESPONSE"
      fi
    }
    sleep() { test "$1" = 5; printf '%s\\n' "$1" >> "$SLEEPS"; }\n`;
    const invoke = (firstResponse, mode = 'constant') => {
      writeFileSync(calls, '0');
      writeFileSync(sleeps, '');
      return run(helpers + mock + 'hostingde_zone', {
        DNS_ZONE: 'example.org', HOSTINGDE_OPERATOR_API_KEY: 'synthetic-operator-key',
        CALLS: calls, SLEEPS: sleeps, MODE: mode,
        FIRST_RESPONSE: firstResponse, ACTIVE_RESPONSE: response(active),
      });
    };
    for (const status of ['pending', 'blocked']) {
      const result = invoke(response({ ...active, status }), 'transition');
      assert.equal(result.status, 0, result.stderr);
      assert.deepEqual(JSON.parse(result.stdout), active, 'only the final exact zone is emitted');
      assert.equal(readFileSync(calls, 'utf8'), '2');
      assert.equal(readFileSync(sleeps, 'utf8'), '5\n');
    }
    for (const failed of [
      '{"status":"error","errors":[{"value":"must-not-print"}]}',
      JSON.stringify({ status: 'success', response: { totalEntries: 0, data: [] } }),
      response({ ...active, name: 'other.example.org' }),
      response({ ...active, status: 'error' }),
    ]) {
      const result = invoke(failed);
      assert.notEqual(result.status, 0);
      assert.equal(result.stdout, '');
      assert.equal(readFileSync(calls, 'utf8'), '1', 'permanent failures do not retry');
      assert.equal(readFileSync(sleeps, 'utf8'), '');
      assert.doesNotMatch(result.stdout + result.stderr, /must-not-print|synthetic-operator-key/);
    }
    const timeout = invoke(response({ ...active, status: 'pending' }));
    assert.notEqual(timeout.status, 0);
    assert.equal(timeout.stdout, '');
    assert.match(timeout.stderr, /Timed out waiting/);
    assert.equal(readFileSync(calls, 'utf8'), '25');
    assert.equal(readFileSync(sleeps, 'utf8'), '5\n'.repeat(24), '120-second wait budget without real sleeps');
  } finally { rmSync(temporary, { recursive: true, force: true }); }
});

test('hosting.de creation, move and cleanup preserve other records and selected TTL', () => {
  const temporary = mkdtempSync(join(tmpdir(), 'hostingde-records-'));
  try {
    const recordsFile = join(temporary, 'records.json');
    const env = { HOST: 'app.example.org', DNS_ZONE: 'example.org', IP: '192.0.2.10', B_IP: '192.0.2.10', C_IP: '192.0.2.20', WORK_DIR: temporary, RECORDS_FILE: recordsFile };
    // These are record-operation fixtures only; no provider connection or credentials.
    const mock = `hostingde() { test "$1" = recordsUpdate; cat; }
hostingde_records() { cat "$RECORDS_FILE"; }\n`;
    const create = blocks(applications).find(b => b.startsWith('DNS_TTL=300'));
    // Public walkthrough paths are retained exactly in the executable snippets.
    const setup = 'mkdir -p "$WORK_DIR/operations"\n';
    const unrelated = { id: 'keep', name: 'other.example.org', type: 'TXT', content: 'preserve', ttl: 900 };
    writeFileSync(recordsFile, JSON.stringify([unrelated]));
    const createScript = setup + 'cp "$RECORDS_FILE" "$WORK_DIR/operations/dns-records.json"\n' + mock + create;
    const created = run(createScript, env);
    assert.equal(created.status, 0, created.stderr);
    assert.deepEqual(JSON.parse(created.stdout), { zoneName: 'example.org', recordsToAdd: [{ name: env.HOST, type: 'A', ttl: 300, content: env.IP }], recordsToModify: [], recordsToDelete: [] });
    writeFileSync(recordsFile, JSON.stringify([unrelated, { name: env.HOST, type: 'AAAA', content: '2001:db8::1' }]));
    assert.notEqual(run(createScript, env).status, 0, 'conflicting AAAA prevents creation');
    const owned = { id: 'owned', name: env.HOST, type: 'A', content: env.B_IP, ttl: 600 };
    writeFileSync(join(temporary, 'operations/moving-records.json'), JSON.stringify([owned]));
    const move = blocks(recovery).find(b => b.includes('recordsToModify:map({id,name,type,ttl,content:$ip})'));
    const moved = run(mock + move, env);
    assert.equal(moved.status, 0, moved.stderr);
    assert.deepEqual(JSON.parse(moved.stdout), { zoneName: 'example.org', recordsToAdd: [], recordsToDelete: [], recordsToModify: [{ ...owned, content: env.C_IP }] });
    writeFileSync(join(temporary, 'operations/moving-records.json'), JSON.stringify([owned, unrelated]));
    assert.notEqual(run(mock + move, env).status, 0, 'unexpected additional record prevents move');
    env.VALUES = join(temporary, 'installation.yaml');
    env.BACKUP_HOST = env.HOST;
    writeFileSync(env.VALUES, JSON.stringify({ operations: { dns: { [env.HOST]: { address: env.B_IP } } } }));
    writeFileSync(recordsFile, JSON.stringify([owned, unrelated]));
    const cleanup = blocks(reference).find(b => b.startsWith('HOST="$BACKUP_HOST"'))
      .split('\nhostingde_records | jq -e --arg host "$HOST" \'all')[0];
    const deleted = run(mock + cleanup, env);
    assert.equal(deleted.status, 0, deleted.stderr);
    assert.deepEqual(JSON.parse(deleted.stdout), { zoneName: 'example.org', recordsToAdd: [], recordsToModify: [],
      recordsToDelete: [{ id: 'owned', name: env.HOST, type: 'A', content: env.B_IP, ttl: 600 }] });
    writeFileSync(recordsFile, JSON.stringify([owned, { ...owned, id: 'unexpected', content: env.C_IP }]));
    assert.notEqual(run(mock + cleanup, env).status, 0, 'extra A value prevents cleanup');
  } finally { rmSync(temporary, { recursive: true, force: true }); }
});
