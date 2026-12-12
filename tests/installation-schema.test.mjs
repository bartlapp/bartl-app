// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import Ajv from 'ajv';
import { validateInstallation, validateInstallationText } from '../scripts/validate-installation.mjs';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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

test('access-only externally administered clusters need no infrastructure metadata', () => {
  const record = identity();
  record.clusters = { supplied: {
    management: 'external', ownership: 'external',
    kubeconfig: { context: 'acme-production-supplied' },
    observed: { api: { endpoint: 'https://supplied.example:6443' } },
  } };
  valid(record);
  for (const change of [
    cluster => { cluster.ownership = 'managed'; },
    cluster => { delete cluster.ownership; },
    cluster => { cluster.nodes = { invented: { role: 'server' } }; },
    cluster => { cluster.provider = 'invented'; },
    cluster => { cluster.configuration = { distribution: 'k3s' }; },
    cluster => { cluster.observed.firewalls = {}; },
    cluster => { delete cluster.kubeconfig; },
    cluster => { delete cluster.observed.api; },
  ]) {
    const changed = structuredClone(record); change(changed.clusters.supplied);
    invalid(changed, 'schema', '/clusters/supplied');
  }
  const placed = application();
  placed.clusters.supplied = record.clusters.supplied;
  placed.deployments.app.cluster = 'supplied';
  valid(placed);
  placed.deployments.app.cluster = 'missing';
  invalid(placed, 'semantic', '/deployments/app/cluster');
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
    deployments: { candidate: { ingressEnabled: false, maintenance: true } },
    recovery: { points: { app: { latest: { deployment: 'app', snapshot: 'snapshot-123' } } } },
  };
  valid(record);
});

test('retains selected recovery inputs without execution or acceptance state', () => {
  const record = application();
  record.operations = { recovery: { points: { app: {
    selected: { deployment: 'app', snapshot: 'a'.repeat(64) },
  } } } };
  valid(record);
  for (const field of ['startedAt', 'retiredAt', 'target', 'acceptance', 'disposedSource']) {
    const changed = structuredClone(record);
    changed.operations.recovery.points.app.selected[field] = {};
    invalid(changed, 'schema', '/operations/recovery/points/app/selected');
  }
  record.operations.recovery.handoffs = {};
  invalid(record, 'schema', '/operations/recovery');
  delete record.operations.recovery.handoffs;
  record.deployments.app.observed = {};
  invalid(record, 'schema', '/deployments/app');
});

test('selected recovery inputs survive a fresh native read without receipt files', t => {
  if (spawnSync('yq', ['--version']).status !== 0) return t.skip('Mike Farah yq v4 required');
  const work = mkdtempSync(join(tmpdir(), 'recovery-inputs-'));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  const values = join(work, 'installation.yaml');
  const record = application();
  record.operations = { recovery: { points: { app: {
    selected: { deployment: 'app', snapshot: 'a'.repeat(64) },
  } } } };
  writeFileSync(values, JSON.stringify(record));
  const result = spawnSync('bash', ['-euo', 'pipefail', '-c', `
    RECOVERY_DEPLOYMENT=$(yq -er '.operations.recovery.points[strenv(INSTANCE)].selected.deployment' "$VALUES")
    EXPECTED_SNAPSHOT=$(yq -er '.operations.recovery.points[strenv(INSTANCE)].selected.snapshot' "$VALUES")
    test "$(DEPLOYMENT="$RECOVERY_DEPLOYMENT" yq -er '.deployments[strenv(DEPLOYMENT)].instance' "$VALUES")" = "$INSTANCE"
    printf '%s|%s' "$RECOVERY_DEPLOYMENT" "$EXPECTED_SNAPSHOT"
  `], { encoding: 'utf8', env: { ...process.env, VALUES: values, INSTANCE: 'app' } });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, 'app|' + 'a'.repeat(64));
  assert.deepEqual(validateInstallationText(readFileSync(values, 'utf8')), { valid: true, errors: [] });
});

test('source disposal preserves a selected target reconstruction input without a tombstone', () => {
  const record = application();
  record.deployments.candidate = { ...record.deployments.app, namespace: 'green' };
  record.operations = { recovery: { points: { app: {
    selected: { deployment: 'app', snapshot: 'a'.repeat(64) },
    candidate: { deployment: 'candidate', snapshot: 'b'.repeat(64) },
  } } } };
  valid(record);
  delete record.deployments.app;
  invalid(record, 'semantic', '/operations/recovery/points/app/selected/deployment');
  record.operations.recovery.points.app.selected.deployment = 'candidate';
  valid(record);
  assert.deepEqual(record.operations.recovery.points.app.candidate,
    { deployment: 'candidate', snapshot: 'b'.repeat(64) });
  assert.deepEqual(record.operations.recovery.points.app.selected,
    { deployment: 'candidate', snapshot: 'a'.repeat(64) });
  delete record.deployments.candidate;
  invalid(record, 'semantic', '/operations/recovery/points/app');
  delete record.operations.recovery.points.app;
  valid(record);
});

for (const pkg of ['forgejo', 'paperless']) {
  test(pkg + ' native reconstruction checks preserve identity and storage without an inventory ledger', t => {
    const readme = new URL('../../bartl-' + pkg + '/README.md', import.meta.url);
    if (!existsSync(readme)) return t.skip('Sibling package checkout required');
    if (spawnSync('yq', ['--version']).status !== 0) return t.skip('Mike Farah yq v4 required');
    const snippets = [...readFileSync(readme, 'utf8').matchAll(/```bash\n([\s\S]*?)```/g)].map(match => match[1]);
    const check = snippets.find(block => block.includes('# Compare native reconstruction'));
    assert.ok(check, 'Native reconstruction comparison must remain executable');
    const work = mkdtempSync(join(tmpdir(), pkg + '-native-recovery-'));
    t.after(() => rmSync(work, { recursive: true, force: true }));
    const values = join(work, 'installation.yaml');
    const record = application();
    record.operations = { recovery: { points: { app: {
      selected: { deployment: 'app', snapshot: 'a'.repeat(64) },
    } } } };
    writeFileSync(values, JSON.stringify(record));
    const uid = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
    const native = n => ({
      apiVersion: pkg + '.bartl.sh/v1alpha2', kind: pkg === 'forgejo' ? 'ForgejoApplication' : 'PaperlessApplication',
      metadata: { name: pkg, namespace: 'application', uid: uid(n) },
      spec: { identity: { instance: 'app', installation: 'production' },
        ...(pkg === 'forgejo' ? { claim: 'state', stagingClaim: 'staging' } :
          { claims: { storage: 'state', database: 'database', broker: 'broker', staging: 'staging' } }) },
      status: { operation: { id: 'prepare-1', jobUID: uid(99), phase: 'Succeeded', result: {
        state: 'Recovery', applicationUID: uid(n), operation: 'prepare-1', snapshotID: 'a'.repeat(64),
      } }, backup: pkg === 'forgejo' ? { success: true, snapshot: 'a'.repeat(64) } :
        { phase: 'Published', snapshotID: 'a'.repeat(64) } },
    });
    const claims = () => ({ items: (pkg === 'forgejo' ? ['state', 'staging'] : ['state', 'database', 'broker', 'staging'])
      .map((name, i) => ({ metadata: { name, uid: uid(i + 2) },
        spec: { volumeName: 'pvc-' + uid(i + 2) }, status: { phase: 'Bound' } })) });
    const put = (name, data) => writeFileSync(join(work, name), JSON.stringify(data));
    const receipt = () => ({ installation: 'production', instance: 'app', command: 'prepare',
      operation: 'prepare-1', success: true, snapshot: 'a'.repeat(64) });
    const reset = () => {
      put('recovery-result.json', native(1));
      put('backup-result.json', native(1));
      put('accepted-application.json', native(1));
      put('target-pvc.json', claims());
      put('accepted-pvc.json', claims());
      put('live-pvc.json', claims());
      put('recovery-receipt.json', receipt());
    };
    const run = (success = true) => {
      const result = spawnSync('bash', ['-euo', 'pipefail', '-c',
        'kubectl() { cat "$INSTALL_DIR/live-pvc.json"; }\n' + check], {
        encoding: 'utf8', env: { ...process.env, VALUES: values, INSTANCE: 'app',
          DEPLOYMENT: 'app', INSTALL_DIR: work, KUBE_CONTEXT: 'fixture', NS: 'application' },
      });
      if (success) assert.equal(result.status, 0, result.stderr);
      else assert.notEqual(result.status, 0, 'Invalid native binding must fail');
    };
    reset(); run();
    for (const mutate of [
      () => { const app = native(1); app.spec.identity.installation = 'foreign'; put('recovery-result.json', app); },
      () => put('backup-result.json', native(30)),
      () => { const current = claims(); current.items[0].metadata.uid = uid(80);
        put(pkg === 'forgejo' ? 'accepted-pvc.json' : 'live-pvc.json', current); },
      () => { const current = claims(); current.items[0].spec.volumeName = 'rebound-pv';
        put(pkg === 'forgejo' ? 'accepted-pvc.json' : 'live-pvc.json', current); },
      () => { const current = claims(); current.items[0].status.phase = 'Pending';
        put(pkg === 'forgejo' ? 'accepted-pvc.json' : 'live-pvc.json', current); },
      () => {
        if (pkg === 'forgejo') { const bad = receipt(); bad.snapshot = 'b'.repeat(64); put('recovery-receipt.json', bad); }
        else { const app = native(1); app.status.operation.result.snapshotID = 'b'.repeat(64); put('recovery-result.json', app); }
      },
    ]) { reset(); mutate(); run(false); }
    if (pkg === 'forgejo') {
      // Supported retained-state reinstall changes the CR UID, never storage identity.
      reset(); put('accepted-application.json', native(20)); put('backup-result.json', native(20)); run();
      const original = claims();
      original.items[1].spec.volumeName = null;
      original.items[1].status.phase = 'Pending';
      put('target-pvc.json', original); run();
      original.items[1].status.phase = 'Lost';
      put('target-pvc.json', original); run(false);
      reset();
      const unboundState = claims();
      unboundState.items[0].spec.volumeName = null;
      unboundState.items[0].status.phase = 'Pending';
      put('target-pvc.json', unboundState); run(false);
      reset();
      const changedStaging = claims();
      changedStaging.items[1].metadata.uid = uid(81);
      put('accepted-pvc.json', changedStaging); run(false);
      reset();
      const reboundStaging = claims();
      reboundStaging.items[1].spec.volumeName = 'rebound-staging-pv';
      put('accepted-pvc.json', reboundStaging); run(false);
      const extraction = snippets.find(block => block.includes('# Retain the native preparation receipt'));
      assert.ok(extraction);
      const pods = { items: [{ metadata: { ownerReferences: [{ uid: uid(99) }] }, status: {
        containerStatuses: [{ name: 'forgejo', state: { terminated: { exitCode: 0, message: JSON.stringify(receipt()) } } }],
      } }] };
      put('pods.json', pods);
      const extracted = spawnSync('bash', ['-euo', 'pipefail', '-c',
        'kubectl() { cat "$INSTALL_DIR/pods.json"; }\n' +
        extraction.slice(extraction.indexOf('# Retain the native preparation receipt'))], {
        encoding: 'utf8', env: { ...process.env, INSTALL_DIR: work, KUBE_CONTEXT: 'fixture', NS: 'application' },
      });
      assert.equal(extracted.status, 0, extracted.stderr);
      assert.deepEqual(JSON.parse(readFileSync(join(work, 'recovery-receipt.json'), 'utf8')), receipt());
    }
    assert.deepEqual(JSON.parse(readFileSync(values, 'utf8')), record, 'Native checks must not create retained status');
  });
}

test('rejects runtime intent in deployment overrides for every package', () => {
  for (const chart of ['oci://ghcr.io/bartlapp/bartl-keycloak', 'oci://ghcr.io/bartlapp/bartl-restic',
    'oci://ghcr.io/bartlapp/bartl-forgejo', 'oci://ghcr.io/bartlapp/bartl-paperless']) {
    for (const field of ['running', 'replicas']) {
      const record = application();
      record.packages.app.chart = chart;
      record.operations = { deployments: { app: { [field]: field === 'replicas' ? 0 : false } } };
      invalid(record, 'schema', '/operations/deployments/app');
    }
  }
});

test('rejects CR-owned service runtime values and accepts supported static overrides', () => {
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
    invalid(record, 'schema', '/operations/deployments/app');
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
    [record => { record.operations = { deployments: { missing: { ingressEnabled: false } } }; }, '/operations/deployments/missing'],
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
  relative.providers.cloud.credentials.file = 'ssh.config';
  invalid(relative, 'semantic', '/providers/cloud/credentials/file');
  relative.sshAccess = { endpoints: { provider: { owner: { kind: 'provider', id: 'cloud' },
    aliases: ['pve-lab'], host: 'pve.example.invalid', user: 'root' } } };
  valid(relative);
  relative.providers.cloud.credentials.file = 'proxmox-admin.config';
  invalid(relative, 'schema', '/providers/cloud');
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

test('requires a closed kubeconfig shape and paired inline access and credential', () => {
  const record = base();
  record.credentials = { passStore: 'production-secrets' };
  record.clusters.base.kubeconfig = { context: 'acme-production-base' };
  valid(record); // Bootstrap and independently supplied native kubeconfig.
  for (const fields of [
    { unexpected: true },
    { credential: { passEntry: 'clusters/base/exec' } },
    { credential: { file: '/private/credential' } },
    { credential: { environment: 'ACCESS_CREDENTIAL' } },
  ]) {
    const changed = structuredClone(record);
    Object.assign(changed.clusters.base.kubeconfig, fields);
    invalid(changed, 'schema', '/clusters/base/kubeconfig');
  }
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
    r => { r.protectedInputs.admin.destination = { file: 'known_hosts' }; },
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
  record.sshAccess = { endpoints: { guest: { owner: { kind: 'vm', id: 'node' }, aliases: ['c1n1', 'base-node1'],
      host: '192.0.2.1', user: 'debian' } } };
  record.storage = { state: { deployment: 'app', name: 'state', size: '20Gi', accessModes: ['ReadWriteOnce'] } };
  valid(record);
  for (const change of [
    r => { r.sshAccess.endpoints.guest.privateKeyFile = 'relative-key'; },
    r => { r.sshAccess.endpoints.guest.privateKeyFile = null; },
    r => { r.sshAccess.endpoints.guest.port = null; },
    r => { r.sshAccess.endpoints.guest.owner.id = 'missing'; },
    r => { r.sshAccess.endpoints.copy = structuredClone(r.sshAccess.endpoints.guest); },
    r => { r.storage.state.deployment = 'missing'; },
    r => { r.storage.copy = structuredClone(r.storage.state); },
    r => { r.certificateAuthorities = { bad: { certificates: '-----BEGIN PRIVATE KEY-----', files: ['ca.crt'] } }; },
    r => { r.serviceAccess = { app: { ssh: { host: 'git.example', port: 2222 } } }; },
    r => { r.sshAccess.identities = { admin: { publicKey: 'ssh-ed25519 AAAA', publicKeyFile: 'administrator.pub' } }; },
    r => { r.sshAccess.endpoints.guest.configFile = 'guest/ssh.config'; },
    r => { r.sshAccess.endpoints.guest.hostKeys = ['ssh-ed25519 AAAA']; },
    r => { r.sshAccess.endpoints.guest.knownHostsFile = 'clusters/base/known_hosts'; },
  ]) {
    const changed = structuredClone(record); change(changed);
    assert.equal(validateInstallation(changed).valid, false);
  }
});

test('portable generated destinations preserve retained control files and reject case-only conflicts', () => {
  const certificate = spawnSync('openssl', ['req', '-x509', '-newkey', 'ec', '-pkeyopt',
    'ec_paramgen_curve:prime256v1', '-nodes', '-subj', '/CN=fixture.invalid',
    '-days', '1', '-keyout', '/dev/null'], { encoding: 'utf8' });
  assert.equal(certificate.status, 0, certificate.stderr);
  const record = application();
  record.credentials = { passStore: 'test-secrets' };
  record.protectedInputs = { admin: { owner: { kind: 'service', id: 'app' }, purpose: 'Administrator',
    credential: { passEntry: 'admin/password' }, destination: { file: 'protected/password' } } };
  record.sshAccess = { endpoints: { guest: { owner: { kind: 'vm', id: 'node' }, aliases: ['c1n1'],
      host: '192.0.2.1', user: 'debian' } } };
  record.certificateAuthorities = { ca: { certificates: certificate.stdout, files: ['public/ca.crt'] } };
  valid(record);
  for (const file of ['.gitignore', 'README.md', 'AGENTS.md', 'INSTALLATION.YAML',
    '.ENVRC', '.GIT/config', '.GITIGNORE', 'nested/Readme.MD', 'nested/Agents.md',
    'SSH.CONFIG', 'Ssh.Config/child', 'known_hosts', 'KNOWN_HOSTS/child']) {
    for (const destination of ['public', 'protected']) {
      const changed = structuredClone(record);
      if (destination === 'public') changed.certificateAuthorities.ca.files = [file];
      else changed.protectedInputs.admin.destination.file = file;
      assert.equal(validateInstallation(changed).valid, false, `${destination}: ${file}`);
    }
  }
  for (const file of ['PROTECTED/PASSWORD', 'Protected/Password/child', 'PROTECTED']) {
    const changed = structuredClone(record);
    changed.certificateAuthorities.ca.files = [file];
    assert.equal(validateInstallation(changed).valid, false, file);
  }
  const shared = structuredClone(record);
  shared.sshAccess.endpoints.second = { ...structuredClone(shared.sshAccess.endpoints.guest),
    aliases: ['c1n2'] };
  valid(shared);
  shared.sshAccess.endpoints.second.privateKeyFile = '/independently retained/administrator';
  valid(shared);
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

test('rejects contact metadata and observations without operational consumers', () => {
  for (const change of [
    r => { r.owner = { name: 'Exercise', email: 'exercise@example.org' }; },
    r => { r.hostFacts = { cloud: { hardwareModel: 'fixture' } }; },
    r => { r.clusters.base.observed = { kubeSystemUid: '00000000-0000-4000-8000-000000000001' }; },
    r => { r.clusters.base.observed = { api: { endpoint: 'https://192.0.2.1:6443', caSha256: 'a'.repeat(64) } }; },
  ]) {
    const record = application(); change(record);
    invalid(record, 'schema', '/');
  }
  const record = managed();
  record.clusters.eks.observed = { kubeSystemUid: '00000000-0000-4000-8000-000000000001' };
  invalid(record, 'schema', '/clusters/eks');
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
  const supplied = structuredClone(record);
  supplied.clusters.base = { management: 'external', ownership: 'external',
    kubeconfig: structuredClone(record.clusters.base.kubeconfig),
    observed: structuredClone(record.clusters.base.observed) };
  delete supplied.providers; delete supplied.vms;
  valid(supplied);
  const suppliedWithoutPair = structuredClone(supplied);
  delete suppliedWithoutPair.clusters.base.kubeconfig.credential;
  invalid(suppliedWithoutPair, 'schema', '/clusters/base');
  const suppliedWithoutStore = structuredClone(supplied);
  delete suppliedWithoutStore.credentials;
  invalid(suppliedWithoutStore, 'semantic', '/clusters/base/kubeconfig/credential');
  const noStore = structuredClone(record);
  delete noStore.credentials;
  invalid(noStore, 'semantic', '/clusters/base/kubeconfig/credential');
  for (const change of [
    r => { r.clusters.base.kubeconfig.unexpected = true; },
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
  record.sshAccess = { endpoints: {} };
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
