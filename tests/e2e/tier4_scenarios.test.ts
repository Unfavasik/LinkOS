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

describe('Tier 4 — Real-World Application Scenarios', () => {
  it('Journey 1: Guest -> Public exploration -> Auth redirect -> Dashboard -> Edit Profile vs Settings -> Public -> Sign Out', async () => {
    const session = await createRoleSession(harness, {
      role: 'guest',
      loginAsRole: 'member',
      viewport: 'desktop',
    });
    try {
      // 1. Public exploration
      await session.page.goto(`${harness.baseUrl}/`, { waitUntil: 'networkidle' });
      await session.page.goto(`${harness.baseUrl}/pricing`, { waitUntil: 'networkidle' });
      await session.page.goto(`${harness.baseUrl}/studio`, { waitUntil: 'networkidle' });

      // 2. Unauthenticated dashboard settings access preserves redirect
      await session.page.goto(`${harness.baseUrl}/dashboard/settings`, { waitUntil: 'networkidle' });
      await session.page.waitForURL(/\/login/, { timeout: 5000 });
      assert.equal(new URL(session.page.url()).searchParams.get('redirect'), '/dashboard/settings');

      // 3. Sign in as Member
      await session.page.locator('input[type="email"]').fill('merchant@linkos-test.local');
      await session.page.locator('input[type="password"]').fill('Password123!');
      await session.page.getByRole('button', { name: /sign in|log in/i }).first().click();
      await session.page.waitForURL(/\/dashboard\/settings/, { timeout: 7000 });

      // 4. Verify SettingsPage vs EditProfilePage distinction
      await session.page.locator('main').getByText('Account & Security').first().waitFor({ state: 'visible', timeout: 10_000 });
      const settingsText = await session.page.locator('main').innerText();
      assert.ok(settingsText.includes('Account & Security'), 'SettingsPage must show Account & Security');

      await session.page.getByRole('link', { name: /edit profile/i }).first().click();
      await session.page.waitForURL(/\/dashboard\/profile/, { timeout: 5000 });
      const profileText = await session.page.locator('main').innerText();
      assert.ok(/Account Handle|Account Username/i.test(profileText), 'EditProfilePage must show Account Handle');

      // 5. Visit Public Site & Sign Out
      await session.page.goto(`${harness.baseUrl}/`, { waitUntil: 'networkidle' });
      await session.page.getByRole('button', { name: /open account menu/i }).first().click();
      const publicMenu = session.page.locator('[data-testid="account-menu-popover-public"]').first();
      await publicMenu.waitFor({ state: 'visible', timeout: 5000 });
      await publicMenu.getByRole('menuitem', { name: /log\s*out|sign\s*out/i }).first().click();
      // Confirm logout dialog
      const confirmDialog = session.page.getByRole('dialog').first();
      await confirmDialog.waitFor({ state: 'visible', timeout: 5000 });
      await confirmDialog.getByRole('button', { name: /confirm|yes|log\s*out|sign\s*out/i }).last().click();
      await confirmDialog.waitFor({ state: 'hidden', timeout: 5000 });
      await session.page.getByRole('link', { name: /sign in|log in/i }).first().waitFor({ state: 'visible', timeout: 5000 });

      // 6. Verify guest state restored
      await session.page.goto(`${harness.baseUrl}/dashboard`, { waitUntil: 'networkidle' });
      await session.page.waitForURL(/\/login/, { timeout: 5000 });
    } finally {
      await session.close();
    }
  });

  it('Journey 2: Mobile merchant navigates Public -> MobileTabBar Dashboard -> Mobile Header -> Notifications & Settings', async () => {
    const mobile = await createRoleSession(harness, { role: 'member', viewport: 'mobile' });
    try {
      await mobile.page.goto(`${harness.baseUrl}/`, { waitUntil: 'networkidle' });
      const dashboardTab = mobile.page.locator('nav[aria-label="Primary"] a[href="/dashboard"]');
      await dashboardTab.waitFor({ state: 'visible', timeout: 15_000 });
      await dashboardTab.click();
      await mobile.page.waitForURL(/\/dashboard/, { timeout: 7000 });

      // Click visible mobile DashboardLayout header Notifications trigger
      const notifBtn = mobile.page.locator('header button[aria-label="Notifications"]').first();
      await notifBtn.waitFor({ state: 'visible', timeout: 5000 });
      await notifBtn.click();
      await mobile.page.waitForURL(/\/dashboard\/notifications/, { waitUntil: 'commit', timeout: 5000 });
      await mobile.page.locator('main').waitFor({ state: 'visible', timeout: 5000 });

      // Open mobile DashboardLayout header account menu and navigate to Settings
      const headerTrigger = mobile.page
        .locator('[data-testid="account-menu-trigger-dashboard"], header button[aria-label*="account" i], header button[aria-label*="menu" i]')
        .first();
      await headerTrigger.waitFor({ state: 'visible', timeout: 5000 });
      await headerTrigger.click();
      const accountMenu = mobile.page.locator('[data-testid="account-menu-popover-dashboard"], [role="dialog"]').first();
      await accountMenu.waitFor({ state: 'visible', timeout: 5000 });
      await accountMenu.getByRole('menuitem', { name: /settings/i }).first().click();
      await mobile.page.waitForURL(/\/dashboard\/settings/, { waitUntil: 'commit', timeout: 5000 });
    } finally {
      await mobile.close();
    }
  });
});
