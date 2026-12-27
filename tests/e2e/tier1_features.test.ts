import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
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

describe('Tier 1 — Feature Coverage (PROJECT.md Features #1–#14)', () => {
  it('Feature 1: Dashboard sidebar & Admin sidebar render unified role-filtered nav groups', async () => {
    const member = await createRoleSession(harness, { role: 'member', viewport: 'desktop' });
    try {
      await member.page.goto(`${harness.baseUrl}/dashboard`, { waitUntil: 'networkidle' });
      const sidebarText = await member.page.locator('aside').first().innerText();
      for (const label of [
        'Overview',
        'My Websites',
        'New Website',
        'Templates',
        'Products & Catalog',
        'Orders & Leads',
        'Analytics',
        'Share & QR Code',
        'Edit Profile',
        'Notifications',
        'Settings & Billing',
      ]) {
        assert.ok(sidebarText.includes(label), `Dashboard sidebar must include "${label}"`);
      }
    } finally {
      await member.close();
    }

    const support = await createRoleSession(harness, { role: 'support', viewport: 'desktop' });
    try {
      await support.page.goto(`${harness.baseUrl}/admin`, { waitUntil: 'networkidle' });
      const adminAside = await support.page.locator('aside').first().innerText();
      assert.ok(adminAside.includes('Users'), 'Support admin must see Users');
      assert.ok(adminAside.includes('Support Tickets'), 'Support admin must see Support Tickets');
      assert.ok(!adminAside.includes('Manage Admins'), 'Support admin must NOT see Manage Admins');
      assert.ok(!adminAside.includes('Plans & Payments'), 'Support admin must NOT see Plans & Payments');
    } finally {
      await support.close();
    }
  });

  it('Feature 2: PublicNavbar passes pausedWebsiteCount, onShare, and onRequestLogout to AccountMenuPopover & MenuDrawer', async () => {
    // Desktop AccountMenuPopover
    const desktopMember = await createRoleSession(harness, {
      role: 'member',
      viewport: 'desktop',
      pausedWebsiteCount: 2,
    });
    try {
      await desktopMember.page.goto(`${harness.baseUrl}/`, { waitUntil: 'networkidle' });
      const accountBtn = desktopMember.page.getByRole('button', { name: /open account menu/i }).first();
      await accountBtn.click();
      const popover = desktopMember.page.locator('[data-testid="account-menu-popover-public"]').first();
      await popover.waitFor({ state: 'visible', timeout: 5000 });
      const popoverText = await popover.innerText();
      assert.ok(
        /2\s*Paused/i.test(popoverText),
        'Desktop AccountMenuPopover on public surface must reflect pausedWebsiteCount (e.g. "2 Paused")',
      );
      assert.ok(
        /Log\s*Out|Sign\s*Out/i.test(popoverText),
        'Desktop AccountMenuPopover must expose logout action',
      );

      // Test onRequestLogout interaction on public AccountMenuPopover
      await popover.getByRole('menuitem', { name: /log\s*out|sign\s*out/i }).first().click();
      const confirmDialog = desktopMember.page.getByRole('dialog').first();
      await confirmDialog.waitFor({ state: 'visible', timeout: 5000 });
      assert.match(await confirmDialog.innerText(), /sign out/i, 'Logout confirmation dialog must open via onRequestLogout');
      await confirmDialog.getByRole('button', { name: /cancel/i }).first().click();
      await confirmDialog.waitFor({ state: 'hidden', timeout: 5000 });

      // Test onShare interaction on dashboard AccountMenuPopover (where Share & QR Code is exposed)
      await desktopMember.page.goto(`${harness.baseUrl}/dashboard`, { waitUntil: 'networkidle' });
      const dashAccountBtn = desktopMember.page.locator('[data-testid="account-menu-trigger-dashboard"]').first();
      await dashAccountBtn.click();
      const dashPopover = desktopMember.page.locator('[data-testid="account-menu-popover-dashboard"]').first();
      await dashPopover.waitFor({ state: 'visible', timeout: 5000 });
      await dashPopover.getByRole('menuitem', { name: /share/i }).first().click();
      const shareDialog = desktopMember.page.getByRole('dialog').first();
      await shareDialog.waitFor({ state: 'visible', timeout: 5000 });
      const closeShareBtn = shareDialog.getByRole('button', { name: /close/i }).first();
      await closeShareBtn.click();
      await shareDialog.waitFor({ state: 'hidden', timeout: 5000 });
    } finally {
      await desktopMember.close();
    }

    // Mobile MenuDrawer
    const mobileMember = await createRoleSession(harness, {
      role: 'member',
      viewport: 'mobile',
      pausedWebsiteCount: 2,
    });
    try {
      await mobileMember.page.goto(`${harness.baseUrl}/`, { waitUntil: 'networkidle' });
      const trigger = mobileMember.page.getByRole('button', { name: /open account and navigation menu/i });
      await trigger.click();
      const drawer = mobileMember.page.getByRole('dialog', { name: /navigation menu/i });
      await drawer.waitFor({ state: 'visible', timeout: 5000 });
      const drawerText = await drawer.innerText();
      assert.ok(
        /2\s*Paused/i.test(drawerText),
        'Mobile MenuDrawer on public surface must reflect pausedWebsiteCount ("2 Paused")',
      );
      assert.ok(
        /Log\s*Out|Sign\s*Out/i.test(drawerText),
        'Mobile MenuDrawer must expose logout action',
      );

      // Test onShare inside MenuDrawer if exposed, and onRequestLogout
      const drawerShareBtn = drawer.getByRole('button', { name: /share/i }).first();
      if ((await drawerShareBtn.count()) > 0 && (await drawerShareBtn.isVisible())) {
        await drawerShareBtn.click();
        const shareDialog = mobileMember.page.getByRole('dialog').filter({ hasNotText: /navigation menu/i }).first();
        await shareDialog.waitFor({ state: 'visible', timeout: 5000 });
        await shareDialog.getByRole('button', { name: /close/i }).first().click();
        await shareDialog.waitFor({ state: 'hidden', timeout: 5000 });
        await trigger.click();
        await drawer.waitFor({ state: 'visible', timeout: 5000 });
      }

      await drawer.getByRole('button', { name: /log\s*out|sign\s*out/i }).first().click();
      const confirmDialog = mobileMember.page.getByRole('dialog').filter({ hasText: /sign out/i }).first();
      await confirmDialog.waitFor({ state: 'visible', timeout: 5000 });
      await confirmDialog.getByRole('button', { name: /cancel/i }).first().click();
    } finally {
      await mobileMember.close();
    }
  });

  it('Feature 3: AccountMenuPopover parity on public surface & AdminLayout profile menu alignment', async () => {
    const member = await createRoleSession(harness, { role: 'member', viewport: 'desktop' });
    try {
      await member.page.goto(`${harness.baseUrl}/`, { waitUntil: 'networkidle' });
      await member.page.getByRole('button', { name: /open account menu/i }).first().click();
      const menu = member.page.locator('[data-testid="account-menu-popover-public"]').first();
      await menu.waitFor({ state: 'visible', timeout: 5000 });
      const menuText = await menu.innerText();
      assert.ok(menuText.includes('Go to Dashboard'), 'Member public AccountMenuPopover must include Go to Dashboard');
      assert.ok(menuText.includes('Edit Profile'), 'Member public AccountMenuPopover must include Edit Profile');
    } finally {
      await member.close();
    }

    const admin = await createRoleSession(harness, { role: 'owner', viewport: 'desktop' });
    try {
      await admin.page.goto(`${harness.baseUrl}/`, { waitUntil: 'networkidle' });
      const adminPublicBtn = admin.page.getByRole('button', { name: /open account menu/i }).first();
      await adminPublicBtn.waitFor({ state: 'visible', timeout: 10_000 });
      await adminPublicBtn.click();
      const publicMenu = admin.page.locator('[data-testid="account-menu-popover-public"]').first();
      await publicMenu.waitFor({ state: 'visible', timeout: 5000 });
      await publicMenu.getByText('Admin Control Center').waitFor({ state: 'visible', timeout: 5000 });
      const menuText = await publicMenu.innerText();
      assert.ok(menuText.includes('Admin Control Center'), 'Admin public AccountMenuPopover must include Admin Control Center');
      assert.ok(menuText.includes('Visit Public Site'), 'Admin public AccountMenuPopover must include Visit Public Site');
      assert.ok(!menuText.includes('Go to Dashboard'), 'Admin public AccountMenuPopover must NOT include member Go to Dashboard');

      // Verify AdminLayout profile menu alignment on /admin
      await admin.page.goto(`${harness.baseUrl}/admin`, { waitUntil: 'networkidle' });
      await admin.page.getByRole('button', { name: /open profile menu/i }).first().click();
      const adminProfileMenu = admin.page.getByRole('menu', { name: /profile menu/i });
      await adminProfileMenu.waitFor({ state: 'visible', timeout: 5000 });
      const adminMenuText = await adminProfileMenu.innerText();
      assert.ok(adminMenuText.includes('Edit Profile'), 'AdminLayout profile menu must include Edit Profile');
      assert.ok(adminMenuText.includes('Visit Public Site'), 'AdminLayout profile menu must include Visit Public Site');
      assert.ok(/Log\s*Out|Sign\s*Out/i.test(adminMenuText), 'AdminLayout profile menu must include Log Out');
    } finally {
      await admin.close();
    }
  });

  it('Feature 4: Public Resources menu excludes My Support Tickets for guest & admin, includes What\'s New', async () => {
    const assertResourcesMenu = async (
      page: import('playwright-core').Page,
      expectTickets: boolean,
      roleLabel: string,
    ) => {
      await page.goto(`${harness.baseUrl}/`, { waitUntil: 'networkidle' });
      await page.getByRole('button', { name: /resources/i }).first().click();
      const dropdown = page.locator('nav[aria-label="Main"] .ios-glass-popover').first();
      await dropdown.waitFor({ state: 'visible', timeout: 5000 });
      const text = await dropdown.innerText();
      assert.ok(text.includes("What's New"), `${roleLabel} Resources dropdown must include What's New (/announcements)`);
      if (expectTickets) {
        assert.ok(text.includes('My Support Tickets'), `${roleLabel} Resources dropdown must include My Support Tickets`);
      } else {
        assert.ok(!text.includes('My Support Tickets'), `${roleLabel} Resources dropdown must NOT include My Support Tickets`);
      }
    };

    const guest = await createRoleSession(harness, { role: 'guest', viewport: 'desktop' });
    try {
      await assertResourcesMenu(guest.page, false, 'Guest');
    } finally {
      await guest.close();
    }

    const admin = await createRoleSession(harness, { role: 'owner', viewport: 'desktop' });
    try {
      await assertResourcesMenu(admin.page, false, 'Admin');
    } finally {
      await admin.close();
    }

    const member = await createRoleSession(harness, { role: 'member', viewport: 'desktop' });
    try {
      await assertResourcesMenu(member.page, true, 'Member');
    } finally {
      await member.close();
    }
  });

  it('Feature 5: MobileTabBar renders on DesignStudioPage and highlights only matching route tabs', async () => {
    const guest = await createRoleSession(harness, { role: 'guest', viewport: 'mobile' });
    try {
      await guest.page.goto(`${harness.baseUrl}/studio`, { waitUntil: 'networkidle' });
      const dock = guest.page.locator('nav[aria-label="Primary"]');
      await dock.waitFor({ state: 'visible', timeout: 5000 });
      assert.equal(await dock.isVisible(), true, 'DesignStudioPage must render MobileTabBar');

      await guest.page.goto(`${harness.baseUrl}/templates`, { waitUntil: 'networkidle' });
      const activeTabs = await guest.page.locator('nav[aria-label="Primary"] a[aria-current="page"]').allInnerTexts();
      assert.deepEqual(activeTabs.map((t) => t.trim()), ['Templates'], 'Only Templates tab should be active on /templates');
    } finally {
      await guest.close();
    }
  });

  it('Feature 6: Unauthenticated /dashboard/settings?tab=billing redirects to /login with encoded redirect param', async () => {
    const guest = await createRoleSession(harness, { role: 'guest', viewport: 'desktop' });
    try {
      await guest.page.goto(`${harness.baseUrl}/dashboard/settings?tab=billing`, { waitUntil: 'networkidle' });
      await guest.page.waitForURL(/\/login/, { timeout: 5000 });
      const current = new URL(guest.page.url());
      assert.equal(current.pathname, '/login');
      assert.equal(
        current.searchParams.get('redirect'),
        '/dashboard/settings?tab=billing',
        'Login redirect must preserve full pathname + search',
      );
    } finally {
      await guest.close();
    }
  });

  it('Feature 7: Early Admin Guard redirects verified admin to /admin before firing member profile/website fetches', async () => {
    const admin = await createRoleSession(harness, { role: 'owner', viewport: 'desktop' });
    try {
      admin.clearRequests();
      await admin.page.goto(`${harness.baseUrl}/dashboard`, { waitUntil: 'networkidle' });
      await admin.page.waitForURL(/\/admin/, { timeout: 7000 });
      assert.ok(new URL(admin.page.url()).pathname.startsWith('/admin'), 'Admin must be redirected to /admin');

      const memberFetches = admin.requests.filter(
        (r) => r.pathname === '/rest/v1/profiles' || r.pathname === '/rest/v1/websites',
      );
      assert.equal(
        memberFetches.length,
        0,
        `Early admin guard must redirect before firing member fetches, but saw: ${JSON.stringify(memberFetches)}`,
      );
    } finally {
      await admin.close();
    }
  });

  it('Feature 8: Guest route & sidebar guards on /help/tickets, /help/my-feedback, SupportSidebar, FeedbackSidebar, HelpCenterPage', async () => {
    const guest = await createRoleSession(harness, { role: 'guest', viewport: 'desktop' });
    try {
      // /help/tickets should redirect guest to /login?redirect=...
      await guest.page.goto(`${harness.baseUrl}/help/tickets`, { waitUntil: 'networkidle' });
      await guest.page.waitForURL(/\/login/, { timeout: 5000 });
      assert.equal(new URL(guest.page.url()).searchParams.get('redirect'), '/help/tickets');

      // /help/my-feedback should redirect guest to /login?redirect=...
      await guest.page.goto(`${harness.baseUrl}/help/my-feedback`, { waitUntil: 'networkidle' });
      await guest.page.waitForURL(/\/login/, { timeout: 5000 });
      assert.equal(new URL(guest.page.url()).searchParams.get('redirect'), '/help/my-feedback');

      // SupportSidebar on /help/contact must not show My Tickets for guest
      await guest.page.goto(`${harness.baseUrl}/help/contact`, { waitUntil: 'networkidle' });
      const supportNav = await guest.page.locator('aside nav').first().innerText();
      assert.ok(!supportNav.includes('My Tickets'), 'Guest SupportSidebar must hide My Tickets');

      // FeedbackSidebar on /help/feedback must not show My Feedback / My Tickets for guest
      await guest.page.goto(`${harness.baseUrl}/help/feedback`, { waitUntil: 'networkidle' });
      const feedbackNav = await guest.page.locator('aside nav').first().innerText();
      assert.ok(!feedbackNav.includes('My Feedback'), 'Guest FeedbackSidebar must hide My Feedback');
      assert.ok(!feedbackNav.includes('My Tickets'), 'Guest FeedbackSidebar must hide My Tickets');

      // HelpCenterPage Account & Settings link must gate guest through /login?redirect=/dashboard/settings
      await guest.page.goto(`${harness.baseUrl}/help`, { waitUntil: 'networkidle' });
      const accountSettingsLink = guest.page.getByRole('link', { name: /account\s*&\s*settings/i }).first();
      await accountSettingsLink.scrollIntoViewIfNeeded();
      await accountSettingsLink.click();
      await guest.page.waitForURL(/\/login/, { waitUntil: 'commit', timeout: 5000 });
      assert.equal(
        new URL(guest.page.url()).searchParams.get('redirect'),
        '/dashboard/settings',
        'Guest clicking Account & Settings on /help must be gated to /login?redirect=/dashboard/settings',
      );
    } finally {
      await guest.close();
    }
  });

  it('Feature 9: DashboardLayout sidebar & mobile header account trigger parity', async () => {
    const mobileMember = await createRoleSession(harness, { role: 'member', viewport: 'mobile' });
    try {
      await mobileMember.page.goto(`${harness.baseUrl}/dashboard`, { waitUntil: 'networkidle' });
      const header = mobileMember.page.locator('header').first();
      const accountTrigger = header.locator('button[aria-label*="account" i], button[aria-label*="menu" i]').first();
      assert.equal(await accountTrigger.isVisible(), true, 'Mobile DashboardLayout header must include a visible account/menu trigger');
      await accountTrigger.click();
      const menuOrDrawer = mobileMember.page.locator('[role="menu"], [role="dialog"]').first();
      await menuOrDrawer.waitFor({ state: 'visible', timeout: 5000 });
      const menuText = await menuOrDrawer.innerText();
      assert.ok(menuText.includes('New Website'), 'Mobile DashboardLayout menu/drawer must expose New Website');
      assert.ok(menuText.includes('Notifications'), 'Mobile DashboardLayout menu/drawer must expose Notifications');
    } finally {
      await mobileMember.close();
    }
  });

  it('Feature 10: Legacy /dashboard/pages/:pageId redirects cleanly to canonical dashboard route', async () => {
    const member = await createRoleSession(harness, { role: 'member', viewport: 'desktop' });
    try {
      await member.page.goto(`${harness.baseUrl}/dashboard/pages/page_1`, { waitUntil: 'networkidle' });
      await member.page.waitForURL(/\/dashboard\/(editor|websites)/, { timeout: 5000 }).catch(() => undefined);
      const pathname = new URL(member.page.url()).pathname;
      assert.match(
        pathname,
        /^\/dashboard\/(editor|websites)/,
        `Legacy /dashboard/pages/:pageId must redirect to /dashboard/editor or /dashboard/websites, got ${pathname}`,
      );
    } finally {
      await member.close();
    }
  });

  it('Feature 11: Invariant test tests/assets_bundle.test.ts passes without packageManager in package.json', () => {
    const tsxBin = path.join(process.cwd(), 'node_modules/.bin/tsx');
    execFileSync(tsxBin, ['--test', 'tests/assets_bundle.test.ts'], {
      cwd: process.cwd(),
      stdio: 'pipe',
      timeout: 30_000,
    });
  });

  it('Feature 12: SettingsPage is organized into Account & Security, Plan & Billing, Primary Page & Domains, App Preferences', async () => {
    const member = await createRoleSession(harness, { role: 'member', viewport: 'desktop' });
    try {
      await member.page.goto(`${harness.baseUrl}/dashboard/settings`, { waitUntil: 'networkidle' });
      const main = member.page.locator('main');
      const pageText = await main.innerText();
      for (const section of [
        'Account & Security',
        'Plan & Billing',
        'Primary Page',
        'App Preferences',
      ]) {
        assert.ok(
          pageText.includes(section),
          `SettingsPage must display reorganized section "${section}"`,
        );
      }

      // Verify grouped controls inside the sections
      assert.ok(
        (await main.getByRole('button', { name: /upgrade/i }).count()) > 0,
        'Plan & Billing section must contain an Upgrade control',
      );
      assert.ok(
        (await main.locator('input[type="text"]').count()) >= 1,
        'Primary Page & Domains section must contain URL slug / domain inputs',
      );
      for (const themeLabel of [/^light$/i, /^dark$/i, /^system$/i]) {
        const themeControl = main
          .getByRole('radio', { name: themeLabel })
          .or(main.getByRole('tab', { name: themeLabel }))
          .or(main.getByRole('button', { name: themeLabel }));
        assert.ok(
          (await themeControl.count()) > 0,
          `App Preferences section must contain ${themeLabel} theme control`,
        );
      }
    } finally {
      await member.close();
    }
  });

  it('Feature 13: SettingsPage Primary Page URL Slug vs EditProfilePage Account Handle reconciliation', async () => {
    const member = await createRoleSession(harness, { role: 'member', viewport: 'desktop' });
    try {
      await member.page.goto(`${harness.baseUrl}/dashboard/settings`, { waitUntil: 'networkidle' });
      const settingsText = await member.page.locator('main').innerText();
      assert.ok(
        /Primary Page URL|Page URL Slug/i.test(settingsText),
        'SettingsPage must clearly label Primary Page URL / Slug',
      );

      await member.page.goto(`${harness.baseUrl}/dashboard/profile`, { waitUntil: 'networkidle' });
      const profileText = await member.page.locator('main').innerText();
      assert.ok(
        /Account Handle|Account Username/i.test(profileText),
        'EditProfilePage must clearly label Account Handle / Account Username',
      );
    } finally {
      await member.close();
    }
  });

  it('Feature 14: Dark mode styles SettingsPage cards & PlanUpgradeDrawer without bright white backgrounds', async () => {
    const member = await createRoleSession(harness, {
      role: 'member',
      viewport: 'desktop',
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

      const cardBgs = await member.page.evaluate(() => {
        const cards = Array.from(document.querySelectorAll('main [class*="rounded-2xl"]'));
        return cards
          .filter((el) => {
            const style = getComputedStyle(el);
            const bg = style.backgroundColor;
            return (
              style.display !== 'none' &&
              style.visibility !== 'hidden' &&
              el.getBoundingClientRect().height > 40 &&
              bg !== 'rgba(0, 0, 0, 0)' &&
              bg !== 'transparent'
            );
          })
          .map((el) => getComputedStyle(el).backgroundColor);
      });

      assert.ok(
        cardBgs.length >= 2,
        `Expected at least 2 visible SettingsPage cards with backgroundColor, found ${cardBgs.length}`,
      );
      for (const [idx, bg] of cardBgs.entries()) {
        assert.notEqual(
          bg,
          'rgb(255, 255, 255)',
          `SettingsPage card #${idx} in dark mode must not have bright white rgb(255, 255, 255) background`,
        );
      }

      // Open PlanUpgradeDrawer via Upgrade button and assert non-white dark-mode background
      const upgradeBtn = member.page.getByRole('button', { name: /upgrade/i }).first();
      await upgradeBtn.waitFor({ state: 'visible', timeout: 5000 });
      await upgradeBtn.click();
      const dialog = member.page.getByRole('dialog').first();
      await dialog.waitFor({ state: 'visible', timeout: 5000 });
      const drawerSheet = dialog.locator('.ios-modal-solid').first();
      await drawerSheet.waitFor({ state: 'visible', timeout: 5000 });
      const drawerBg = await drawerSheet.evaluate((el) => getComputedStyle(el).backgroundColor);
      assert.ok(
        drawerBg && drawerBg !== 'rgba(0, 0, 0, 0)' && drawerBg !== 'transparent',
        `PlanUpgradeDrawer must have a non-empty computed backgroundColor (got "${drawerBg}")`,
      );
      assert.notEqual(
        drawerBg,
        'rgb(255, 255, 255)',
        'PlanUpgradeDrawer in dark mode must not have bright white rgb(255, 255, 255) background',
      );
    } finally {
      await member.close();
    }
  });
});
