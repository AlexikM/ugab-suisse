import { expect, test } from '@playwright/test';

/**
 * The two languages of the site, checked where they actually live — in a
 * browser.
 *
 * What can go wrong and is not visible in the build output: the switcher can
 * drop you on the home page instead of the page you were reading, and a page
 * can declare one language while being written in the other.
 *
 * What a page does when a string is missing in English — serve French and say
 * so — cannot be shown by a browser while English is complete. It is held by
 * tests/content/language-fallback.test.ts.
 */

const DEEP_PAGE = './a-propos/';

test('switching language keeps you on the page you were reading', async ({ page }) => {
  await page.goto(DEEP_PAGE);

  await page
    .getByRole('link', { name: /English/i })
    .first()
    .click();
  await expect(page).toHaveURL(/\/en\/a-propos\/?$/);

  // And back again, because a one-way switcher is a half-working one.
  await page
    .getByRole('link', { name: /Français/i })
    .first()
    .click();
  await expect(page).toHaveURL(/\/a-propos\/?$/);
});

test('every locale declares the language it is actually written in', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');

  await page.goto('./en/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('no page is announcing a fallback, and the switcher offers two languages', async ({
  page,
}) => {
  for (const route of ['./', './en/', './en/mentions-legales/', './en/evenements/']) {
    await page.goto(route);
    await expect(page.locator('[data-language-fallback]'), `${route} falls back`).toHaveCount(0);
  }

  await page.goto('./');
  await expect(page.locator('a[href*="/hy/"]')).toHaveCount(0);
});

test('there is no Armenian address', async ({ page }) => {
  const response = await page.goto('./hy/');
  expect(response?.status()).toBe(404);
});

test('the donate call to action is reachable from every page', async ({ page }) => {
  for (const route of ['./', './a-propos/', './evenements/', './contact/']) {
    await page.goto(route);
    const donate = page
      .getByRole('navigation')
      .getByRole('link', { name: /faire un don|donate/i })
      .first();
    await expect(donate, `${route} should offer the donate CTA`).toBeVisible();
  }
});
