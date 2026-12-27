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

describe('Tier 3 — Cross-Feature Combinations', () => {
  it('Unauthenticated /dashboard/settings?tab=billing -> /login?redirect=... -> member post-auth return', async () => {
    const session = await createRoleSession(harness, {
      role: 'guest',
      loginAsRole: 'member',
      viewport: 'desktop',
    });
    try {
      await session.page.goto(`${harness.baseUrl}/dashboard/settings?tab=billing`, {
        waitUntil: 'networkidle',
      });
      await session.page.waitForURL(/\/login/, { timeout: 5000 });
      assert.equal(
        new URL(session.page.url()).searchParams.get('redirect'),
        '/dashboard/settings?tab=billing',
      );

      await session.page.locator('input[type="email"]').fill('merchant@linkos-test.local');
      await session.page.locator('input[type="password"]').fill('Password123!');
      await session.page.getByRole('button', { name: /sign in|log in/i }).first().click();

      await session.page.waitForURL(/\/dashboard\/settings/, { timeout: 7000 });
      const finalUrl = new URL(session.page.url());
      assert.equal(finalUrl.pathname, '/dashboard/settings');
      assert.equal(finalUrl.searchParams.get('tab'), 'billing');
    } finally {
      await session.close();
    }
  });

  it('Unauthenticated /dashboard/settings?tab=billing -> /login?redirect=... -> admin lands on /admin without member fetches', async () => {
    const session = await createRoleSession(harness, {
      role: 'guest',
      loginAsRole: 'owner',
      viewport: 'desktop',
    });
    try {
      await session.page.goto(`${harness.baseUrl}/dashboard/settings?tab=billing`, {
        waitUntil: 'networkidle',
      });
      await session.page.waitForURL(/\/login/, { timeout: 5000 });
      session.clearRequests();

      await session.page.locator('input[type="email"]').fill('owner@linkos-test.local');
      await session.page.locator('input[type="password"]').fill('Password123!');
      await session.page.getByRole('button', { name: /sign in|log in/i }).first().click();

      await session.page.waitForURL(/\/admin/, { timeout: 7000 });
      assert.ok(new URL(session.page.url()).pathname.startsWith('/admin'));

      const memberFetches = session.requests.filter(
        (r) => r.pathname === '/rest/v1/profiles' || r.pathname === '/rest/v1/websites',
      );
      assert.equal(memberFetches.length, 0, 'Admin post-auth must not fire member profile/website fetches');
    } finally {
      await session.close();
    }
  });

  it('Admin on /admin -> Visit Public Site -> PublicNavbar Resources excludes My Support Tickets & includes What\'s New', async () => {
    const admin = await createRoleSession(harness, { role: 'owner', viewport: 'desktop' });
    try {
      await admin.page.goto(`${harness.baseUrl}/admin`, { waitUntil: 'networkidle' });
      // Click Visit Public Site in AdminLayout header/profile menu
      const profileTrigger = admin.page.getByRole('button', { name: /open profile menu/i }).first();
      await profileTrigger.waitFor({ state: 'visible', timeout: 5000 });
      await profileTrigger.click();

      const adminMenu = admin.page.getByRole('menu', { name: /profile menu/i });
      await adminMenu.waitFor({ state: 'visible', timeout: 5000 });
      const visitMenuItem = adminMenu.getByRole('menuitem', { name: /visit public site/i }).first();
      await visitMenuItem.click();
      await admin.page.waitForURL(`${harness.baseUrl}/`, { timeout: 5000 });

      await admin.page.getByRole('button', { name: /resources/i }).first().click();
      const dropdown = admin.page.locator('nav[aria-label="Main"] .ios-glass-popover').first();
      await dropdown.waitFor({ state: 'visible', timeout: 5000 });
      const text = await dropdown.innerText();
      assert.ok(text.includes("What's New"), 'Admin on public site must see What\'s New');
      assert.ok(!text.includes('My Support Tickets'), 'Admin on public site must NOT see My Support Tickets');
    } finally {
      await admin.close();
    }
  });

  it('Dark mode toggle in SettingsPage persists to EditProfilePage and PlanUpgradeDrawer', async () => {
    const member = await createRoleSession(harness, {
      role: 'member',
      viewport: 'desktop',
      darkMode: false,
    });
    try {
      await member.page.goto(`${harness.baseUrl}/dashboard/settings`, { waitUntil: 'networkidle' });
      const darkBtn = member.page
        .getByRole('radio', { name: /^dark$/i })
        .or(member.page.getByRole('tab', { name: /^dark$/i }))
        .or(member.page.getByRole('button', { name: /^dark$/i }))
        .first();
      await darkBtn.click();
      await member.page.waitForFunction(() => document.documentElement.classList.contains('dark'), null, {
        timeout: 5000,
      });

      // Open PlanUpgradeDrawer from SettingsPage and verify dark mode background
      const upgradeBtn = member.page.getByRole('button', { name: /upgrade/i }).first();
      await upgradeBtn.waitFor({ state: 'visible', timeout: 5000 });
      await upgradeBtn.click();
      const drawerDialog = member.page.getByRole('dialog').first();
      await drawerDialog.waitFor({ state: 'visible', timeout: 5000 });
      const drawerSheet = drawerDialog.locator('.ios-modal-solid').first();
      await drawerSheet.waitFor({ state: 'visible', timeout: 5000 });
      const drawerBg = await drawerSheet.evaluate((el) => getComputedStyle(el).backgroundColor);
      assert.ok(
        drawerBg && drawerBg !== 'rgba(0, 0, 0, 0)' && drawerBg !== 'transparent',
        `PlanUpgradeDrawer must have non-empty computed backgroundColor (got "${drawerBg}")`,
      );
      assert.notEqual(
        drawerBg,
        'rgb(255, 255, 255)',
        'PlanUpgradeDrawer must not have bright white rgb(255, 255, 255) background in dark mode',
      );
      await member.page.keyboard.press('Escape');
      await drawerDialog.waitFor({ state: 'hidden', timeout: 5000 });

      // Navigate to EditProfilePage and verify dark mode persists
      await member.page.getByRole('link', { name: /edit profile/i }).first().click();
      await member.page.waitForURL(/\/dashboard\/profile/, { timeout: 5000 });
      assert.equal(
        await member.page.evaluate(() => document.documentElement.classList.contains('dark')),
        true,
        'Dark mode must persist across dashboard route navigation to EditProfilePage',
      );
      const profileCardBgs = await member.page.evaluate(() => {
        const cards = Array.from(document.querySelectorAll('main [class*="rounded-2xl"]'));
        return cards
          .filter((el) => {
            const style = getComputedStyle(el);
            return style.display !== 'none' && style.visibility !== 'hidden' && el.getBoundingClientRect().height > 40;
          })
          .map((el) => getComputedStyle(el).backgroundColor);
      });
      assert.ok(profileCardBgs.length >= 1, 'EditProfilePage must render at least 1 visible card');
      for (const [idx, bg] of profileCardBgs.entries()) {
        assert.notEqual(
          bg,
          'rgb(255, 255, 255)',
          `EditProfilePage card #${idx} must not have bright white rgb(255, 255, 255) background in dark mode`,
        );
      }
    } finally {
      await member.close();
    }
  });

  it('Guest -> /help/tickets -> /login?redirect=%2Fhelp%2Ftickets -> Member login -> lands on /help/tickets with My Tickets in SupportSidebar', async () => {
    const session = await createRoleSession(harness, {
      role: 'guest',
      loginAsRole: 'member',
      viewport: 'desktop',
    });
    try {
      await session.page.goto(`${harness.baseUrl}/help/tickets`, { waitUntil: 'networkidle' });
      await session.page.waitForURL(/\/login/, { timeout: 5000 });
      const loginUrl = new URL(session.page.url());
      assert.equal(loginUrl.pathname, '/login');
      assert.equal(loginUrl.searchParams.get('redirect'), '/help/tickets');

      await session.page.locator('input[type="email"]').fill('merchant@linkos-test.local');
      await session.page.locator('input[type="password"]').fill('Password123!');
      await session.page.getByRole('button', { name: /sign in|log in/i }).first().click();

      await session.page.waitForURL(/\/help\/tickets/, { timeout: 7000 });
      assert.equal(new URL(session.page.url()).pathname, '/help/tickets');

      const supportSidebar = session.page.locator('aside nav').first();
      await supportSidebar.waitFor({ state: 'visible', timeout: 5000 });
      const sidebarText = await supportSidebar.innerText();
      assert.ok(sidebarText.includes('My Tickets'), 'Authenticated member on /help/tickets must see My Tickets in SupportSidebar');
    } finally {
      await session.close();
    }
  });
});
