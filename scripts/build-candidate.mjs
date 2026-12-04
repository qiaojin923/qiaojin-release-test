#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(fs.readFileSync(path.join(root, 'scripts/npm-release/config.json')));
const version = process.argv[2];
if (!/^0\.0\.\d+$/.test(version || '')) throw new Error('Usage: node scripts/build-candidate.mjs 0.0.<number>');
const output = path.join(root, 'release', version);
if (fs.existsSync(output)) throw new Error(`Output already exists: ${output}; use a clean checkout or remove only that generated directory`);
const artifacts = path.join(output, 'npm-tgz');
fs.mkdirSync(artifacts, { recursive: true });
for (const [folder, name] of [['core', config.packages[1]], ['sdk', config.main]]) {
  const dist = path.join(output, 'packages', folder, 'dist');
  fs.mkdirSync(dist, { recursive: true });
  for (const filename of ['index.js', 'index.d.ts', 'README.md']) {
    const content = fs.readFileSync(path.join(root, 'packages', folder, filename), 'utf8').replaceAll('__CORE_PACKAGE__', config.packages[1]);
    fs.writeFileSync(path.join(dist, filename), content);
  }
  const pkg = { name, version, description: 'Disposable npm OIDC publishing rehearsal package', type: 'module', main: 'index.js', types: 'index.d.ts', exports: { '.': { types: './index.d.ts', import: './index.js', default: './index.js' } }, files: ['index.js', 'index.d.ts', 'README.md'], license: 'UNLICENSED', repository: { type: 'git', url: `git+https://github.com/${config.repository}.git` }, publishConfig: { access: 'public', registry: config.registry, provenance: false } };
  if (folder === 'sdk') pkg.dependencies = { [config.packages[1]]: version };
  fs.writeFileSync(path.join(dist, 'package.json'), JSON.stringify(pkg, null, 2) + '\n');
  execFileSync('npm', ['pack', '--ignore-scripts', '--pack-destination', artifacts], { cwd: dist, stdio: 'inherit' });
}
const names = fs.readdirSync(artifacts).filter(name => name.endsWith('.tgz')).sort();
const sum = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
fs.writeFileSync(path.join(artifacts, 'SHA256SUMS'), names.map(name => `${sum(path.join(artifacts, name))}  ./${name}\n`).join(''));
const demo = path.join(output, 'demo'); fs.mkdirSync(demo);
const importmap = { imports: { [config.main]: '../packages/sdk/dist/index.js', [config.packages[1]]: '../packages/core/dist/index.js' } };
fs.writeFileSync(path.join(demo, 'index.html'), `<!doctype html>\n<meta charset="utf-8">\n<title>Release lab ${version}</title>\n<h1>Release lab ${version}</h1>\n<p id="result">Loading…</p>\n<script type="importmap">${JSON.stringify(importmap)}</script>\n<script type="module">\nimport { hello } from '${config.main}';\ndocument.querySelector('#result').textContent = hello('release lab');\n</script>\n`);
console.log(`\nBuilt ${version}. Artifacts: ${artifacts}\nDemo: ${path.join(demo, 'index.html')}`);
