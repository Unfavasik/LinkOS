import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

function readText(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

describe('[M1] Security & Privacy Invariants', () => {
  it('TableCafeLayout.tsx sanitizes l.url with toSafeHref and does not render raw href={l.url}', () => {
    const content = readText('src/components/profile/TableCafeLayout.tsx');
    assert.equal(
      /href=\{l\.url\}/.test(content),
      false,
      'TableCafeLayout.tsx must not render raw href={l.url}',
    );
    assert.match(
      content,
      /toSafeHref\s*\(\s*l\.url\s*\)/,
      'TableCafeLayout.tsx must sanitize l.url with toSafeHref(l.url)',
    );
  });

  it('PhotoStudioLayout.tsx sanitizes l.url with toSafeHref and does not render raw href={l.url}', () => {
    const content = readText('src/components/profile/PhotoStudioLayout.tsx');
    assert.equal(
      /href=\{l\.url\}/.test(content),
      false,
      'PhotoStudioLayout.tsx must not render raw href={l.url}',
    );
    assert.match(
      content,
      /toSafeHref\s*\(\s*l\.url\s*\)/,
      'PhotoStudioLayout.tsx must sanitize l.url with toSafeHref(l.url)',
    );
  });

  it('fetchPublicCafeTables in src/lib/cafeTables.ts does not select owner_id', () => {
    const content = readText('src/lib/cafeTables.ts');
    const fnMatch = content.match(
      /export\s+async\s+function\s+fetchPublicCafeTables[\s\S]*?^}/m,
    );
    assert.ok(fnMatch, 'fetchPublicCafeTables function must exist in src/lib/cafeTables.ts');
    const fnBody = fnMatch[0];
    const selectMatches = [...fnBody.matchAll(/\.select\((['"`])([\s\S]*?)\1\)/g)];
    assert.ok(
      selectMatches.length >= 1,
      'fetchPublicCafeTables must contain at least one .select(...) projection',
    );
    for (const m of selectMatches) {
      assert.equal(
        /\bowner_id\b/.test(m[2]),
        false,
        `fetchPublicCafeTables .select("${m[2]}") must not expose owner_id`,
      );
      assert.equal(
        m[2].trim() === '*',
        false,
        'fetchPublicCafeTables must not use select("*") which exposes owner_id',
      );
    }
  });

  it('cafe_tables RLS migration enforces profile_id ownership on INSERT and UPDATE', () => {
    const migrationsDir = path.join(ROOT, 'supabase/migrations');
    const files = fs
      .readdirSync(migrationsDir)
      .filter((f) => f.endsWith('.sql'))
      .sort();

    // Find the latest migration(s) defining cafe_tables_owner_insert and cafe_tables_owner_update
    let latestInsertSql = '';
    let latestUpdateSql = '';

    for (const file of files) {
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
      const insertMatch = sql.match(
        /create\s+policy\s+cafe_tables_owner_insert[\s\S]*?;/i,
      );
      if (insertMatch) latestInsertSql = insertMatch[0];

      const updateMatch = sql.match(
        /create\s+policy\s+cafe_tables_owner_update[\s\S]*?;/i,
      );
      if (updateMatch) latestUpdateSql = updateMatch[0];
    }

    assert.ok(latestInsertSql, 'cafe_tables_owner_insert policy must exist in migrations');
    assert.ok(latestUpdateSql, 'cafe_tables_owner_update policy must exist in migrations');

    assert.match(
      latestInsertSql,
      /owns_linkos_profile\s*\(\s*profile_id\s*\)/i,
      'cafe_tables_owner_insert must enforce owns_linkos_profile(profile_id)',
    );
    assert.match(
      latestInsertSql,
      /owns_linkos_website\s*\(\s*profile_id\s*\)/i,
      'cafe_tables_owner_insert must enforce owns_linkos_website(profile_id)',
    );
    assert.match(
      latestUpdateSql,
      /owns_linkos_profile\s*\(\s*profile_id\s*\)/i,
      'cafe_tables_owner_update must enforce owns_linkos_profile(profile_id)',
    );
    assert.match(
      latestUpdateSql,
      /owns_linkos_website\s*\(\s*profile_id\s*\)/i,
      'cafe_tables_owner_update must enforce owns_linkos_website(profile_id)',
    );
  });

  it('public.links enforces public.linkos_is_safe_href_url check in migrations', () => {
    const migrationsDir = path.join(ROOT, 'supabase/migrations');
    const files = fs
      .readdirSync(migrationsDir)
      .filter((f) => f.endsWith('.sql'))
      .sort();

    const enforced = files.some((file) => {
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
      const hasLinksAlterOrTrigger =
        /alter\s+table\s+(?:public\.)?links\b[\s\S]*?linkos_is_safe_href_url/i.test(sql) ||
        /on\s+(?:public\.)?links\b[\s\S]*?linkos_is_safe_href_url/i.test(sql) ||
        /check\s*\(\s*(?:public\.)?linkos_is_safe_href_url\s*\(/i.test(sql);
      return hasLinksAlterOrTrigger;
    });

    assert.equal(
      enforced,
      true,
      'A migration must enforce public.linkos_is_safe_href_url on public.links',
    );
  });

  it("src/lib/supabase.ts sets flowType: 'pkce'", () => {
    const content = readText('src/lib/supabase.ts');
    assert.match(
      content,
      /flowType\s*:\s*['"]pkce['"]/,
      "src/lib/supabase.ts must configure auth.flowType = 'pkce'",
    );
  });

  it('vercel.json has hardened CSP and security headers', () => {
    const raw = readText('vercel.json');
    const config = JSON.parse(raw) as {
      headers?: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
    };
    const rootRule = config.headers?.find((h) => h.source === '/(.*)');
    assert.ok(rootRule, 'vercel.json must define headers for /(.*)');

    const headerMap = new Map(
      rootRule.headers.map((h) => [h.key.toLowerCase(), h.value]),
    );

    assert.ok(
      headerMap.has('x-frame-options'),
      'vercel.json must set X-Frame-Options header',
    );

    const permissionsPolicy = headerMap.get('permissions-policy') ?? '';
    assert.equal(
      /camera=\(self\)/i.test(permissionsPolicy),
      false,
      'Permissions-Policy must not grant camera=(self)',
    );
    assert.match(
      permissionsPolicy,
      /camera=\(\)/i,
      'Permissions-Policy must disable camera=()',
    );

    const csp = headerMap.get('content-security-policy') ?? '';
    assert.match(csp, /default-src\s+'self'/, 'CSP must include default-src \'self\'');
    assert.match(csp, /object-src\s+'none'/, 'CSP must include object-src \'none\'');
    assert.match(csp, /frame-ancestors\s+'self'/, 'CSP must include frame-ancestors \'self\'');
    assert.equal(
      csp.includes('https://*.google.com'),
      false,
      'CSP frame-src must not allow wildcard https://*.google.com',
    );
  });
});
