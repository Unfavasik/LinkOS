import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

function collectSourceFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectSourceFiles(full, out);
    } else if (/\.(ts|tsx|js|jsx|css|html)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

describe('[M1] Asset & Bundle Invariants', () => {
  it('public/assets/aistudio/ contains no unreferenced bloated files', () => {
    const aistudioDir = path.join(ROOT, 'public/assets/aistudio');
    if (!fs.existsSync(aistudioDir)) {
      return;
    }

    const assetFiles = fs.readdirSync(aistudioDir);
    const srcFiles = [
      ...collectSourceFiles(path.join(ROOT, 'src')),
      path.join(ROOT, 'index.html'),
    ];
    const combinedSrc = srcFiles
      .map((f) => fs.readFileSync(f, 'utf8'))
      .join('\n');

    const unreferenced = assetFiles.filter((fileName) => {
      const refPath = `/assets/aistudio/${fileName}`;
      return !combinedSrc.includes(refPath);
    });

    assert.deepEqual(
      unreferenced,
      [],
      `Unreferenced files found in public/assets/aistudio/: ${unreferenced.join(', ')}`,
    );
  });

  it('package.json omits packageManager (Cloudflare Pages rule) and removes unused dependencies', () => {
    const pkg = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'),
    ) as {
      packageManager?: string;
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };

    assert.equal(
      pkg.packageManager,
      undefined,
      'package.json must NOT declare "packageManager" (breaks Cloudflare Pages Corepack builds)',
    );

    const allDeps = {
      ...(pkg.dependencies ?? {}),
      ...(pkg.devDependencies ?? {}),
    };

    const forbiddenUnused = [
      '@google/genai',
      '@stylexjs/stylex',
      'canvas-confetti',
      '@types/canvas-confetti',
      'dotenv',
      'express',
      '@types/express',
    ];

    const stillPresent = forbiddenUnused.filter((dep) => dep in allDeps);
    assert.deepEqual(
      stillPresent,
      [],
      `Unused dependencies still present in package.json: ${stillPresent.join(', ')}`,
    );
  });

  it('only one lockfile exists at repository root', () => {
    const lockfiles = ['bun.lock', 'bun.lockb', 'pnpm-lock.yaml', 'package-lock.json', 'yarn.lock']
      .filter((name) => fs.existsSync(path.join(ROOT, name)));

    assert.equal(
      lockfiles.length,
      1,
      `Expected exactly 1 lockfile at repo root, found ${lockfiles.length}: ${lockfiles.join(', ')}`,
    );
  });
});
