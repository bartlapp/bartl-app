// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse, parseAllDocuments } from 'yaml';
import { validateInstallation } from '../../scripts/validate-installation.mjs';

const kinds = {
  keycloak: 'KeycloakApplication',
  restic: 'ResticApplication',
  forgejo: 'ForgejoApplication',
  paperless: 'PaperlessApplication',
};

function helm(args, input) {
  return spawnSync('helm', args, { input, encoding: 'utf8', timeout: 20_000, maxBuffer: 8 * 1024 * 1024 });
}

function documents(result, context) {
  assert.ifError(result.error);
  assert.equal(result.status, 0, `${context}: ${result.stderr}`);
  return parseAllDocuments(result.stdout).map(doc => {
    assert.ifError(doc.errors[0]);
    return doc.toJS();
  }).filter(Boolean);
}

function one(items, context) {
  assert.equal(items.length, 1, `${context}: expected one document`);
  return items[0];
}

test('local charts compose identity and backup across consumer placements', t => {
  const missing = [];
  const charts = {};
  const packages = {};
  for (const name of Object.keys(kinds)) {
    const checkout = new URL(`../../../bartl-${name}/`, import.meta.url);
    const entry = statSync(checkout, { throwIfNoEntry: false });
    if (!entry) {
      missing.push(`sibling checkout bartl-${name}`);
      continue;
    }
    assert.ok(entry.isDirectory(), `${fileURLToPath(checkout)} is not a directory`);
    const chart = new URL('chart/', checkout);
    const metadata = parse(readFileSync(new URL('Chart.yaml', chart), 'utf8'));
    assert.equal(metadata?.name, `bartl-${name}`);
    assert.ok(typeof metadata.version === 'string' && metadata.version, `${metadata.name} has no chart version`);
    charts[name] = fileURLToPath(chart);
    packages[name] = { chart: `oci://ghcr.io/bartlapp/${metadata.name}`, version: metadata.version };
  }
  const probe = helm(['version', '--short']);
  if (probe.error?.code === 'ENOENT') missing.push('helm on PATH');
  else {
    assert.ifError(probe.error);
    assert.equal(probe.status, 0, probe.stderr);
  }
  if (missing.length) {
    t.skip(`Offline composition requires ${missing.join(', ')}`);
    return;
  }

  const installation = 'composition-test';
  const root = 'composition.example';
  const deployments = {
    identity: { package: 'keycloak', release: 'keycloak', instance: 'accounts', cluster: 'primary', namespace: 'identity' },
    backup: { package: 'restic', release: 'restic', instance: 'vault', cluster: 'storage', namespace: 'backup' },
    code: { package: 'forgejo', release: 'forgejo', instance: 'code', cluster: 'primary', namespace: 'code' },
    documents: { package: 'paperless', release: 'paperless', instance: 'documents', cluster: 'primary', namespace: 'records' },
    replacement: { package: 'paperless', release: 'paperless', instance: 'documents', cluster: 'secondary', namespace: 'records-next' },
  };
  const repositoriesByInstance = { accounts: 'identity-data', code: 'code-data', documents: 'documents-data' };
  const values = {
    schemaVersion: 1, customer: 'example', installation,
    clusters: Object.fromEntries(['primary', 'secondary', 'storage'].map(id => [id, {
      management: 'external', ownership: 'external', kubeconfig: { context: id },
      observed: { api: { endpoint: `https://${id}.${root}` } },
    }])),
    dns: { root },
    deployments,
    packages,
    services: {
      accounts: { hostname: `accounts.${root}`, realm: 'members', backup: { endpoint: 'vault' } },
      vault: { hostname: `vault.${root}`, repositories: Object.values(repositoriesByInstance).map(name => ({ name })) },
      code: { hostname: `code.${root}`, identityProvider: 'accounts', backup: { endpoint: 'vault' } },
      documents: { hostname: `documents.${root}`, identityProvider: 'accounts', backup: { endpoint: 'vault' } },
    },
    operations: { deployments: { replacement: { ingressEnabled: false } } },
  };

  function render(deployment, renderMode, resolved) {
    const { package: name, release, namespace } = deployments[deployment];
    return helm(
      ['template', release, charts[name], '--namespace', namespace, '-f', '-'],
      JSON.stringify({ ...values, deployment, renderMode, resolved }),
    );
  }

  function output(deployment, mode, resolved) {
    return documents(render(deployment, mode, resolved), `${deployment}/${mode}`);
  }

  function declaration(deployment) {
    const doc = one(output(deployment, 'connections'), `${deployment}/connections`);
    assert.equal(doc.kind, undefined, 'connections must not emit Kubernetes resources');
    return doc;
  }

  function application(deployment, docs) {
    const kind = kinds[deployments[deployment].package];
    return one(docs.filter(doc => doc.kind === kind), `${deployment}/${kind}`);
  }

  // Feed the rendered provider declarations and consumer requests back as resolved inputs.
  const requests = Object.fromEntries(Object.keys(deployments).map(id => [id, declaration(id)]));
  const { issuer } = requests.identity.services.accounts.oidc;
  const resticDocs = output('backup', 'deployment');
  const restic = application('backup', resticDocs);
  const resticHost = one(resticDocs.filter(doc => doc.kind === 'Ingress'), 'backup/Ingress').spec.rules[0].host;
  assert.equal(resticHost, values.services.vault.hostname);
  assert.equal(requests.backup.services.vault.endpoints.https.hostname, resticHost);
  const repositories = requests.backup.backup.providers.vault.repositories;
  assert.deepEqual(restic.spec.repositories.map(repo => repo.name).sort(), Object.values(repositoriesByInstance).sort());

  const resolved = { backup: { bindings: {} }, oidc: { bindings: {} } };
  for (const id of ['identity', 'code', 'documents']) {
    const { instance } = deployments[id];
    const backup = requests[id].backup.requests[instance];
    const name = repositoriesByInstance[instance];
    assert.equal(backup.enabled, true);
    assert.equal(backup.endpoint, 'vault');
    const { repository } = repositories[name];
    assert.equal(repository, `rest:https://${resticHost}/${name}/`);
    resolved.backup.bindings[instance] = { endpoint: backup.endpoint, repository };
  }
  assert.equal(new Set(Object.values(resolved.backup.bindings).map(binding => binding.repository)).size, 3);

  const keycloak = application('identity', output('identity', 'deployment', resolved));
  assert.deepEqual(keycloak.spec.identity, { installation, instance: 'accounts' });
  assert.equal(keycloak.spec.configuration.hostname, `https://${values.services.accounts.hostname}`);
  assert.equal(issuer, `${keycloak.spec.configuration.hostname}/realms/${values.services.accounts.realm}`);
  assert.equal(keycloak.spec.backup.repository, resolved.backup.bindings.accounts.repository);
  for (const id of ['code', 'documents']) {
    const { instance } = deployments[id];
    const request = requests[id].oidc.requests[instance];
    assert.equal(request.provider, keycloak.spec.identity.instance);
    assert.equal(request.clientId, instance);
    resolved.oidc.bindings[instance] = { provider: request.provider, clientId: request.clientId, issuer };
  }
  assert.deepEqual(validateInstallation({ ...values, resolved }), { valid: true, errors: [] });

  for (const id of ['code', 'documents', 'replacement']) {
    const { instance, namespace } = deployments[id];
    const app = application(id, output(id, 'deployment', resolved));
    const config = one(output(id, 'configuration', resolved), `${id}/configuration`).configuration[instance];
    const endpoint = requests[id].services[instance].endpoints.https;
    const request = requests[id].oidc.requests[instance];
    assert.deepEqual(app.spec.identity, { installation, instance });
    assert.equal(app.metadata.namespace, namespace);
    assert.equal(app.spec.backup.repository, resolved.backup.bindings[instance].repository);
    assert.equal(endpoint.hostname, values.services[instance].hostname);
    assert.equal(endpoint.url, `https://${endpoint.hostname}`);
    assert.equal(app.spec.ingress.host, endpoint.hostname);
    assert.equal(app.spec.ingress.enabled, id !== 'replacement');
    assert.equal(endpoint.ingressEnabled, app.spec.ingress.enabled);
    assert.deepEqual(request.webOrigins, [endpoint.url]);

    if (id === 'code') {
      const native = JSON.parse(config.oidc.registration);
      assert.equal(native.clientId, request.clientId);
      assert.equal(native.discoveryUrl, `${issuer}/.well-known/openid-configuration`);
      assert.equal(config.oidc.callbackUrl, `${endpoint.url}/user/oauth2/${native.name}/callback`);
      assert.deepEqual(request.redirectUris, [config.oidc.callbackUrl]);
    } else {
      const native = JSON.parse(config.environment.PAPERLESS_SOCIALACCOUNT_PROVIDERS).openid_connect.APPS[0];
      assert.equal(native.client_id, request.clientId);
      assert.equal(native.settings.server_url, issuer);
      assert.equal(config.environment.PAPERLESS_URL, endpoint.url);
      assert.deepEqual(request.redirectUris, [`${config.environment.PAPERLESS_URL}/accounts/oidc/${native.provider_id}/login/callback/`]);
    }
  }
  assert.deepEqual(requests.replacement.oidc.requests.documents, requests.documents.oidc.requests.documents);
  assert.deepEqual(requests.replacement.backup.requests.documents, requests.documents.backup.requests.documents);

  // Each consumer has a valid binding; crossing them must fail on the selected client ID.
  const crossed = structuredClone(resolved);
  crossed.oidc.bindings.documents = resolved.oidc.bindings.code;
  const result = render('replacement', 'configuration', crossed);
  assert.ifError(result.error);
  assert.notEqual(result.status, 0, 'crossed OIDC binding rendered successfully');
  assert.match(result.stderr, /OIDC binding clientId must match/);
});
