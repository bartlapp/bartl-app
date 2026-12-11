// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const read = file => readFileSync(new URL(`../docs/reference-installation/${file}.md`, import.meta.url), 'utf8');
const reference = read('README');
const verification = read('verification');
const recovery = read('recovery');
const chapters = { README: reference, verification, recovery };
const blocks = text => [...text.matchAll(/```bash\n([\s\S]*?)```/g)].map(match => match[1]);

// The removed reference DNS transport/context/status functions are deliberately
// not kept alive to satisfy their former implementation-specific tests.
test('profiles choose inputs and enter the ordinary public owners without a parallel installer', () => {
  assert.match(reference, /## Independent single service/);
  assert.match(reference, /## Composed services/);
  assert.match(reference, /operator-workstation\.md#add-a-service/);
  assert.match(reference, /matching release README/);
  assert.match(reference, /Never pre-create those entries/);
  assert.equal(blocks(reference).length, 0, 'profile choices must not become an installer');
  for (const [repo, anchor] of [
    ['restic', 'prerequisites-and-release'], ['keycloak', 'install-a-new-deployment'],
    ['paperless', 'select-cluster-access-and-obtain-the-release'], ['forgejo', 'supported-profile-and-release'],
  ]) assert.ok(reference.includes(`https://github.com/bartlapp/bartl-${repo}/blob/main/README.md#${anchor}`));
  for (const removed of ['applications', 'forgejo']) {
    assert.equal(existsSync(new URL(`../docs/reference-installation/${removed}.md`, import.meta.url)), false);
  }
  assert.doesNotMatch(Object.values(chapters).join('\n'), /\]\((?:applications|forgejo)\.md/);
});

test('composed placement and unique selected inputs remain explicit without implied resource approval', () => {
  for (const input of ['cluster-1', 'cluster-2', 'cluster-3', 'vm-1', 'vm-2', 'vm-3',
    'keycloak-blue', '30222', '25Gi', '10Gi/5Gi/1Gi/20Gi', 'reference-admin@example.invalid',
    'KC_DEPLOYMENT=keycloak', 'REPOSITORY_NAME=paperless', 'CONSUMER_DIR=', 'Europe/Berlin']) {
    assert.ok(reference.includes(input), input);
  }
  assert.match(reference, /C is unnecessary/);
  assert.match(reference, /needed only for recovery qualification/);
  assert.match(reference, /this document grants none and supplies no default approval/);
  assert.match(reference, /not production defaults/);
  assert.match(reference, /resolved\.backup\.bindings\.keycloak=\{endpoint: restic, repository:/);
  assert.match(reference, /Never additionally set a direct URL on those composed bindings/);
});

test('hosting.de stays the selected native DNS interface, separate from runtime certificate custody', () => {
  assert.match(reference, /publicly delegated hosting\.de zone/);
  assert.match(reference, /separately authorized service-DNS administration, never the cert-manager runtime key/);
  assert.match(reference, /provider-neutral \*\*Prepare DNS\*\* verification\/retention block/);
  assert.match(reference, /verified `operations\.dns\[KC_HOST\]` binding/);
  assert.match(reference, /does not establish current hosting\.de issuance\/renewal qualification/);
  assert.match(reference, /base-k3s\/blob\/main\/docs\/k3s\.md#check-renewal-and-endpoint-adoption/);
  assert.match(recovery, /change \*\*only its address to C\*\*, preserving its current TTL and record identity/);
  assert.match(recovery, /If it already points to C, skip mutation/);
  assert.match(recovery, /Any extra A value, AAAA\/CNAME route or ownership conflict stops/);
  assert.match(recovery, /Execute step 4's native hosting\.de DNS procedure/);
  assert.match(recovery, /do not move Keycloak's record a second time/);
  for (const text of Object.values(chapters)) {
    assert.doesNotMatch(text, /hostingde\(\)|hostingde_zone\(\)|hostingde_records\(\)|current_condition\(\)|load_cluster\(|load_deployment\(|source .*workstation\.env/);
    assert.doesNotMatch(text, /yq -i .*\.operations\.dns/);
  }
});

test('the full qualification case map preserves each selected case and its concrete evidence purpose', () => {
  const map = reference.split('## Selected test objectives\n')[1].split('\n## ')[0];
  for (const purpose of ['full reference qualification', 'Restart without backup access',
    'Dependency-ordered source stop/start', 'Retained Restic uninstall/reinstall',
    'Final captures and retirement of B', 'Reconstruction on independent C',
    'Retained Forgejo reinstall on C', 'New work and independent backup readback',
    'Dependency-first activation and schedules', 'identity/OIDC/permissions/data',
    'actual new successful scheduled captures']) assert.ok(map.includes(purpose), purpose);
  assert.match(recovery, /Keep them all/);
  assert.match(recovery, /Forgejo readback consumes the post-reinstall point/);
  assert.match(recovery, /ordinary creation\/recovery does not require these extra outages or fixtures/);
  assert.match(recovery, /not an atomic stack snapshot/);
});

test('native recovery operations stay with their owners and return at exact restricted checkpoints', () => {
  for (const anchor of ['capture-final-writes-before-source-stop', 'final-capture-and-source-stop',
    '2-capture-final-writes-and-retire-a-reachable-source', 'supported-uninstall', 'reinstall-retained-state',
    '6-open-service', 'activate-the-replacement']) assert.ok(recovery.includes(`#${anchor}`), anchor);
  for (const input of ['TARGET_NAMESPACE=keycloak-green', 'TARGET_NAMESPACE=paperless-green',
    'TARGET_NAMESPACE=forgejo-green', 'keycloak-final-backup.json', 'forgejo-final-backup.json',
    'paperless-final-backup.json', 'keycloak-recovered-backup.json']) assert.ok(recovery.includes(input), input);
  assert.match(recovery, /\*\*Stop before step 6, Open service\.\*\*/);
  assert.match(recovery, /\*\*Stop before ordinary activation\*\*/);
  assert.match(recovery, /\*\*Stop before Activate the replacement\.\*\*/);
  for (const script of blocks(recovery)) assert.doesNotMatch(script, /helm (install|upgrade|uninstall)|kubectl .*patch .*application|restic init/);
  const forgejo = recovery.split('## Recover Forgejo while all applications remain restricted\n')[1].split('\n## ')[0];
  assert.match(forgejo, /normal ingress route/);
  assert.match(forgejo, /mandatory HTTPS check/);
  assert.doesNotMatch(forgejo, /ingressEnabled=false|ingressEnabled=true|acceptance-route checkpoint/);
});

test('only explicitly consumed qualification clients, identity comparisons and archive oracles remain', () => {
  assert.match(verification, /## Prepare the verification client on A/);
  assert.match(verification, /f415415624dcc452f2a02b8c33641791a8c6d6d3b65bbb3543fcf9a25151585c/);
  assert.match(verification, /## Verify a repository from A/);
  assert.match(verification, /Execute only the round-trip block/);
  assert.match(verification, /This remote file is derived test input only/);
  assert.match(recovery, /cat config \| jq -er \.id/);
  assert.match(recovery, /forgejo-reinstalled-backup\.json/);
  assert.match(recovery, /git --git-dir="\$repo" show main:reinstalled\.txt/);
  assert.match(recovery, /PRAGMA integrity_check/);
  assert.match(recovery, /reinstalled-members\.sha256/);
  assert.match(recovery, /recovery-package\.txt/);
  assert.match(recovery, /paperless-members\.sha256/);
  assert.match(recovery, /for name in baseline recovered/);
  assert.match(recovery, /pg_restore --data-only/);
  assert.match(recovery, /genuinely new successful \*\*scheduled\*\* capture/);
  assert.match(verification, /BatchMode=yes -o StrictHostKeyChecking=yes/);
  assert.doesNotMatch(verification + recovery, /--insecure|--no-check-certificate|--ignore-certificate-errors/);
});

test('historical scopes remain pinned, without requalifying the edited profiles', () => {
  const historical = reference.split('## Qualification\n')[1];
  const revision = 'bc66f89fa0522c2e36a89a2b4351cd5a5ada9f6c';
  for (const anchor of ['november-29-stable-composition', 'selected-prerelease-baseline',
    'november-2526-staging-profile', 'prior-production-ca-run', 'historical-version-evidence']) {
    assert.ok(historical.includes(`/blob/${revision}/docs/reference-installation/README.md#${anchor}`), anchor);
  }
  assert.match(historical, /0\.7\.0 session-reset failure/);
  assert.match(historical, /target acceptance\/consumer reconstruction\/activation were not reached/);
  assert.match(historical, /No live qualification has been performed by this documentation change/);
  assert.match(historical, /provider-loss recovery, automatic failover, interrupted activation, returning-source injection/);
});

test('reference qualification shell blocks parse without executing live operations', () => {
  for (const [name, text] of Object.entries(chapters)) {
    for (const [index, script] of blocks(text).entries()) {
      const result = spawnSync('bash', ['-n'], { input: script, encoding: 'utf8' });
      assert.equal(result.status, 0, `${name} block ${index + 1}: ${result.stderr}`);
    }
  }
});

test('independent denial loops fail on the first unexpected 200 even if later requests would return 403', () => {
  const dir = mkdtempSync(join(tmpdir(), 'reference-denial-'));
  try {
    const calls = join(dir, 'calls');
    const scripts = blocks(recovery).filter(script =>
      script.includes('for url in "$KC_ISSUER/account/"') || script.includes('for header in ordinary forged'));
    assert.equal(scripts.length, 2);
    for (const script of scripts) {
      assert.match(script, /^set -euo pipefail\n/);
      const harness = `curl() {
  count=$(cat "$DENIAL_CALLS"); count=$((count + 1))
  printf '%s' "$count" > "$DENIAL_CALLS"
  if [ "$count" -eq 1 ]; then printf '%s' "$FIRST_CODE"; else printf 403; fi
}
` + script.replace('source /root/bartl-reference/installation.env', ': # supplied synthetic endpoint fixture');
      for (const first of ['403', '200']) {
        writeFileSync(calls, '0');
        const result = spawnSync('bash', ['-c', harness], {
          encoding: 'utf8',
          env: { ...process.env, DENIAL_CALLS: calls, FIRST_CODE: first, ADMIN_IP: '192.0.2.10',
            KC_HOST: 'login.example.test', KC_ISSUER: 'https://login.example.test/realms/test',
            PAPERLESS_HOST: 'paperless.example.test' },
        });
        assert.equal(result.status === 0, first === '403', result.stderr);
        assert.equal(Number(readFileSync(calls, 'utf8')), first === '200' ? 1 :
          script.includes('for url in') ? 4 : 2, 'unexpected success must stop before any later 403');
      }
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('fresh A fixture, retained-data, new-work and archive-readback sessions have explicit entry and fail-fast setup', () => {
  for (const [text, marker, expected] of [
    [verification, 'source ./client.env', 1],
    [verification, 'DOC_ID=$(cat baseline-id)', 1],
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
    assert.match(text.slice(previousHeading, at), /ssh -F /, `${marker}: native SSH entry must precede the A commands`);
  }
});

test('current local reference links land on meaningful Markdown owner headings', () => {
  const slug = heading => heading.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s/g, '-');
  const anchors = text => new Set([...text.matchAll(/^#{1,6} (.+)$/gm)].map(match => slug(match[1])));
  for (const [name, text] of Object.entries(chapters)) {
    assert.doesNotMatch(text, /<a\b[^>]*\bid=/i, 'no dead-anchor aliases');
    for (const [, file, anchor] of text.matchAll(/\]\((?:(README|verification|recovery)\.md)?#([^\s)]+)\)/g)) {
      assert.ok(anchors(chapters[file || name]).has(anchor), `${name}: ${file || name}#${anchor}`);
    }
  }
});
