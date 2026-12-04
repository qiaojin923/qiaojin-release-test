import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import * as tar from 'tar';
import { checksums, config, hash, load, order, plan, safeAsset, safeTag } from '../lib.mjs';
import { npmEnv, publish, releaseSummary, startArgs, uploadArgs } from '../release.mjs';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'release-lab-tests-'));
const main = config.main, core = config.packages[1];
let count = 0;
const pkg = (name = main, dependencies = {}) => ({ name, version: '0.0.1', repository: { url: `git+https://github.com/${config.repository}.git` }, dependencies });
const empty = () => ({ versions: {}, 'dist-tags': {} });
const reader = documents => async name => structuredClone(documents[name] || null);
async function fixture(packages = [pkg(main, { [core]: '0.0.1' }), pkg(core)]) {
  const dir = path.join(root, String(++count)); fs.mkdirSync(dir);
  for (const [i, metadata] of packages.entries()) {
    const source = path.join(dir, `source-${i}`); fs.mkdirSync(path.join(source, 'package'), { recursive: true });
    fs.writeFileSync(path.join(source, 'package/package.json'), JSON.stringify(metadata));
    await tar.c({ cwd: source, gzip: true, file: path.join(dir, `package-${i}.tgz`) }, ['package']);
  }
  fs.writeFileSync(path.join(dir, 'SHA256SUMS'), fs.readdirSync(dir).filter(name => name.endsWith('.tgz')).map(name => `${hash(fs.readFileSync(path.join(dir, name)))}  ./${name}\n`).join(''));
  return dir;
}
test.after(() => fs.rmSync(root, { recursive: true, force: true }));

test('real tgz metadata determines order, including independently versioned dependencies', async () => {
  const loaded = await load(await fixture());
  assert.deepEqual(loaded.packages.map(p => p.name), [core, main]);
  assert.deepEqual(order([{ ...pkg(main, { [core]: '^2.0.0' }) }, { ...pkg(core), version: '2.1.0' }]).map(p => p.name), [core, main]);
  assert.throws(() => order([pkg(main, { [core]: '3.0.0' }), pkg(core)]), /Unsatisfied/);
  assert.throws(() => order([pkg(main, { [main]: '*' })]), /cycle/);
  assert.throws(() => order([pkg(), pkg()]), /Duplicate/);
});
test('checksums reject changed bytes, extra files, path traversal and changed dispatch digest', async () => {
  const dir = await fixture(), loaded = await load(dir), sums = fs.readFileSync(path.join(dir, 'SHA256SUMS'));
  fs.appendFileSync(path.join(dir, loaded.assets[0]), 'changed'); assert.throws(() => checksums(dir), /mismatch/);
  fs.writeFileSync(path.join(dir, 'SHA256SUMS'), 'a'.repeat(64) + '  ../escape.tgz\n'); assert.throws(() => checksums(dir), /Invalid/);
  fs.writeFileSync(path.join(dir, 'SHA256SUMS'), sums); assert.throws(() => checksums(dir, '0'.repeat(64)), /changed since dispatch/);
});
test('only configured names and repository can be published', async () => {
  for (const metadata of [pkg('other-name'), { ...pkg(), repository: { url: 'https://github.com/other/repo' } }, pkg(main, { [core]: 'workspace:*' })]) {
    await assert.rejects(load(await fixture([metadata])));
  }
  for (const value of ['../x', '--flag', 'x\ny']) assert.throws(() => safeTag(value));
  for (const value of ['../x.tgz', '--flag.tgz', '*.tgz']) assert.throws(() => safeAsset(value));
});
test('upload and start use structured, complete arguments with checksum binding', async () => {
  const dir = await fixture(), loaded = await load(dir);
  const upload = uploadArgs(dir, 'npm-0.0.1-b1', loaded);
  assert.ok(upload.includes('--latest=false'));
  assert.equal(upload[upload.indexOf('--target') + 1], 'npm');
  for (const name of ['SHA256SUMS', ...loaded.assets]) assert.ok(upload.includes(path.join(dir, name)));
  const start = startArgs('npm-0.0.1-b1', 'special', loaded.digest, true);
  assert.ok(start.includes('dry_run=true'));
  assert.equal(start[start.indexOf('--ref') + 1], 'npm');
  assert.ok(start.includes(`checksums_sha256=${loaded.digest}`));
  assert.ok(start.includes('dist_tag=special'));
  assert.throws(() => startArgs('tag', 'not-allowed', loaded.digest, false));
});
test('preflight rejects uninitialized packages, conflicting bytes and latest downgrade', async () => {
  const loaded = await load(await fixture()), docs = { [main]: empty(), [core]: empty() };
  await assert.rejects(plan(loaded, 'special', reader({})), /Initialize/);
  assert.deepEqual((await plan(loaded, 'special', reader(docs))).map(p => p.action), ['publish', 'publish']);
  docs[core].versions['0.0.1'] = { dist: { integrity: 'sha512-wrong' } };
  await assert.rejects(plan(loaded, 'special', reader(docs)), /bytes conflict/);
  docs[core] = empty(); docs[main]['dist-tags'].latest = '1.0.0';
  await assert.rejects(plan(loaded, 'latest', reader(docs)), /backwards/);
});
test('partial failure resumes the remaining package and then becomes a no-op', async () => {
  const dir = await fixture(), loaded = await load(dir), docs = { [main]: empty(), [core]: empty() }, writes = [];
  const send = p => {
    writes.push(p.name);
    if (p.name === main && writes.length === 2) throw new Error('simulated rejected identity');
    docs[p.name].versions[p.version] = { dist: { integrity: p.integrity } }; docs[p.name]['dist-tags'].special = p.version;
  };
  await publish(loaded, dir, 'special', true, { read: reader(docs), send }); assert.equal(writes.length, 0);
  await assert.rejects(publish(loaded, dir, 'special', false, { read: reader(docs), send }), /rejected identity/);
  const recovered = await publish(loaded, dir, 'special', false, { read: reader(docs), send });
  assert.deepEqual(recovered.map(p => p.action), ['reuse', 'publish']);
  await publish(loaded, dir, 'special', false, { read: reader(docs), send }); assert.deepEqual(writes, [core, main, main]);
});
test('npm publishes with OIDC environment and no token fallback', () => {
  const env = npmEnv();
  assert.equal(env.NPM_TOKEN, undefined); assert.equal(env.NODE_AUTH_TOKEN, undefined);
  assert.equal(env.ACTIONS_ID_TOKEN_REQUEST_URL, process.env.ACTIONS_ID_TOKEN_REQUEST_URL);
  assert.equal(env.NPM_CONFIG_PROVENANCE, 'false'); assert.equal(env.NPM_CONFIG_REGISTRY, config.registry);
});

test('delayed npm visibility is awaited before publishing the dependent package', async () => {
  const dir = await fixture(), loaded = await load(dir), docs = { [main]: empty(), [core]: empty() };
  const writes = [], pauses = []; let pending, polls = 0;
  const read = async name => {
    if (name === core && pending && ++polls === 8) {
      docs[core].versions[pending.version] = { dist: { integrity: pending.integrity } };
      docs[core]['dist-tags'].special = pending.version;
    }
    return structuredClone(docs[name]);
  };
  const send = p => {
    writes.push(p.name);
    if (p.name === core) { pending = p; return; }
    assert.ok(docs[core].versions[p.version], 'dependency must be visible before main publish');
    docs[main].versions[p.version] = { dist: { integrity: p.integrity } };
    docs[main]['dist-tags'].special = p.version;
  };
  await publish(loaded, dir, 'special', false, { read, send, pause: async ms => pauses.push(ms) });
  assert.deepEqual(writes, [core, main]);
  assert.equal(pauses.length, 7);
  assert.ok(pauses.every(ms => ms === 10000));
});
test('an accepted but invisible publish stops without resending or publishing main', async () => {
  const dir = await fixture(), loaded = await load(dir), docs = { [main]: empty(), [core]: empty() }, writes = [];
  await assert.rejects(publish(loaded, dir, 'special', false, {
    read: reader(docs), send: p => writes.push(p.name), pause: async () => {}, visibilityAttempts: 3,
  }), /npm accepted.*visibility is not confirmed/);
  assert.deepEqual(writes, [core]);
});

test('approval review identifies exact artifacts, mode, versions and channel without publishing', async () => {
  const dir = await fixture(), loaded = await load(dir), docs = { [main]: empty(), [core]: empty() };
  const actions = await publish(loaded, dir, 'special', true, {
    read: reader(docs), send: () => assert.fail('preview must not publish'),
    releaseTag: 'npm-0.0.1-b1-manual', requestedDryRun: false,
  });
  const summary = releaseSummary(loaded, actions, 'npm-0.0.1-b1-manual', 'special', false);
  assert.match(summary, /REAL PUBLISH/);
  assert.match(summary, /npm dist-tag: \*\*special\*\*/);
  assert.ok(summary.includes(`/releases/tag/npm-0.0.1-b1-manual`));
  assert.ok(summary.includes(loaded.digest));
  for (const pkg of loaded.packages) {
    assert.ok(summary.includes(`| ${pkg.name} | ${pkg.version} | publish |`));
    assert.ok(summary.includes(`/releases/download/npm-0.0.1-b1-manual/${pkg.asset}`));
    assert.ok(summary.includes(pkg.sha256));
  }
  assert.match(releaseSummary(loaded, actions, 'tag', 'special', true), /DRY RUN — no npm publish/);
});
