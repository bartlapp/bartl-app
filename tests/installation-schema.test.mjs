// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import Ajv from 'ajv';
import { validateInstallation, validateInstallationText } from '../scripts/validate-installation.mjs';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const identity = () => ({ schemaVersion: 1, customer: 'acme', installation: 'production' });
const valid = record => assert.deepEqual(validateInstallation(record), { valid: true, errors: [] });
const invalid = (record, kind, path) => {
  const result = validateInstallation(record);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some(error => error.kind === kind && error.path.startsWith(path)), JSON.stringify(result.errors));
};

test('accepts the minimal identified installation', () => valid(identity()));
test('rejects absent identity, unknown fields, wrong types and schema versions', () => {
  invalid({ ...identity(), customer: undefined }, 'schema', '/');
  invalid({ ...identity(), schemaVersion: 2 }, 'schema', '/schemaVersion');
  invalid({ ...identity(), installation: 1 }, 'schema', '/installation');
  invalid({ ...identity(), typo: true }, 'schema', '/');
});

test('parses YAML and JSON without accepting duplicate keys', () => {
  assert.equal(validateInstallationText('schemaVersion: 1\ncustomer: acme\ninstallation: production\n').valid, true);
  assert.equal(validateInstallationText(JSON.stringify(identity())).valid, true);
  for (const source of [
    'schemaVersion: 1\ncustomer: acme\ncustomer: other\ninstallation: production\n',
    '{"schemaVersion":1,"customer":"acme","customer":"other","installation":"production"}',
    'schemaVersion: 1\ncustomer: acme\ninstallation: production\nservices:\n  app:\n    enabled: true\n    enabled: false\n',
    'schemaVersion: [',
    'schemaVersion: 1\n---\nschemaVersion: 1\n',
  ]) {
    const result = validateInstallationText(source);
    assert.equal(result.valid, false);
    assert.ok(result.errors.every(error => error.kind === 'parse'));
  }
});

test('bounds package-owned content without duplicating package schemas', () => {
  valid({ ...identity(), services: { app: { packageSpecificChoice: { enabled: false } } }, resolved: { app: { endpoint: 'https://service.example' } } });
  invalid({ ...identity(), services: { app: 'not-an-object' } }, 'schema', '/services/app');
  invalid({ ...identity(), resolved: { app: ['not-an-object'] } }, 'schema', '/resolved/app');
});

const hetzner = () => ({ type: 'hetzner', scope: { project: 'acme-production' }, credentials: { environment: 'HCLOUD_TOKEN' } });
const vm = () => ({
  provider: 'cloud', ownership: 'managed',
  configuration: { name: 'node', serverType: 'cpx32', location: 'hel1', image: 'debian-13' },
});
const network = () => ({
  provider: 'cloud', ownership: 'managed',
  configuration: { name: 'private', cidr: '10.20.0.0/16' },
  subnets: { nodes: { cidr: '10.20.1.0/24', configuration: { networkZone: 'eu-central', type: 'cloud' } } },
});
const base = () => ({
  ...identity(), providers: { cloud: hetzner() },
  vms: { node: vm() },
  clusters: { base: { management: 'self-managed', ownership: 'managed', nodes: { node: { role: 'server' } }, configuration: { distribution: 'k3s' } } },
});
const application = () => ({
  ...base(), services: { app: {} },
  packages: { app: { version: '1.0.0', chart: 'oci://ghcr.io/example/app', chartSha256: 'a'.repeat(64) } },
  deployments: { app: { instance: 'app', cluster: 'base', namespace: 'application', release: 'app', package: 'app' } },
});
const managed = () => ({
  ...identity(),
  providers: { aws: { type: 'aws', scope: { accountId: '123456789012', region: 'eu-central-1' }, credentials: { environment: 'AWS_PROFILE' } } },
  networks: { vpc: {
    provider: 'aws', ownership: 'external', configuration: { name: 'existing', cidr: '10.0.0.0/16' },
    subnets: {
      a: { cidr: '10.0.1.0/24', configuration: { availabilityZone: 'eu-central-1a' } },
      b: { cidr: '10.0.2.0/24', configuration: { availabilityZone: 'eu-central-1b' } },
    },
  } },
  clusters: { eks: {
    management: 'provider-managed', provider: 'aws', ownership: 'external',
    configuration: { service: 'eks', name: 'existing', version: '1.35', roleArn: 'arn:aws:iam::123456789012:role/eks', network: 'vpc', subnets: ['a', 'b'], endpointPublicAccess: false },
  } },
});

test('accepts Base and standalone machines without requiring a cluster', () => {
  valid(base());
  const record = base();
  delete record.clusters;
  valid(record);
});

test('accepts network attachments and independently scoped external dependencies', () => {
  const record = base();
  record.networks = { private: network() };
  record.networks.private.ownership = 'external';
  record.vms.node.networkAttachments = { private: { network: 'private', subnet: 'nodes', address: '10.20.1.10' } };
  record.vms.node.observed = { server: { id: 123 }, primaryIPv4: { id: 456, ownership: 'external', address: '192.0.2.10' } };
  record.clusters.base.observed = { firewalls: { access: { type: 'hetzner', provider: 'cloud', ownership: 'external', id: 789, attachedVms: ['node'] } } };
  valid(record);
  assert.equal(record.networks.private.ownership, 'external');
  assert.equal(record.vms.node.observed.primaryIPv4.ownership, 'external');
  assert.equal(record.clusters.base.observed.firewalls.access.ownership, 'external');
});

test('accepts desired-only and partial typed observations without inventing missing values', () => {
  for (const observed of [{}, { server: { id: '123' } }, { primaryIPv4: { id: 456, ownership: 'managed' } }]) {
    const record = base();
    record.vms.node.observed = observed;
    record.clusters.base.observed = {};
    valid(record);
    assert.deepEqual(record.vms.node.observed, observed);
    assert.equal(record.clusters.base.observed.api, undefined);
  }
});

test('accepts provider-managed Kubernetes with referenced AWS networks', () => valid(managed()));

test('accepts deployments, replacement targets and operation intent', () => {
  const record = application();
  record.deployments.candidate = { ...record.deployments.app, release: 'candidate' };
  record.operations = {
    deployments: { candidate: { replicas: 0, ingressEnabled: false, maintenance: true } },
    recovery: { points: { app: { latest: { deployment: 'app', snapshot: 'snapshot-123' } } } },
  };
  valid(record);
});

const uid = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const observation = (n = 1) => ({
  application: { apiVersion: 'keycloak.bartl.sh/v1alpha2', kind: 'KeycloakApplication', name: 'keycloak', uid: uid(n) },
  volumes: [{ claim: 'keycloak-db', claimUID: uid(n + 1), volume: `pvc-${uid(n + 1)}` }],
});
const handoffRecord = () => {
  const record = application();
  record.clusters.base.kubeconfig = { context: 'retained-source' };
  record.clusters.base.observed = { api: { endpoint: 'https://192.0.2.1:6443' } };
  record.deployments.app.observed = observation();
  record.operations = { recovery: {
    points: { app: { final: { deployment: 'app', snapshot: 'a'.repeat(64) } } },
    handoffs: { app: { source: 'app', point: 'final', intendedTarget: 'candidate',
      retirementMethod: 'ordinary-stop', retiredAt: '2026-12-10T12:01:00Z', startedAt: '2026-12-10T12:00:00Z' } },
  } };
  return record;
};
const acceptedTarget = record => {
  record.deployments.candidate = { ...record.deployments.app, namespace: 'green', observed: observation(3) };
  record.operations.recovery.handoffs.app.target = {
    deployment: 'candidate', state: 'accepted', observedAt: '2026-12-10T12:02:00Z', recoverySeconds: 120,
    acceptance: { restrictedAccess: true, outboundIsolation: true, writeRead: true, backupReadback: true },
  };
  return record;
};

test('retains a retired source and prospective target without registering or activating it', () => {
  const record = handoffRecord();
  valid(record);
  assert.equal(record.deployments.candidate, undefined);
  assert.equal(record.operations.recovery.handoffs.app.target, undefined);
  valid(acceptedTarget(record));
  record.operations.recovery.handoffs.app.target.state = 'active';
  invalid(record, 'schema', '/operations/recovery/handoffs/app/target');
  record.operations.recovery.handoffs.app.target.acceptance.ordinaryAccess = true;
  valid(record);
});

test('duration timestamps accept native whole-second UTC only, without rounding', () => {
  valid(acceptedTarget(handoffRecord()));
  for (const field of ['startedAt', 'observedAt']) {
    for (const value of [
      '2026-12-10T12:00:00.195Z', '2026-12-10T12:00:00.000Z',
      '2026-12-10T12:00:00+00:00', '2026-12-10T13:00:00+01:00',
      '2026-12-10T12:00:60Z', '2026-02-30T12:00:00Z',
    ]) {
      const record = acceptedTarget(handoffRecord());
      const handoff = record.operations.recovery.handoffs.app;
      (field === 'startedAt' ? handoff : handoff.target)[field] = value;
      invalid(record, 'schema', '/operations/recovery/handoffs/app');
    }
  }
});

test('optional duration and precise effect evidence preserve package-specific contracts', () => {
  for (const pkg of ['forgejo', 'paperless']) {
    const record = acceptedTarget(handoffRecord());
    record.packages.app.chart = `oci://ghcr.io/bartlapp/bartl-${pkg}`;
    const handoff = record.operations.recovery.handoffs.app;
    delete handoff.startedAt;
    delete handoff.target.recoverySeconds;
    delete handoff.target.acceptance.outboundIsolation;
    handoff.target.acceptance.configuredEffectsExcluded = true;
    valid(record);
    handoff.target.state = 'active';
    handoff.target.acceptance.ordinaryAccess = true;
    valid(record);
    delete handoff.target.acceptance.configuredEffectsExcluded;
    invalid(record, 'schema', '/operations/recovery/handoffs/app/target/acceptance');
    handoff.target.acceptance.configuredEffectsExcluded = true;
    handoff.target.recoverySeconds = 0;
    invalid(record, 'semantic', '/operations/recovery/handoffs/app/target/recoverySeconds');
    handoff.startedAt = '2026-12-10T12:00:00Z';
    delete handoff.target.recoverySeconds;
    invalid(record, 'semantic', '/operations/recovery/handoffs/app/target/recoverySeconds');
  }
  const keycloak = acceptedTarget(handoffRecord());
  keycloak.packages.app.chart = 'oci://ghcr.io/bartlapp/bartl-keycloak';
  valid(keycloak);
  delete keycloak.operations.recovery.handoffs.app.startedAt;
  delete keycloak.operations.recovery.handoffs.app.target.recoverySeconds;
  invalid(keycloak, 'semantic', '/operations/recovery/handoffs/app/startedAt');
  keycloak.operations.recovery.handoffs.app.startedAt = '2026-12-10T12:00:00Z';
  keycloak.operations.recovery.handoffs.app.target.recoverySeconds = 120;
  delete keycloak.operations.recovery.handoffs.app.target.acceptance.outboundIsolation;
  keycloak.operations.recovery.handoffs.app.target.acceptance.configuredEffectsExcluded = true;
  invalid(keycloak, 'semantic', '/operations/recovery/handoffs/app/target/acceptance/outboundIsolation');
});

test('rejects invalid handoff references, identities and contradictory retirement/activation observations', () => {
  const mutations = [
    r => { r.operations.recovery.handoffs.app.source = 'missing'; },
    r => { r.operations.recovery.handoffs.app.point = 'missing'; },
    r => { r.operations.recovery.handoffs.app.intendedTarget = 'app'; },
    r => { r.operations.recovery.handoffs.app.target.deployment = 'missing'; },
    r => { r.operations.recovery.handoffs.app.target.deployment = 'app'; },
    r => { r.operations.recovery.handoffs.app.target.observedAt = '2026-12-10T11:00:00Z'; },
    r => { r.operations.recovery.handoffs.app.target.recoverySeconds = 1; },
    r => { delete r.operations.recovery.handoffs.app.startedAt; },
    r => { r.operations.recovery.handoffs.app.retiredAt = '2026-12-10T12:03:00Z'; },
    r => { delete r.operations.recovery.handoffs.app.retiredAt; },
    r => { delete r.deployments.app.observed; },
    r => { delete r.deployments.candidate.observed; },
    r => { delete r.clusters.base.kubeconfig; },
    r => { delete r.clusters.base.observed; },
    r => { r.services.other = {}; r.deployments.candidate.instance = 'other'; },
    r => { r.services.other = {}; r.deployments.app.instance = 'other'; },
    r => { r.operations.recovery.points.app.final.deployment = 'candidate'; },
    r => { r.deployments.candidate.observed.application.uid = uid(1); },
    r => { r.deployments.candidate.observed.volumes[0].claimUID = uid(2); },
    r => { r.deployments.candidate.observed.volumes[0].volume = `pvc-${uid(2)}`; },
  ];
  for (const mutate of mutations) {
    const record = acceptedTarget(handoffRecord());
    mutate(record);
    invalid(record, 'semantic', '/operations/recovery/handoffs/app');
  }
  for (const mutate of [
    r => { r.operations.recovery.handoffs.app.retiredAt = 'unknown'; },
    r => { r.operations.recovery.handoffs.app.target.state = 'planned'; },
    r => { r.operations.recovery.handoffs.app.target.acceptance.outboundIsolation = false; },
    r => { r.deployments.app.observed.application.uid = 'unknown'; },
    r => { r.deployments.app.observed.volumes[0].claimUID = false; },
    r => { r.deployments.app.observed.application.spec = { running: true }; },
    r => { r.deployments.app.observed.volumes[0].secret = 'plaintext'; },
  ]) {
    const record = acceptedTarget(handoffRecord());
    mutate(record);
    invalid(record, 'schema', '/');
  }
});

test('source-loss isolation does not require the source API or missing source observations', () => {
  const record = acceptedTarget(handoffRecord());
  record.operations.recovery.handoffs.app.retirementMethod = 'independent-isolation';
  delete record.deployments.app.observed;
  // The target still requires its canonical access and identities.
  valid(record);
  const handoff = record.operations.recovery.handoffs.app;
  delete handoff.retiredAt;
  valid(record);
  handoff.target.state = 'active';
  handoff.target.acceptance.ordinaryAccess = true;
  invalid(record, 'semantic', '/operations/recovery/handoffs/app/retiredAt');
  handoff.retiredAt = '2026-12-10T12:01:00Z';
  valid(record);
});

test('preserves only the exact disposed source binding without retaining its live deployment', () => {
  const record = acceptedTarget(handoffRecord());
  const handoff = record.operations.recovery.handoffs.app;
  handoff.disposedSource = { disposedAt: '2026-12-10T12:03:00Z', cluster: 'base',
    context: 'retained-source', api: 'https://192.0.2.1:6443', namespace: 'application',
    package: 'app', observed: record.deployments.app.observed };
  invalid(record, 'semantic', '/operations/recovery/handoffs/app/disposedSource');
  delete record.deployments.app;
  valid(record);
  record.operations.recovery.points.app.unselected = { deployment: 'app', snapshot: 'old' };
  invalid(record, 'semantic', '/operations/recovery/points/app/unselected/deployment');
  delete record.operations.recovery.points.app.unselected;
  handoff.disposedSource.package = 'missing';
  invalid(record, 'semantic', '/operations/recovery/handoffs/app/disposedSource/package');
  handoff.disposedSource.package = 'app';
  delete handoff.disposedSource.observed;
  invalid(record, 'semantic', '/operations/recovery/handoffs/app/disposedSource');
  handoff.retirementMethod = 'independent-isolation';
  valid(record);
  // Target-only removal withdraws the active/accepted observation, not source evidence.
  delete record.deployments.candidate;
  invalid(record, 'semantic', '/operations/recovery/handoffs/app/target/deployment');
  delete handoff.target;
  valid(record);
  // All-related teardown can remove the handoff and selected points together.
  delete record.operations.recovery.handoffs.app;
  delete record.operations.recovery.points.app;
  valid(record);
});


for (const pkg of ['forgejo', 'paperless']) {
  test(pkg + ' literal native producers retain source, acceptance and active state without receipts', t => {
    const readmePath = new URL('../../bartl-' + pkg + '/README.md', import.meta.url);
    if (!existsSync(readmePath)) return t.skip('Sibling package checkout required');
    if (spawnSync('yq', ['--version']).status !== 0) return t.skip('Mike Farah yq v4 required');
    const snippets = [...readFileSync(readmePath, 'utf8').matchAll(/\x60\x60\x60bash\n([\s\S]*?)\x60\x60\x60/g)].map(match => match[1]);
    const snippet = marker => {
      const found = snippets.find(block => block.includes(marker));
      assert.ok(found, marker);
      return found;
    };
    const work = mkdtempSync(join(tmpdir(), pkg + '-handoff-'));
    t.after(() => rmSync(work, { recursive: true, force: true }));
    const values = join(work, 'installation.yaml');
    const source = join(work, 'source');
    const target = join(work, 'target');
    const kind = pkg === 'forgejo' ? 'ForgejoApplication' : 'PaperlessApplication';
    const snapshot = 'a'.repeat(64);
    const native = n => ({
      apiVersion: pkg + '.bartl.sh/v1alpha2', kind,
      metadata: { name: pkg, uid: uid(n) },
      spec: { identity: { instance: 'app', installation: 'production' },
        ...(pkg === 'forgejo' ? { claim: 'state', stagingClaim: 'staging' } :
          { claims: { storage: 'state', database: 'database', broker: 'broker', staging: 'staging' } }),
        secret: 'must-not-copy' },
      status: { operation: { id: 'prepare-1', jobUID: uid(99), phase: 'Succeeded', result: {
        state: 'Recovery', applicationUID: uid(n), operation: 'prepare-1', snapshotID: snapshot,
      } }, backup: pkg === 'forgejo' ? { success: true, snapshot } : { phase: 'Published', snapshotID: snapshot } },
    });
    const pvcs = n => ({ items: (pkg === 'forgejo' ? ['state', 'staging'] : ['state', 'database', 'broker', 'staging'])
      .map((name, i) => ({ metadata: { name, uid: uid(n + i) }, spec: { volumeName: 'pvc-' + uid(n + i) },
        status: { phase: 'Bound' } })) });
    const put = (path, data) => writeFileSync(path, JSON.stringify(data));
    const run = (script, env = {}, succeeds = true) => {
      const result = spawnSync('bash', ['-c', script], {
        encoding: 'utf8', env: { ...process.env, VALUES: values, INSTANCE: 'app', DEPLOYMENT: 'candidate',
          SOURCE_DIR: source, INSTALL_DIR: target, SOURCE_DEPLOYMENT: 'app', TARGET_DEPLOYMENT: 'candidate',
          RETIRED_AT: '2026-12-10T12:01:00Z', ...env },
      });
      if (succeeds) assert.equal(result.status, 0, result.stderr);
      else assert.notEqual(result.status, 0, 'Invalid native binding must fail');
      return result.stdout;
    };
    for (const initialState of ['accepted', 'active']) {
      mkdirSync(source, { recursive: true });
      mkdirSync(target, { recursive: true });
      const record = handoffRecord();
      delete record.operations;
      delete record.deployments.app.observed;
      record.packages.app.chart = 'oci://ghcr.io/bartlapp/bartl-' + pkg;
      record.deployments.candidate = { ...record.deployments.app, namespace: 'green' };
      put(values, record);
      put(join(source, 'backup-result.json'), native(1));
      put(join(source, 'source-pvc.json'), pvcs(2));
      const badSource = native(1);
      badSource.spec.identity.installation = 'wrong';
      put(join(source, 'wrong.json'), badSource);
      run(snippet('# Retain native source handoff'), { SOURCE_RECEIPT: join(source, 'wrong.json') }, false);
      run(snippet('# Retain native source handoff'));
      assert.equal(validateInstallationText(readFileSync(values, 'utf8')).valid, true);
      rmSync(source, { recursive: true });
      run(snippet('# Read native recovery handoff') + '\ntest "$EXPECTED_SNAPSHOT" = "' + snapshot + '"\n');
      put(join(target, 'recovery-result.json'), native(10));
      put(join(target, 'backup-result.json'), native(10));
      const originalClaims = pvcs(11);
      if (pkg === 'forgejo' && initialState === 'active') {
        originalClaims.items[1].spec.volumeName = null;
        originalClaims.items[1].status.phase = 'Pending';
      }
      put(join(target, 'target-pvc.json'), originalClaims);
      if (pkg === 'forgejo') {
        put(join(target, 'accepted-application.json'), native(10));
        put(join(target, 'accepted-pvc.json'), pvcs(11));
      }
      if (pkg === 'forgejo') {
        // Execute the literal observed-boundary extraction with only kubectl stubbed.
        const receipt = { installation: 'production', instance: 'app', command: 'prepare',
          operation: 'prepare-1', success: true, snapshot };
        const pods = { items: [{ metadata: { ownerReferences: [{ uid: uid(99) }] }, status: {
          containerStatuses: [{ name: 'forgejo', state: { terminated: { exitCode: 0, message: JSON.stringify(receipt) } } }],
        } }] };
        put(join(target, 'pods.json'), pods);
        const extraction = snippet('# Retain the native preparation receipt');
        run('kubectl() { cat "$INSTALL_DIR/pods.json"; }\n' +
          extraction.slice(extraction.indexOf('# Retain the native preparation receipt')), { KUBE_CONTEXT: 'fixture', NS: 'green' });
      }
      const produce = snippet('# Record native accepted or already-active target');
      const badTarget = native(10);
      if (pkg === 'paperless') badTarget.status.operation.result.snapshotID = 'b'.repeat(64);
      else {
        const receiptPath = join(target, 'recovery-receipt.json');
        const receipt = JSON.parse(readFileSync(receiptPath, 'utf8'));
        receipt.snapshot = 'b'.repeat(64);
        put(receiptPath, receipt);
      }
      if (pkg === 'paperless') put(join(target, 'recovery-result.json'), badTarget);
      run(produce, { TARGET_STATE: initialState }, false);
      if (pkg === 'paperless') put(join(target, 'recovery-result.json'), native(10));
      else {
        const receiptPath = join(target, 'recovery-receipt.json');
        const receipt = JSON.parse(readFileSync(receiptPath, 'utf8'));
        receipt.snapshot = snapshot;
        put(receiptPath, receipt);
      }
      if (pkg === 'forgejo') {
        // Same reconstruction, new CR after supported retained-state reinstall.
        // Storage identity must bridge to the original reconstruction, never adoption.
        const currentUID = initialState === 'active' ? 20 : 10;
        put(join(target, 'accepted-application.json'), native(currentUID));
        put(join(target, 'backup-result.json'), native(currentUID));
        const currentClaims = pvcs(11);
        currentClaims.items[0].metadata.uid = uid(80);
        put(join(target, 'accepted-pvc.json'), currentClaims);
        run(produce, { TARGET_STATE: initialState }, false);
        currentClaims.items[0].metadata.uid = uid(11);
        currentClaims.items[0].spec.volumeName = 'rebound-pv';
        put(join(target, 'accepted-pvc.json'), currentClaims);
        run(produce, { TARGET_STATE: initialState }, false);
        put(join(target, 'accepted-pvc.json'), pvcs(11));
        // The first-bind exception is staging-only and requires Pending -> Bound.
        const unboundState = pvcs(11);
        unboundState.items[0].spec.volumeName = null;
        unboundState.items[0].status.phase = 'Pending';
        put(join(target, 'target-pvc.json'), unboundState);
        run(produce, { TARGET_STATE: initialState }, false);
        const invalidStagingPhase = structuredClone(originalClaims);
        invalidStagingPhase.items[1].spec.volumeName = null;
        invalidStagingPhase.items[1].status.phase = 'Lost';
        put(join(target, 'target-pvc.json'), invalidStagingPhase);
        run(produce, { TARGET_STATE: initialState }, false);
        put(join(target, 'target-pvc.json'), originalClaims);
        const currentUnbound = pvcs(11);
        currentUnbound.items[1].status.phase = 'Pending';
        put(join(target, 'accepted-pvc.json'), currentUnbound);
        run(produce, { TARGET_STATE: initialState }, false);
        currentUnbound.items[1].status.phase = 'Bound';
        currentUnbound.items[1].metadata.uid = uid(81);
        put(join(target, 'accepted-pvc.json'), currentUnbound);
        run(produce, { TARGET_STATE: initialState }, false);
        const reboundStaging = pvcs(11);
        reboundStaging.items[1].spec.volumeName = 'rebound-staging-pv';
        put(join(target, 'target-pvc.json'), pvcs(11));
        put(join(target, 'accepted-pvc.json'), reboundStaging);
        run(produce, { TARGET_STATE: initialState }, false);
        put(join(target, 'target-pvc.json'), originalClaims);
        put(join(target, 'accepted-pvc.json'), pvcs(11));
        put(join(target, 'backup-result.json'), native(30));
        run(produce, { TARGET_STATE: initialState }, false);
        put(join(target, 'backup-result.json'), native(currentUID));
      }
      run(produce, { TARGET_STATE: initialState });
      let retained = validateInstallationText(readFileSync(values, 'utf8'));
      assert.equal(retained.valid, true, JSON.stringify(retained.errors));
      assert.doesNotMatch(readFileSync(values, 'utf8'), /must-not-copy|outboundIsolation|recoverySeconds|startedAt/);
      const observed = JSON.parse(run('yq -o=json "$VALUES"'));
      assert.equal(observed.operations.recovery.handoffs.app.target.state, initialState);
      assert.equal(observed.operations.recovery.points.app.final.snapshot, snapshot);
      assert.equal(observed.deployments.candidate.observed.application.uid,
        uid(pkg === 'forgejo' && initialState === 'active' ? 20 : 10));
      rmSync(target, { recursive: true });
      run(snippet('# Read native recovery handoff') + '\ntest "$EXPECTED_SNAPSHOT" = "' + snapshot + '"\n');
      run(snippet('# Record native confirmed activation'));
      retained = validateInstallationText(readFileSync(values, 'utf8'));
      assert.equal(retained.valid, true, JSON.stringify(retained.errors));
      const active = JSON.parse(run('yq -o=json "$VALUES"'));
      assert.equal(active.operations.recovery.handoffs.app.target.state, 'active');
      assert.equal(active.operations.recovery.handoffs.app.target.acceptance.ordinaryAccess, true);
      assert.deepEqual(active.deployments.candidate.observed, observed.deployments.candidate.observed);
      const missingRef = structuredClone(active);
      delete missingRef.deployments.candidate;
      invalid(missingRef, 'semantic', '/operations/recovery/handoffs/app/target/deployment');
      delete active.operations.recovery.handoffs.app.target.acceptance.configuredEffectsExcluded;
      invalid(active, 'schema', '/operations/recovery/handoffs/app/target/acceptance');
    }
  });
}

test('native recovery producers survive disposal of receipts and fresh-shell readback', t => {
  const recoveryPath = new URL('../../bartl-keycloak/RECOVERY.md', import.meta.url);
  if (!existsSync(recoveryPath)) return t.skip('Sibling bartl-keycloak checkout required for native procedure integration');
  if (spawnSync('yq', ['--version']).status !== 0) return t.skip('Mike Farah yq v4 required');
  const work = mkdtempSync(join(tmpdir(), 'recovery-observations-'));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  const values = join(work, 'installation.yaml');
  const record = handoffRecord();
  delete record.deployments.app.observed;
  delete record.operations;
  record.packages.app.chart = 'oci://ghcr.io/bartlapp/bartl-keycloak';
  writeFileSync(values, JSON.stringify(record));
  const source = join(work, 'source');
  const target = join(work, 'clusters/base/applications/app/deployments/candidate');
  mkdirSync(source);
  mkdirSync(target, { recursive: true });
  const native = (directory, prefix, n) => {
    writeFileSync(join(directory, `${prefix}application.json`), JSON.stringify({
      apiVersion: 'keycloak.bartl.sh/v1alpha2', kind: 'KeycloakApplication',
      metadata: { name: 'keycloak', uid: uid(n) }, spec: { secret: 'must-not-copy' },
    }));
    writeFileSync(join(directory, `${prefix}pvc.json`), JSON.stringify({ items: [{
      metadata: { name: 'keycloak-db', uid: uid(n + 1) }, spec: { volumeName: `pvc-${uid(n + 1)}` },
    }] }));
  };
  native(source, 'source-', 1);
  native(target, 'accepted-', 3);
  writeFileSync(join(source, 'backup-result.json'), JSON.stringify({ instance: 'app', installation: 'production', applicationUID: uid(1), snapshotID: 'a'.repeat(64) }));
  const recovery = readFileSync(recoveryPath, 'utf8');
  const snippets = [...recovery.matchAll(/```bash\n([\s\S]*?)```/g)].map(match => match[1]);
  for (const script of snippets) assert.equal(spawnSync('bash', ['-n'], { input: script, encoding: 'utf8' }).status, 0);
  const snippet = marker => {
    const found = snippets.find(block => block.includes(marker));
    assert.ok(found, marker);
    return found;
  };
  const run = (script, env = {}) => {
    const result = spawnSync('bash', ['-euo', 'pipefail', '-c', script], {
      encoding: 'utf8', env: { ...process.env, VALUES: values, ...env },
    });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  };
  const readback = snippet('# Read retained handoff')
    .replace('export WORK_DIR="${WORK_DIR_ROOT:-$HOME/bartl}/acme/acme-installation"', 'export WORK_DIR="$RETAINED_WORK"')
    .replace('export TARGET_INSTANCE=keycloak', 'export TARGET_INSTANCE=app');
  // The original native sequence registers configuration before source retirement.
  const selection = snippet('.deployments[strenv(TARGET_DEPLOYMENT)] = {');
  const registration = selection.slice(selection.indexOf("yq -e '.packages"), selection.indexOf('TARGET_DIR='));
  run(registration, {
    SOURCE_INSTANCE: 'app', TARGET_DEPLOYMENT: 'candidate', TARGET_CLUSTER: 'base',
    TARGET_NAMESPACE: 'green', TARGET_PACKAGE: 'app', TARGET_PACKAGE_VERSION: '1.0.0',
  });
  const configured = JSON.parse(run('yq -o=json "$VALUES"'));
  assert.equal(configured.deployments.candidate.namespace, 'green');
  assert.equal(configured.deployments.candidate.observed, undefined);
  assert.equal(configured.operations.recovery, undefined);
  run(snippet('# Retain source handoff'), {
    SOURCE_DIR: source, SOURCE_DEPLOYMENT: 'app', SOURCE_INSTANCE: 'app',
    SOURCE_CONTEXT: 'retained-source', SOURCE_API: 'https://192.0.2.1:6443', TARGET_DEPLOYMENT: 'candidate',
    RETIRED_AT: '2000-01-01T00:01:00Z', RECOVERY_STARTED_AT: '2000-01-01T00:00:00Z',
  });
  let retained = validateInstallationText(readFileSync(values, 'utf8'));
  assert.equal(retained.valid, true, JSON.stringify(retained.errors));
  assert.doesNotMatch(readFileSync(values, 'utf8'), /must-not-copy/);
  rmSync(source, { recursive: true });
  run(readback + '\ntest "$TARGET_REGISTERED" = true; test "$TARGET_CR_UID" = ""; ' +
    'test "$TARGET_PACKAGE_VERSION" = 1.0.0; test "$(jq -r \'.target // ""\' <<<"$HANDOFF")" = ""; ' +
    'test "$SOURCE_CR_UID" = "' + uid(1) + '"; test "$EXPECTED_SNAPSHOT" = "' + 'a'.repeat(64) + '"\n',
  { RETAINED_WORK: work });
  // Separately exercise the schema's prospective, unregistered-key case.
  const registeredInventory = readFileSync(values, 'utf8');
  const prospective = JSON.parse(run('yq -o=json "$VALUES"'));
  delete prospective.deployments.candidate;
  delete prospective.operations.deployments.candidate;
  writeFileSync(values, JSON.stringify(prospective));
  assert.equal(validateInstallationText(readFileSync(values, 'utf8')).valid, true);
  run(readback + '\ntest "$TARGET_REGISTERED" = false; test "$SOURCE_CR_UID" = "' + uid(1) +
    '"; test "$EXPECTED_SNAPSHOT" = "' + 'a'.repeat(64) + '"\n', { RETAINED_WORK: work });
  writeFileSync(values, registeredInventory);
  run(snippet('# Record accepted target'), { INSTALL_DIR: target, INSTANCE: 'app', DEPLOYMENT: 'candidate' });
  retained = validateInstallationText(readFileSync(values, 'utf8'));
  assert.equal(retained.valid, true, JSON.stringify(retained.errors));
  rmSync(join(target, 'accepted-application.json'));
  rmSync(join(target, 'accepted-pvc.json'));
  const check = '\ntest "$SOURCE_CONTEXT" = retained-source; test "$SOURCE_CR_UID" = "' + uid(1) +
    '"; test "$TARGET_CR_UID" = "' + uid(3) + '"; test "$EXPECTED_SNAPSHOT" = "' + 'a'.repeat(64) +
    '"; test "$TARGET_PACKAGE_VERSION" = 1.0.0; test "$SOURCE_NAMESPACE" = application\n';
  run(readback + check, { RETAINED_WORK: work });
  const sourceAccess = snippet('# Resolve approved source access');
  for (const mode of ['public-exec', 'supplied']) {
    const profile = join(work, `${mode}.kubeconfig`);
    run(readback + check + `
direnv() {
  test "$1" = exec
  test "$2" = "$WORK_DIR/clusters/base"
  shift 2
  KUBECONFIG="$FIXTURE_SOURCE_PROFILE" "$@"
}
` + sourceAccess + '\ntest "$SOURCE_KUBECONFIG" = "$FIXTURE_SOURCE_PROFILE"; test "$SOURCE_CONTEXT" = retained-source\n',
    { RETAINED_WORK: work, FIXTURE_SOURCE_PROFILE: profile, KUBECONFIG: '/wrong-target/config', KUBE_CONTEXT: 'wrong-target' });
  }
  // Source-loss acceptance/readback does not assert unresolved isolation.
  const sourceLoss = JSON.parse(run('yq -o=json "$VALUES"'));
  sourceLoss.operations.recovery.handoffs.app.retirementMethod = 'independent-isolation';
  delete sourceLoss.operations.recovery.handoffs.app.retiredAt;
  writeFileSync(values, JSON.stringify(sourceLoss));
  assert.equal(validateInstallationText(readFileSync(values, 'utf8')).valid, true);
  run(readback + check + '\ntest "$(jq -r \'has("retiredAt")\' <<<"$HANDOFF")" = false\n', { RETAINED_WORK: work });
  sourceLoss.operations.recovery.handoffs.app.retiredAt = '2000-01-01T00:01:00Z';
  writeFileSync(values, JSON.stringify(sourceLoss));
  run(snippet('# Record confirmed activation'), { INSTANCE: 'app', DEPLOYMENT: 'candidate' });
  retained = validateInstallationText(readFileSync(values, 'utf8'));
  assert.equal(retained.valid, true, JSON.stringify(retained.errors));
  run(readback + check, { RETAINED_WORK: work });
  const disposedRecord = JSON.parse(run('yq -o=json "$VALUES"'));
  disposedRecord.operations.recovery.handoffs.app.disposedSource = {
    disposedAt: new Date().toISOString(), cluster: 'base', context: 'retained-source',
    api: 'https://192.0.2.1:6443', namespace: 'application', package: 'app',
    observed: disposedRecord.deployments.app.observed,
  };
  delete disposedRecord.deployments.app;
  writeFileSync(values, JSON.stringify(disposedRecord));
  retained = validateInstallationText(readFileSync(values, 'utf8'));
  assert.equal(retained.valid, true, JSON.stringify(retained.errors));
  run(readback + check, { RETAINED_WORK: work });
  const blocked = spawnSync('bash', ['-euo', 'pipefail', '-c',
    readback + '\ndirenv() { printf "UNEXPECTED_ACCESS\\n"; }\n' + sourceAccess], {
    encoding: 'utf8', env: { ...process.env, RETAINED_WORK: work },
  });
  assert.notEqual(blocked.status, 0, 'Disposed historical source must not resolve live access');
  assert.doesNotMatch(blocked.stdout, /UNEXPECTED_ACCESS/);
});

test('rejects CR-owned runtime values without breaking other packages replica overrides', () => {
  for (const chart of ['oci://ghcr.io/bartlapp/bartl-paperless']) {
    const record = application();
    record.packages.app.chart = chart;
    record.operations = { deployments: { app: { replicas: 0 } } };
    valid(record);
  }
  for (const chart of ['oci://ghcr.io/bartlapp/bartl-keycloak', 'oci://ghcr.io/bartlapp/bartl-restic', 'oci://ghcr.io/bartlapp/bartl-forgejo']) {
    const runtimeOwned = () => {
      const record = application();
      record.packages.app.chart = chart;
      return record;
    };
    valid(runtimeOwned());
    for (const service of [{ running: false }, { replicas: 0 }, { application: { replicas: 2 } }]) {
      const record = runtimeOwned();
      record.services.app = service;
      invalid(record, 'semantic', '/services/app');
    }
    const record = runtimeOwned();
    record.operations = { deployments: { app: { replicas: 0 } } };
    invalid(record, 'semantic', '/operations/deployments/app/replicas');
    record.operations.deployments.app = { ingressEnabled: false, maintenance: true, backupSuspend: true };
    valid(record);
    record.operations.deployments.app = { running: false };
    invalid(record, 'schema', '/operations/deployments/app');
  }
});

test('rejects unknown common fields, malformed observations and implicit ownership', () => {
  const mutations = [
    record => { record.vms.node.configuration.serverTypo = 'cx23'; },
    record => { record.vms.node.observed = { server: { id: false } }; },
    record => { record.vms.node.observed = { primaryIPv4: { id: 12, address: '192.0.2.1' } }; },
    record => { record.vms.node.observed = { primaryIPv4: { id: 12, ownership: 'managed', address: '999.0.0.1' } }; },
    record => { delete record.vms.node.ownership; },
    record => { delete record.clusters.base.ownership; },
    record => { record.clusters.base.observed = { firewalls: { access: { type: 'hetzner', provider: 'cloud', id: 12 } } }; },
    record => { record.providers.cloud.scope = {}; },
    record => { record.providers.cloud.credentials = { token: 'plaintext' }; },
  ];
  for (const mutate of mutations) {
    const record = base();
    mutate(record);
    invalid(record, 'schema', '/');
  }
});

test('requires explicit protected store selection for pass references', () => {
  const record = base();
  record.providers.cloud.credentials = { passEntry: 'providers/cloud' };
  invalid(record, 'semantic', '/providers/cloud/credentials');
  record.credentials = { passStore: 'acme-secrets' };
  valid(record);
});

test('rejects dangling provider, VM, package, instance, cluster and operation targets', () => {
  const cases = [
    [record => { record.vms.node.provider = 'missing'; }, '/vms/node/provider'],
    [record => { record.clusters.base.nodes.missing = { role: 'agent' }; }, '/clusters/base/nodes/missing'],
    [record => { record.deployments.app.package = 'missing'; }, '/deployments/app/package'],
    [record => { record.deployments.app.instance = 'missing'; }, '/deployments/app/instance'],
    [record => { record.deployments.app.cluster = 'missing'; }, '/deployments/app/cluster'],
    [record => { record.operations = { deployments: { missing: { replicas: 0 } } }; }, '/operations/deployments/missing'],
    [record => { record.operations = { recovery: { points: { app: { point: { deployment: 'missing', snapshot: 'snap' } } } } }; }, '/operations/recovery/points/app/point/deployment'],
    [record => { record.operations = { recovery: { points: { missing: { point: { deployment: 'app', snapshot: 'snap' } } } } }; }, '/operations/recovery/points/missing'],
    [record => { record.dns = { root: 'example.test', provider: 'missing' }; }, '/dns/provider'],
  ];
  for (const [mutate, path] of cases) {
    const record = application();
    mutate(record);
    invalid(record, 'semantic', path);
  }
});

test('rejects dangling networks/subnets and cross-provider attachment', () => {
  const record = base();
  record.networks = { private: network() };
  record.vms.node.networkAttachments = { private: { network: 'missing', subnet: 'nodes' } };
  invalid(record, 'semantic', '/vms/node/networkAttachments/private/network');
  record.vms.node.networkAttachments.private.network = 'private';
  record.vms.node.networkAttachments.private.subnet = 'missing';
  invalid(record, 'semantic', '/vms/node/networkAttachments/private/subnet');
  record.vms.node.networkAttachments.private.subnet = 'nodes';
  record.providers.other = { ...hetzner(), scope: { project: 'other-customer' } };
  record.networks.private.provider = 'other';
  invalid(record, 'semantic', '/vms/node/networkAttachments/private/network');
});

test('rejects incompatible provider types and managed cluster subnet targets', () => {
  const record = managed();
  record.providers.aws = hetzner();
  invalid(record, 'semantic', '/clusters/eks/provider');
  const missing = managed();
  missing.clusters.eks.configuration.subnets[1] = 'missing';
  invalid(missing, 'semantic', '/clusters/eks/configuration/subnet');
});

test('rejects duplicate membership, agent-only clusters and duplicate Helm targets', () => {
  const duplicate = base();
  duplicate.clusters.other = structuredClone(duplicate.clusters.base);
  invalid(duplicate, 'semantic', '/clusters/other/nodes/node');
  const noServer = base();
  noServer.clusters.base.nodes.node.role = 'agent';
  invalid(noServer, 'semantic', '/clusters/base/nodes');
  const collision = application();
  collision.deployments.other = { ...collision.deployments.app };
  invalid(collision, 'semantic', '/deployments/other');
});

test('rejects unsafe CIDRs, subnet boundaries and attachment addresses', () => {
  for (const value of ['10.20.0.0/33', '10.20.0.1/16', '999.20.0.0/16']) {
    const record = base();
    record.networks = { private: network() };
    record.networks.private.configuration.cidr = value;
    invalid(record, 'semantic', '/networks/private/configuration/cidr');
  }
  const record = base();
  record.networks = { private: network() };
  record.networks.private.subnets.nodes.cidr = '10.30.0.0/24';
  invalid(record, 'semantic', '/networks/private/subnets/nodes/cidr');
  record.networks.private.subnets.nodes.cidr = '10.20.1.0/24';
  record.vms.node.networkAttachments = { private: { network: 'private', subnet: 'nodes', address: '10.21.1.10' } };
  invalid(record, 'semantic', '/vms/node/networkAttachments/private/address');
});

test('rejects observed attachment mismatches and firewall references across provider scope', () => {
  const record = base();
  record.networks = { private: { ...network(), observed: { id: 42 } } };
  record.vms.node.networkAttachments = { private: { network: 'private', subnet: 'nodes' } };
  record.vms.node.observed = { networkAttachments: { private: { networkId: 43 } } };
  invalid(record, 'semantic', '/vms/node/observed/networkAttachments/private/networkId');
  record.vms.node.observed = { networkAttachments: { missing: { networkId: 42 } } };
  invalid(record, 'semantic', '/vms/node/observed/networkAttachments/missing');
  delete record.vms.node.observed;
  record.providers.other = { ...hetzner(), scope: { project: 'other-project' } };
  record.clusters.base.observed = { firewalls: { access: { type: 'hetzner', provider: 'other', ownership: 'external', id: 55, attachedVms: ['node'] } } };
  invalid(record, 'semantic', '/clusters/base/observed/firewalls/access/attachedVms/0');
});

test('does not attach recovery evidence to a different application instance', () => {
  const record = application();
  record.services.other = {};
  record.operations = { recovery: { points: { other: { latest: { deployment: 'app', snapshot: 'snap' } } } } };
  invalid(record, 'semantic', '/operations/recovery/points/other/latest/deployment');
});

test('requires independent ownership on networks and rejects unsupported managed node membership', () => {
  const record = base();
  record.networks = { private: network() };
  delete record.networks.private.ownership;
  invalid(record, 'schema', '/networks/private');
  const eks = managed();
  eks.clusters.eks.nodes = { invented: { role: 'server' } };
  invalid(eks, 'schema', '/clusters/eks');
});

test('checks network, firewall and DNS operation provider and VM references', () => {
  const record = base();
  record.networks = { private: network() };
  record.networks.private.provider = 'missing';
  invalid(record, 'semantic', '/networks/private/provider');
  delete record.networks;
  record.clusters.base.observed = { firewalls: { access: { type: 'hetzner', provider: 'cloud', ownership: 'managed', id: 12, attachedVms: ['missing'] } } };
  invalid(record, 'semantic', '/clusters/base/observed/firewalls/access/attachedVms/0');
  delete record.clusters.base.observed;
  record.operations = { dns: { app: { type: 'A', address: '192.0.2.1', ttl: 300, provider: 'missing', ownership: 'managed' } } };
  invalid(record, 'semantic', '/operations/dns/app/provider');
});

test('requires retained kubeconfig pass references to select their store explicitly', () => {
  const record = base();
  record.clusters.base.kubeconfig = { context: 'production', credential: { passEntry: 'clusters/base/kubeconfig' } };
  invalid(record, 'semantic', '/clusters/base/kubeconfig/credential');
  record.credentials = { passStore: 'acme-secrets' };
  valid(record);
});

test('rejects overlapping subnets and managed clusters confined to one availability zone', () => {
  const record = base();
  record.networks = { private: network() };
  record.networks.private.subnets.overlap = {
    cidr: '10.20.1.128/25', configuration: { networkZone: 'eu-central', type: 'cloud' },
  };
  invalid(record, 'semantic', '/networks/private/subnets/overlap/cidr');
  const eks = managed();
  eks.networks.vpc.subnets.b.configuration.availabilityZone = 'eu-central-1a';
  invalid(eks, 'semantic', '/clusters/eks/configuration/subnets');
});

test('validates VM and network settings against the referenced provider without duplicate type fields', () => {
  const record = base();
  record.providers.cloud = managed().providers.aws;
  invalid(record, 'semantic', '/vms/node');
  delete record.vms;
  delete record.clusters;
  record.networks = { private: network() };
  invalid(record, 'semantic', '/networks/private');
});

const proxmox = () => ({
  ...base(),
  providers: { cloud: { type: 'proxmox', scope: { node: 'pve-example', sshHost: 'pve-lab' },
    credentials: { file: '/independently retained/ssh/config' } } },
  vms: { node: { provider: 'cloud', ownership: 'managed', configuration: {
    name: 'debian-node', image: 'https://cloud.debian.org/images/cloud/trixie/20261201-0000/debian-13-genericcloud-amd64-20261201-0000.qcow2',
    imageSHA512: 'a'.repeat(128), vmid: 100, cores: 2, memoryMiB: 4096, diskGiB: 32,
    storage: 'local-lvm', bridge: 'vmbr0', ipv4CIDR: '192.0.2.10/24',
    gatewayIPv4: '192.0.2.1', dnsServer: '192.0.2.53',
  } } },
});

test('accepts additive Proxmox desired records and partial native observations', () => {
  const record = proxmox();
  valid(record);
  record.vms.node.observed = { vmid: 101 };
  valid(record); // Actual identity is not silently rewritten to the desired VM ID.
  record.vms.node.observed = { vmid: 101, name: 'actual-name', ipv4: '192.0.2.11',
    smbiosUUID: 'f9c10e54-534e-4ad8-b706-8c790c24b675' };
  valid(record);
  record.clusters.base.ownership = 'external';
  record.vms.node.ownership = 'external';
  valid(record);
});

test('requires every Proxmox setting and closes provider, scope, credentials, VM and observations', () => {
  for (const key of Object.keys(proxmox().vms.node.configuration)) {
    const record = proxmox();
    delete record.vms.node.configuration[key];
    invalid(record, 'schema', '/vms/node');
  }
  for (const target of [
    r => r.providers.cloud, r => r.providers.cloud.scope, r => r.providers.cloud.credentials,
    r => r.vms.node, r => r.vms.node.configuration,
    r => (r.vms.node.observed = {}),
  ]) {
    const record = proxmox();
    target(record).unknown = 'rejected';
    invalid(record, 'schema', '/');
  }
  for (const credentials of [{ file: '../escape/config' }, { environment: 'PVE_TOKEN' }, { file: '/config', token: 'not-allowed' }]) {
    const record = proxmox();
    record.providers.cloud.credentials = credentials;
    invalid(record, 'schema', '/providers/cloud');
  }
  const relative = proxmox();
  relative.providers.cloud.credentials.file = 'proxmox-admin.config';
  valid(relative);
});

test('rejects invalid Proxmox sizing, image selection and native identity', () => {
  for (const [field, value] of [
    ['vmid', 99], ['vmid', '100'], ['cores', 0], ['memoryMiB', 0], ['diskGiB', 1.5],
    ['imageSHA512', 'A'.repeat(128)], ['imageSHA512', 'a'.repeat(127)], ['imageSHA512', 'a'.repeat(129)],
    ['imageSHA256', 'a'.repeat(64)],
    ['image', 'debian-13'], ['image', 'https://cloud.debian.org/images/cloud/trixie/latest/debian-13-genericcloud-amd64.qcow2'],
    ['gatewayIPv4', '999.0.0.1'], ['dnsServer', '::1'],
  ]) {
    const record = proxmox();
    record.vms.node.configuration[field] = value;
    invalid(record, 'schema', '/vms/node');
  }
  for (const observed of [{ vmid: 99 }, { smbiosUUID: 'not-a-uuid' }, { ipv4: '::1' }, { server: { id: 100 } }]) {
    const record = proxmox();
    record.vms.node.observed = observed;
    invalid(record, 'schema', '/vms/node');
  }
  for (const value of ['192.0.2.10/33', '999.0.2.10/24', '192.0.2/24', '192.0.002.10/24']) {
    const record = proxmox();
    record.vms.node.configuration.ipv4CIDR = value;
    invalid(record, 'semantic', '/vms/node/configuration/ipv4CIDR');
  }
});

test('matches Proxmox VM profiles without creating a Proxmox network resource profile', () => {
  let record = proxmox();
  record.providers.cloud = hetzner();
  invalid(record, 'semantic', '/vms/node');
  record = base();
  record.providers.cloud = proxmox().providers.cloud;
  invalid(record, 'semantic', '/vms/node');
  record = proxmox();
  record.networks = { private: network() };
  invalid(record, 'semantic', '/networks/private');
});

test('validates optional retained Proxmox guest admission networks', () => {
  const record = proxmox();
  valid(record);
  record.vms.node.configuration.allowedIPv4CIDRs = ['192.168.178.0/24', '10.10.10.0/24', '192.0.2.10/32'];
  valid(record);
  for (const value of [[], ['192.0.2.0/24', '192.0.2.0/24'], ['::/0'], '192.0.2.0/24']) {
    record.vms.node.configuration.allowedIPv4CIDRs = value;
    invalid(record, 'schema', '/vms/node');
  }
  for (const value of ['192.0.2.1/24', '192.0.2.0/33', '999.0.0.0/24', '192.0.2/24', '192.000.2.0/24']) {
    record.vms.node.configuration.allowedIPv4CIDRs = [value];
    invalid(record, 'semantic', '/vms/node/configuration/allowedIPv4CIDRs/0');
  }
});

test('accepts explicit pass-backed public kubeconfig profiles without changing legacy access', () => {
  const record = base();
  record.credentials = { passStore: 'production-secrets' };
  record.clusters.base.kubeconfig = {
    context: 'acme-production-base',
    profile: 'clusters/base/access profile.yaml',
    credential: { passEntry: 'clusters/base/exec-credential' },
  };
  record.clusters.base.observed = { api: { endpoint: 'https://base.example:6443' } };
  valid(record);
  for (const profile of ['', '/absolute/config', '../other/config', 'clusters/../../other', 'clusters/base/..', 'clusters/base\nconfig']) {
    const changed = structuredClone(record);
    changed.clusters.base.kubeconfig.profile = profile;
    invalid(changed, 'schema', '/clusters/base/kubeconfig/profile');
  }
  for (const credential of [undefined, { file: '/private/kubeconfig' }, { environment: 'KUBECONFIG' }]) {
    const changed = structuredClone(record);
    changed.clusters.base.kubeconfig.credential = credential;
    invalid(changed, 'schema', '/clusters/base/kubeconfig');
  }
  const noStore = structuredClone(record);
  delete noStore.credentials;
  invalid(noStore, 'semantic', '/clusters/base/kubeconfig/credential');
  delete record.clusters.base.kubeconfig.profile;
  valid(record);
  record.clusters.base.kubeconfig.credential = { file: '/private/kubeconfig' };
  valid(record);
});

test('named protected inputs validate owners, consumers, store and destinations', () => {
  const record = application();
  record.credentials = { passStore: 'acme-secrets' };
  record.protectedInputs = { admin: {
    owner: { kind: 'service', id: 'app' }, purpose: 'Recovery administrator',
    credential: { passEntry: 'administration/app/password' },
    consumers: [{ kind: 'deployment', id: 'app' }],
    destination: { file: 'applications/app/protected/password' },
  } };
  valid(record);
  for (const change of [
    r => delete r.credentials,
    r => { r.credentials.passStore = '../other'; },
    r => { r.protectedInputs.admin.owner.id = 'absent'; },
    r => { r.protectedInputs.admin.consumers[0].id = 'absent'; },
    r => { r.protectedInputs.admin.credential.passEntry = '../other'; },
    r => { r.protectedInputs.admin.credential.passEntry = 'administration/'; },
    r => { r.protectedInputs.copy = structuredClone(r.protectedInputs.admin); },
    r => { r.protectedInputs.admin.destination = { environment: 'KUBECONFIG' }; },
    r => { r.protectedInputs.admin.destination = { file: 'installation.yaml' }; },
    r => { r.protectedInputs.admin.destination = { environment: 'IFS' }; },
    r => { r.protectedInputs.copy = { ...structuredClone(r.protectedInputs.admin), destination: { file: 'applications/app/protected' } }; },
    r => { r.sshAccess = { identities: { admin: { publicKey: 'ssh-ed25519 AAAA', publicKeyFile: 'applications/app/protected/password/pub' } }, endpoints: {} }; },
  ]) {
    const changed = structuredClone(record); change(changed);
    assert.equal(validateInstallation(changed).valid, false);
  }
  for (const file of ['/absolute', '../escape', 'a/../escape', 'a//file', '.envrc', 'a/.git/config']) {
    const changed = structuredClone(record); changed.protectedInputs.admin.destination.file = file;
    assert.equal(validateInstallation(changed).valid, false, file);
  }
});

test('typed SSH, storage, issuer and host references reject ambiguity', () => {
  const record = application();
  record.sshAccess = { identities: { admin: { publicKey: 'ssh-ed25519 AAAA', publicKeyFile: 'administrator.pub' } },
    endpoints: { guest: { owner: { kind: 'vm', id: 'node' }, aliases: ['c1n1', 'base-node1'],
      host: '192.0.2.1', user: 'debian', identity: 'admin',
      configFile: 'clusters/base/base/ssh.config' } } };
  record.storage = { state: { deployment: 'app', name: 'state', size: '20Gi', accessModes: ['ReadWriteOnce'] } };
  valid(record);
  for (const change of [
    r => { r.sshAccess.endpoints.guest.identity = 'missing'; },
    r => { r.sshAccess.endpoints.guest.owner.id = 'missing'; },
    r => { r.sshAccess.endpoints.copy = structuredClone(r.sshAccess.endpoints.guest); },
    r => { r.storage.state.deployment = 'missing'; },
    r => { r.storage.copy = structuredClone(r.storage.state); },
    r => { r.certificateAuthorities = { bad: { certificates: '-----BEGIN PRIVATE KEY-----', files: ['ca.crt'] } }; },
    r => { r.serviceAccess = { app: { ssh: { host: 'git.example', port: 2222 } } }; },
    r => { r.sshAccess.identities.admin.publicKeyFile = 'ssh.config'; },
    r => { r.sshAccess.identities.admin.publicKeyFile = 'ssh.config/child'; },
    r => { r.sshAccess.endpoints.guest.hostKeys = ['ssh-ed25519 AAAA']; },
    r => { r.sshAccess.endpoints.guest.knownHostsFile = 'clusters/base/known_hosts'; },
  ]) {
    const changed = structuredClone(record); change(changed);
    assert.equal(validateInstallation(changed).valid, false);
  }
});

test('portable generated destinations preserve retained control files and reject case-only conflicts', () => {
  const record = application();
  record.credentials = { passStore: 'test-secrets' };
  record.protectedInputs = { admin: { owner: { kind: 'service', id: 'app' }, purpose: 'Administrator',
    credential: { passEntry: 'admin/password' }, destination: { file: 'protected/password' } } };
  record.sshAccess = { identities: { admin: { publicKey: 'ssh-ed25519 AAAA', publicKeyFile: 'administrator.pub' } },
    endpoints: { guest: { owner: { kind: 'vm', id: 'node' }, aliases: ['c1n1'],
      host: '192.0.2.1', user: 'debian', identity: 'admin',
      configFile: 'clusters/base/ssh.config' } } };
  valid(record);
  for (const file of ['.gitignore', 'README.md', 'AGENTS.md', 'INSTALLATION.YAML',
    '.ENVRC', '.GIT/config', '.GITIGNORE', 'nested/Readme.MD', 'nested/Agents.md',
    'SSH.CONFIG', 'Ssh.Config/child']) {
    for (const destination of ['public', 'protected']) {
      const changed = structuredClone(record);
      if (destination === 'public') changed.sshAccess.identities.admin.publicKeyFile = file;
      else changed.protectedInputs.admin.destination.file = file;
      assert.equal(validateInstallation(changed).valid, false, `${destination}: ${file}`);
    }
  }
  for (const file of ['PROTECTED/PASSWORD', 'Protected/Password/child', 'PROTECTED']) {
    const changed = structuredClone(record);
    changed.sshAccess.identities.admin.publicKeyFile = file;
    assert.equal(validateInstallation(changed).valid, false, file);
  }
  const shared = structuredClone(record);
  shared.sshAccess.endpoints.second = { ...structuredClone(shared.sshAccess.endpoints.guest),
    aliases: ['c1n2'] };
  valid(shared); // Identical spellings intentionally group endpoints in one config.
  shared.sshAccess.endpoints.second.configFile = 'CLUSTERS/BASE/SSH.CONFIG';
  assert.equal(validateInstallation(shared).valid, false, 'case-only config grouping is ambiguous');
});

test('TLS selections retain explicit issuer and provider inputs without filling defaults', () => {
  const record = application();
  record.tls = { primary: { cluster: 'base',
    issuer: { name: 'issuer', server: 'https://acme.example/directory', accountSecret: 'account', dnsZones: ['example.com'] },
    webhook: { provider: 'hostingde', release: 'dns-webhook', namespace: 'system',
      chart: 'cert-manager-lego-webhook', repository: 'https://yxwuxuanl.github.io/cert-manager-lego-webhook/',
      version: '1.6.2', groupName: 'lego.dns-solver',
      solverName: 'lego-solver', credentialSecret: 'dns', credentialKeys: { apiKey: 'HOSTINGDE_API_KEY' } } } };
  const before = structuredClone(record);
  valid(record);
  assert.deepEqual(record, before);
  for (const change of [
    r => { r.tls.primary.cluster = 'missing'; },
    r => { delete r.tls.primary.issuer.accountSecret; },
    r => { delete r.tls.primary.webhook.version; },
    r => { r.tls.primary.webhook.credentialKeys = {}; },
    r => { r.tls.primary.webhook.credentialKeys = { publicKey: 'public', secretKey: 'private' }; },
    r => { r.tls.primary.webhook.provider = 'other'; },
    r => { r.tls.primary.webhook.credentialKeys.apiKey = 'WRONG_KEY'; },
    r => { r.tls.primary.webhook.credentialSecret = 'account'; },
    r => { r.tls.primary.webhook.apiUrl = 'https://dns.example/api'; },
    r => { r.tls.primary.webhook.provider = 'desec'; },
    r => { r.tls.primary.webhook.provider = 'united-domains'; },
    r => { delete r.tls.primary.webhook.repository; },
    r => { r.tls.primary.webhook.version = '1.6.3'; },
    r => { r.tls.primary.webhook.groupName = 'other.example'; },
    r => { r.tls.primary.webhook.solverName = 'other'; },
    r => { r.tls.primary.webhook.imageTag = 'unreviewed'; },
  ]) {
    const changed = structuredClone(record); change(changed);
    assert.equal(validateInstallation(changed).valid, false);
  }
});

test('hosting.de DNS references retain runtime credential custody without a TLS requirement', () => {
  const record = identity();
  record.credentials = { passStore: 'installation-secrets' };
  record.providers = { dns: { type: 'hostingde', scope: { zone: 'example.org' },
    credentials: { passEntry: 'providers/dns-runtime' } } };
  record.dns = { root: 'example.org', provider: 'dns' };
  record.operations = { dns: { 'app.example.org': { type: 'A', address: '192.0.2.10', ttl: 300, provider: 'dns', ownership: 'managed' } } };
  valid(record);
  for (const type of ['desec', 'united-domains']) {
    const changed = structuredClone(record);
    changed.providers.dns.type = type;
    assert.equal(validateInstallation(changed).valid, false);
  }
});

test('Proxmox host facts remain typed optional observations', () => {
  const record = proxmox();
  record.hostFacts = { cloud: { hardwareModel: 'fixture', storage: { pool: 'local', layout: 'single-disk', redundant: false },
    network: { managementIPv4CIDR: '192.0.2.10/24', ipv4Forwarding: false, bridgePhysicalPorts: [] },
    power: { lidSwitch: 'ignore', consoleBlankSeconds: 0 } } };
  valid(record);
  for (const change of [
    r => { r.hostFacts.cloud.storage.redundant = true; },
    r => { r.hostFacts.missing = r.hostFacts.cloud; },
    r => { r.hostFacts.cloud.power.lidSwitch = 'invented'; },
  ]) {
    const changed = structuredClone(record); change(changed);
    assert.equal(validateInstallation(changed).valid, false);
  }
});

test('rejects unsupported guest locale configuration instead of silently ignoring it', () => {
  const record = proxmox();
  record.vms.node.configuration.locale = { lang: 'en_US.UTF-8', generated: ['en_US.UTF-8 UTF-8'] };
  invalid(record, 'schema', '/vms/node/configuration');
});

test('inline access and public CA bundles are closed and certificate-only', () => {
  const generated = spawnSync('openssl', ['req', '-x509', '-newkey', 'ec', '-pkeyopt',
    'ec_paramgen_curve:prime256v1', '-nodes', '-subj', '/CN=fixture.invalid',
    '-days', '1', '-keyout', '/dev/null'], { encoding: 'utf8' });
  assert.equal(generated.status, 0, generated.stderr);
  const pem = generated.stdout;
  const record = base();
  record.credentials = { passStore: 'test-secrets' };
  record.clusters.base.kubeconfig = { context: 'acme-production-base',
    access: { certificateAuthorityData: Buffer.from(pem).toString('base64'), namespace: 'system', interactiveMode: 'IfAvailable' },
    credential: { passEntry: 'clusters/base/exec' } };
  record.clusters.base.observed = { api: { endpoint: 'https://base.example:6443' } };
  record.certificateAuthorities = { repository: { certificates: pem + pem, files: ['repo/ca.crt', 'other/ca.crt'] } };
  valid(record);
  for (const change of [
    r => { r.clusters.base.kubeconfig.profile = 'access.yaml'; },
    r => { r.clusters.base.kubeconfig.access.interactiveMode = 'Always'; },
    r => { r.clusters.base.kubeconfig.access.token = 'plaintext'; },
    r => { r.clusters.base.kubeconfig.access.certificateAuthorityData = Buffer.from('not a certificate').toString('base64'); },
    r => { r.certificateAuthorities.repository.certificates += '\n-----BEGIN PRIVATE KEY-----\n'; },
    r => { r.certificateAuthorities.repository.files.push('installation.yaml'); },
    r => { delete r.clusters.base.observed; },
    r => { delete r.clusters.base.kubeconfig.credential; },
    r => { r.clusters.base.kubeconfig.credential = { file: '/protected/credential' }; },
    r => { r.certificateAuthorities.repository.files.push('ssh.config'); },
  ]) {
    const changed = structuredClone(record); change(changed);
    assert.equal(validateInstallation(changed).valid, false);
  }
});

test('repository locations retain native branch selections without embedded credentials', () => {
  const record = identity();
  record.repositoryLocations = { installation: { url: 'https://git.example/group/install.git', branch: 'work/customer' },
    secrets: { url: 'ssh://git@git.example/group/protected.git', branch: 'custody' } };
  valid(record);
  for (const branch of ['../other', 'main.lock', 'branch..name', 'refs//bad', '-option', 'a:other', 'a[bad', '@']) {
    const changed = structuredClone(record); changed.repositoryLocations.secrets.branch = branch;
    assert.equal(validateInstallation(changed).valid, false, branch);
  }
  record.repositoryLocations.secrets.url = 'https://user:password@git.example/protected.git';
  invalid(record, 'semantic', '/repositoryLocations/secrets/url');
});

test('local encrypted-store retention needs no remote metadata but specified locations must be complete', () => {
  const record = { ...identity(), credentials: { passStore: 'retained-secrets' } };
  valid(record);
  const location = { url: 'ssh://git@git.example/install.git', branch: 'handover' };
  for (const repositoryLocations of [
    null, {}, { installation: location }, { secrets: location },
    { installation: { branch: 'handover' }, secrets: location },
    { installation: location, secrets: { url: '' , branch: 'handover' } },
    { installation: location, secrets: { url: location.url } },
    { installation: location, secrets: { ...location, branch: '' } },
    { installation: location, secrets: { ...location, extra: true } },
  ]) {
    invalid({ ...record, repositoryLocations }, 'schema', '/repositoryLocations');
  }
  const withRemotes = { ...record, repositoryLocations: { installation: location, secrets: location } };
  valid(withRemotes);
  for (const branch of ['../other', 'main.lock', 'branch..name', 'refs//bad', '-option', 'a:other', 'a[bad', '@']) {
    const changed = structuredClone(withRemotes);
    changed.repositoryLocations.secrets.branch = branch;
    assert.equal(validateInstallation(changed).valid, false, branch);
  }
  for (const url of ['https://user:password@git.example/secrets.git', 'ssh://user:password@git.example/secrets.git']) {
    const changed = structuredClone(withRemotes);
    changed.repositoryLocations.secrets.url = url;
    invalid(changed, 'semantic', '/repositoryLocations/secrets/url');
  }
});

test('inventory metadata avoids package-reserved legacy root keys without renaming service fields', () => {
  // Focused fixtures for Forgejo 0.4.0 / Restic 0.5.0 root exclusions, not
  // substitutes for validating each selected chart's complete service schema.
  const packageRoot = new Ajv().compile({
    type: 'object', additionalProperties: true, properties: { ssh: false, repositories: false },
  });
  const record = identity();
  record.sshAccess = { identities: {}, endpoints: {} };
  record.repositoryLocations = {
    installation: { url: 'https://git.example/group/install.git', branch: 'installation' },
    secrets: { url: 'https://git.example/group/secrets.git', branch: 'custody' },
  };
  record.services = { forgejo: {}, restic: { repositories: { archive: {} } } };
  valid(record);
  assert.equal(packageRoot(record), true);
  assert.equal(packageRoot({ ...record, ssh: record.sshAccess }), false);
  assert.equal(packageRoot({ ...record, repositories: record.repositoryLocations }), false);
  invalid({ ...record, ssh: record.sshAccess }, 'schema', '/');
  invalid({ ...record, repositories: record.repositoryLocations }, 'schema', '/');
});
