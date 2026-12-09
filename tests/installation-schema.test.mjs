// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import test from 'node:test';
import { validateInstallation, validateInstallationText } from '../scripts/validate-installation.mjs';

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
  record.credentials = { passStore: '../acme-secrets' };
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
  record.credentials = { passStore: '../acme-secrets' };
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
  for (const credentials of [{ file: 'relative/config' }, { environment: 'PVE_TOKEN' }, { file: '/config', token: 'not-allowed' }]) {
    const record = proxmox();
    record.providers.cloud.credentials = credentials;
    invalid(record, 'schema', '/providers/cloud');
  }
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
