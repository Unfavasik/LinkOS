import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

describe('[M1+] Build & Preview Smoke Check', () => {
  it('vite build generates dist/index.html and dist/assets/ cleanly', () => {
    const viteBin = path.join(ROOT, 'node_modules/vite/bin/vite.js');
    execFileSync(process.execPath, [viteBin, 'build'], {
      cwd: ROOT,
      stdio: 'pipe',
      timeout: 120_000,
    });

    const indexPath = path.join(ROOT, 'dist/index.html');
    assert.equal(fs.existsSync(indexPath), true, 'dist/index.html must exist after vite build');
    const indexHtml = fs.readFileSync(indexPath, 'utf8');
    assert.ok(indexHtml.length > 0, 'dist/index.html must be non-empty');

    const assetsDir = path.join(ROOT, 'dist/assets');
    assert.equal(fs.existsSync(assetsDir), true, 'dist/assets/ must exist after vite build');
    const assetFiles = fs.readdirSync(assetsDir);
    assert.ok(
      assetFiles.some((f) => f.endsWith('.js')),
      'dist/assets/ must contain at least one .js bundle',
    );
    assert.ok(
      assetFiles.some((f) => f.endsWith('.css')),
      'dist/assets/ must contain at least one .css bundle',
    );
  });

  it('astryx doctor --built dist passes cleanly', () => {
    const astryxBin = path.join(
      ROOT,
      'node_modules/@astryxdesign/cli/clients/cli/bin/astryx.mjs',
    );
    const output = execFileSync(
      process.execPath,
      [astryxBin, 'doctor', '--built', 'dist'],
      {
        cwd: ROOT,
        encoding: 'utf8',
        stdio: 'pipe',
        timeout: 60_000,
      },
    );
    assert.ok(
      output.length >= 0,
      'astryx doctor --built dist should exit 0',
    );
  });
});
