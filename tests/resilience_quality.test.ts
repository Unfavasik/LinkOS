import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

function collectTsFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectTsFiles(full, out);
    } else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith('.test.ts')) {
      out.push(full);
    }
  }
  return out;
}

describe('[M2-M4] Resilience & Code Quality Invariants', () => {
  it('[M2] ErrorBoundary component exists in src/ and is wired into main.tsx or App.tsx', () => {
    const srcFiles = collectTsFiles(path.join(ROOT, 'src'));
    const hasErrorBoundaryImpl = srcFiles.some((file) => {
      const content = fs.readFileSync(file, 'utf8');
      return (
        content.includes('componentDidCatch') ||
        content.includes('getDerivedStateFromError')
      );
    });

    assert.equal(
      hasErrorBoundaryImpl,
      true,
      'An ErrorBoundary implementation (componentDidCatch / getDerivedStateFromError) must exist in src/',
    );

    const mainTsx = fs.readFileSync(path.join(ROOT, 'src/main.tsx'), 'utf8');
    const appTsx = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
    assert.equal(
      /ErrorBoundary/.test(mainTsx) || /ErrorBoundary/.test(appTsx),
      true,
      'ErrorBoundary must be mounted in src/main.tsx or src/App.tsx',
    );
  });

  it('[M3] no window.confirm() calls remain in src/', () => {
    const srcFiles = collectTsFiles(path.join(ROOT, 'src'));
    const matches: string[] = [];

    for (const file of srcFiles) {
      const content = fs.readFileSync(file, 'utf8');
      if (/\bwindow\.confirm\s*\(/.test(content)) {
        matches.push(path.relative(ROOT, file));
      }
    }

    assert.deepEqual(
      matches,
      [],
      `window.confirm() found in: ${matches.join(', ')}`,
    );
  });

  it('[M3] dashboard and wizard modals use accessible dialog semantics (role="dialog" and aria-modal)', () => {
    const modalFiles = [
      'src/pages/dashboard/ProductsPage.tsx',
      'src/pages/dashboard/OrdersPage.tsx',
      'src/pages/dashboard/CustomersPage.tsx',
      'src/pages/dashboard/QueuePage.tsx',
      'src/components/templates/TemplateApplyWizard.tsx',
    ];

    // Check if a shared Modal/Dialog component provides role="dialog" + aria-modal
    const uiDir = path.join(ROOT, 'src/components/ui');
    const sharedModalExists =
      fs.existsSync(uiDir) &&
      collectTsFiles(uiDir).some((file) => {
        const content = fs.readFileSync(file, 'utf8');
        return /role=["']dialog["']/.test(content) && /aria-modal/.test(content);
      });

    const missingA11y: string[] = [];
    for (const relPath of modalFiles) {
      const content = fs.readFileSync(path.join(ROOT, relPath), 'utf8');
      const hasInlineDialog =
        /role=["']dialog["']/.test(content) && /aria-modal/.test(content);
      const usesSharedModal =
        sharedModalExists &&
        /from\s+['"][^'"]*components\/ui\/(?:Modal|Dialog)['"]/.test(content) &&
        !/fixed\s+inset-0/.test(content);

      if (!hasInlineDialog && !usesSharedModal) {
        missingA11y.push(relPath);
      }
    }

    assert.deepEqual(
      missingA11y,
      [],
      `Modals missing accessible dialog semantics (role="dialog" + aria-modal): ${missingA11y.join(', ')}`,
    );
  });

  it('[M3] tsconfig.json enables strict TypeScript checks', () => {
    const tsconfig = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'tsconfig.json'), 'utf8'),
    ) as {
      compilerOptions?: {
        strict?: boolean;
        noUnusedLocals?: boolean;
        noUnusedParameters?: boolean;
      };
    };

    assert.equal(
      tsconfig.compilerOptions?.strict,
      true,
      'tsconfig.json compilerOptions.strict must be true',
    );
    assert.equal(
      tsconfig.compilerOptions?.noUnusedLocals,
      true,
      'tsconfig.json compilerOptions.noUnusedLocals must be true',
    );
    assert.equal(
      tsconfig.compilerOptions?.noUnusedParameters,
      true,
      'tsconfig.json compilerOptions.noUnusedParameters must be true',
    );
  });
});
