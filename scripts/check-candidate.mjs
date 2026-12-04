#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { config, load } from './npm-release/lib.mjs';
import { npmEnv } from './npm-release/release.mjs';

const dir = path.resolve(process.argv[2]);
const loaded = await load(dir);
const consumer = fs.mkdtempSync(path.join(os.tmpdir(), 'release-lab-consumer-'));
try {
  fs.writeFileSync(path.join(consumer, 'package.json'), JSON.stringify({ name: 'release-lab-consumer', private: true, type: 'module' }));
  execFileSync('npm', ['install', ...loaded.assets.map(name => path.join(dir, name)), '--ignore-scripts', '--registry', config.registry, '--no-audit', '--no-fund'], { cwd: consumer, env: npmEnv(), stdio: 'inherit' });
  const entry = path.join(consumer, 'node_modules', config.main, 'index.js');
  const { hello } = await import(pathToFileURL(entry).href);
  if (hello('release lab') !== 'Hello, release lab!') throw new Error('Unexpected SDK/dependency result');
  console.log('Consumer verified: Hello, release lab!');
} finally { fs.rmSync(consumer, { recursive: true, force: true }); }
