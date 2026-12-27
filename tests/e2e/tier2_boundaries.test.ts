import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createRoleSession,
  startE2EHarness,
  type E2EServerHandle,
} from './helpers/e2eHarness';

let harness: E2EServerHandle;

before(async () => {
  harness = await startE2EHarness();
});

after(async () => {
  await harness?.close();
});

describe('Tier 2 — Boundary & Corner Cases', () => {
  it('Open-redirect & auth-loop prevention on /login?redirect=...', async () => {
    for (const malicious of [
      'https://evil.example/phish',
      '//evil.example',
      '/\\evil.example',
      'javascript:alert(1)',
      '/login',
      '/signup',
    ]) {
      const session = await createRoleSession(harness, {
        role: 'guest',
        loginAsRole: 'member',
        viewport: 'desktop',
      });
      try {
        await session.page.goto(
          `${harness.baseUrl}/login?redirect=${encodeURIComponent(malicious)}`,
          { waitUntil: 'networkidle' },
        );
        await session.page.locator('input[type="email"]').fill('merchant@linkos-test.local');
        await session.page.locator('input[type="password"]').fill('Password123!');
        await session.page.getByRole('button', { name: /sign in|log in/i }).first().click();
        await session.page.waitForURL(/\/dashboard/, { timeout: 7000 });
        const finalUrl = new URL(session.page.url());
        assert.equal(finalUrl.origin, harness.baseUrl, `Must never redirect off-origin for ${malicious}`);
        assert.ok(finalUrl.pathname.startsWith('/dashboard'), `Expected /dashboard fallback for ${malicious}`);
      } finally {
        await session.close();
      }
    }
  });

  it('Admin role boundary: support role is blocked from /admin/settings and /admin/manage-admins', async () => {
    const support = await createRoleSession(harness, { role: 'support', viewport: 'desktop' });
    try {
      for (const restrictedPath of ['/admin/manage-admins', '/admin/settings']) {
        await support.page.goto(`${harness.baseUrl}${restrictedPath}`, { waitUntil: 'networkidle' });
        await support.page
          .waitForFunction(
            (expectedPath) =>
              window.location.pathname !== expectedPath ||
              /access denied|restricted|permission|owner/i.test(document.body.innerText),
            restrictedPath,
            { timeout: 5000 },
          )
          .catch(() => undefined);
        const url = new URL(support.page.url()).pathname;
        const bodyText = await support.page.locator('body').innerText();
        const blocked =
          url !== restrictedPath ||
          /access denied|restricted|permission|owner/i.test(bodyText);
        assert.equal(blocked, true, `Support admin must not access owner-only ${restrictedPath}`);
      }
    } finally {
      await support.close();
    }
  });

  it('Member visiting /admin is denied and redirected to /dashboard; Guest to /login', async () => {
    const member = await createRoleSession(harness, { role: 'member', viewport: 'desktop' });
    try {
      await member.page.goto(`${harness.baseUrl}/admin`, { waitUntil: 'networkidle' });
      await member.page.waitForURL(/\/dashboard/, { timeout: 7000 });
      assert.ok(new URL(member.page.url()).pathname.startsWith('/dashboard'));
    } finally {
      await member.close();
    }

    const guest = await createRoleSession(harness, { role: 'guest', viewport: 'desktop' });
    try {
      await guest.page.goto(`${harness.baseUrl}/admin`, { waitUntil: 'networkidle' });
      await guest.page.waitForURL(/\/login/, { timeout: 7000 });
      assert.equal(new URL(guest.page.url()).pathname, '/login');
    } finally {
      await guest.close();
    }
  });

  it('MobileTabBar highlights zero tabs on non-dock public routes (/resources, /features, /announcements)', async () => {
    const guest = await createRoleSession(harness, { role: 'guest', viewport: 'mobile' });
    try {
      for (const route of ['/resources', '/features', '/announcements']) {
        await guest.page.goto(`${harness.baseUrl}${route}`, { waitUntil: 'networkidle' });
        const activeCount = await guest.page
          .locator('nav[aria-label="Primary"] a[aria-current="page"]')
          .count();
        assert.equal(
          activeCount,
          0,
          `MobileTabBar on ${route} must not falsely highlight any dock tab`,
        );
      }
    } finally {
      await guest.close();
    }
  });

  it('SettingsPage rejects too-short or reserved Primary Page URL slugs', async () => {
    const member = await createRoleSession(harness, { role: 'member', plan: 'pro', viewport: 'desktop' });
    try {
      await member.page.goto(`${harness.baseUrl}/dashboard/settings`, { waitUntil: 'networkidle' });
      await member.page.locator('main').waitFor({ state: 'visible', timeout: 20_000 });
      const slugInput = member.page
        .getByLabel(/public page url|primary page url|page url|slug/i)
        .or(member.page.getByPlaceholder(/yourname|slug|username/i))
        .or(member.page.locator('main input[type="text"]').first())
        .first();
      await slugInput.scrollIntoViewIfNeeded();

      // Too-short slug ('ab')
      await slugInput.fill('ab');
      await member.page
        .locator('main')
        .getByText(/at least 4|too short|4 characters|minimum/i)
        .first()
        .waitFor({ state: 'visible', timeout: 5000 });

      // Reserved slug ('admin')
      await slugInput.fill('admin');
      await member.page
        .locator('main')
        .getByText(/already taken|reserved|unavailable|not available/i)
        .first()
        .waitFor({ state: 'visible', timeout: 5000 });
    } finally {
      await member.close();
    }
  });

  it('Pro member with 0 paused websites displays Pro · Active badge without paused warning', async () => {
    const proMember = await createRoleSession(harness, {
      role: 'member',
      plan: 'pro',
      pausedWebsiteCount: 0,
      viewport: 'desktop',
    });
    try {
      await proMember.page.goto(`${harness.baseUrl}/`, { waitUntil: 'networkidle' });
      await proMember.page.getByRole('button', { name: /account menu|anant|urban brew/i }).first().click();
      const text = await proMember.page.locator('body').innerText();
      assert.ok(text.includes('Pro · Active'), 'Pro member must see Pro · Active badge');
      assert.ok(!/Paused/i.test(text), 'Pro member with 0 paused sites must not see Paused');
    } finally {
      await proMember.close();
    }
  });
});
