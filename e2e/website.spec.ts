import { expect, test } from '@playwright/test';

test('website preset uses real scenario arithmetic and leads to the explorer', async ({ page }) => {
  await page.goto('/');
  const preview = page.getByLabel('Interactive price scenario');
  await expect(preview.locator('.buffer-preview-value')).toContainText('+3,500.00');
  await expect(preview.locator('.buffer-preview-position')).toHaveCount(2);
  await expect(preview.locator('.buffer-preview-position img')).toHaveCount(2);
  await expect.poll(() => preview.locator('.buffer-preview-position img').evaluateAll(images => images.every(image => (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
  await expect(page.getByText('PUBLIC SCENARIO / DEMO', { exact: true })).toHaveCount(0);
  await expect(page.getByText('DEMO', { exact: true })).toHaveCount(0);
  await preview.getByRole('button', { name: '0%', exact: true }).click();
  await expect(preview.locator('.buffer-preview-value')).toContainText('0.00');
  await preview.getByRole('button', { name: '+20%', exact: true }).click();
  await expect(preview.locator('.buffer-preview-value')).toContainText('7,000.00');
  await expect(preview.locator('.buffer-preview-value')).toContainText('−');
  const width = await page.evaluate(() => ({ document: document.documentElement.scrollWidth, viewport: innerWidth }));
  expect(width.document).toBeLessThanOrEqual(width.viewport);
  await page.getByRole('link', { name: 'Explore Buffer', exact: true }).click();
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByText('Demo mode', { exact: true })).toBeVisible();
});

test('optional account route gives a working public path when accounts are off or pending', async ({ page }) => {
  await page.goto('/auth?mode=signup');
  // The same test runs against a build with accounts on and against production while they are off.
  await expect(page.getByRole('heading', { name: /^(Create your account|Accounts are switched off)$/ })).toBeVisible();
  const pending = page.getByText(/Cloud accounts are being configured|Nobody can sign in or create an account right now/);
  if (await pending.isVisible()) {
    await expect(page.getByRole('button', { name: 'Create account', exact: true })).toHaveCount(0);
  } else {
    await expect(page.getByLabel('Email address')).toBeVisible();
    await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('minlength', '12');
  }
  const width = await page.evaluate(() => ({ document: document.documentElement.scrollWidth, viewport: innerWidth }));
  expect(width.document).toBeLessThanOrEqual(width.viewport);
  await page.getByRole('link', { name: 'Continue without an account' }).click();
  await expect(page.getByText('Demo mode', { exact: true })).toBeVisible();
});
