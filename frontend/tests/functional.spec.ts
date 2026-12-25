import { test, expect } from '@playwright/test';

test.describe('Functional Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('app_lang', 'en');
      localStorage.setItem('app_onboarded', '1');
      localStorage.setItem('useCloudChoice', 'false');
    });
    try {
      await page.goto('/');
    } catch {}

    // wait until the app is fully rendered so interactions will work
    await page.locator('.guide-orb').waitFor({ timeout: 60000 });
    await page.waitForLoadState('networkidle').catch(() => {});
    // remove the Next.js devtools badge if it's present
    try {
      await page.evaluate(() => {
        const badge = document.querySelector('[aria-label="Open Next.js Dev Tools"]');
        if (badge) {
          badge.remove();
        }
      });
    } catch {}
    // give React a moment to attach event handlers
    await page.waitForTimeout(300);
  });

  test('the big button brings people in', async ({ page }) => {
    // wait for the title screen to clear
    await page.waitForTimeout(1500);
    const counter = page.getByRole('img', { name: /^Population:/ });
    await expect(counter).toHaveAttribute('aria-label', 'Population: 1');
    for (let i = 0; i < 5; i++) {
      await page.locator('.guide-orb').click();
    }
    await expect(counter).not.toHaveAttribute('aria-label', 'Population: 1');
  });

  test('should toggle modal', async ({ page, browserName, isMobile }) => {
    test.skip(
      browserName === 'webkit' || isMobile,
      'flaky on webkit; phones sign in from the settings',
    );

    const signInButton = page.getByRole('button', { name: 'Sign in' });
    await expect(signInButton).toBeVisible({ timeout: 10000 });

    // click the sign-in button and then wait for the auth modal content
    await signInButton.click({ force: true });
    // the auth dialog uses the same role and may be injected after a short animation
    await page.waitForSelector('div[role="dialog"] input[type="email"]', {
      state: 'visible',
      timeout: 15000,
    });

    // Use .first() when multiple close buttons exist
    await page.getByRole('button', { name: /close/i }).first().click({ force: true });
    await expect(page.getByRole('dialog')).not.toBeVisible();
  });

  test('admin page loads, hide storage modal and can simulate ticks', async ({ page }) => {
    try {
      await page.goto('/admin');
    } catch {}
    await page.waitForLoadState('networkidle').catch(() => {});
    // wait for any button containing "simulate" label (handles translation)
    const simButton = page.getByRole('button', { name: /simulate/i });
    await expect(simButton).toBeVisible({ timeout: 30000 });

    // storage modal should never appear (admin path suppresses it)
    const maybeModal = page.getByText('Storage Matrix');
    await expect(maybeModal).not.toBeVisible();

    // click simulation button and expect a notification
    await simButton.click({ force: true });
    await expect(page.getByText(/admin\.simulated|simulated/i)).toBeVisible({ timeout: 10000 });
  });

  test('tech page is reachable and you can research a node', async ({ page }) => {
    try {
      await page.goto('/tech');
    } catch {}
    await page.waitForLoadState('networkidle').catch(() => {});
    await expect(page.getByRole('heading', { name: 'Technology Tree' })).toBeVisible({
      timeout: 15000,
    });

    // wait for first research button and click it
    const researchButtons = page.getByRole('button', { name: /research/i });
    await researchButtons.first().click({ force: true });
    // after click button text should change to unresearch
    await expect(researchButtons.first()).toHaveText('Unresearch');
  });
});
