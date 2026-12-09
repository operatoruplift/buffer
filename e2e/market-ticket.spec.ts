import { expect, test } from '@playwright/test';

test('market route shows the sample price and rejects an empty order', async ({ page }) => {
  await page.goto('/app/market/btc');
  await expect(page.getByRole('heading', { name: 'BTC-PERP', exact: true })).toBeVisible();
  await expect(page.getByRole('main').getByRole('link', { name: 'Explorer', exact: true })).toBeVisible();
  await expect(page).toHaveTitle(/BTC-PERP/);
  const width = page.viewportSize()?.width ?? 1280;
  if (width < 900) await page.getByRole('button', { name: 'Open order ticket' }).click();
  await expect(page.getByText('Simulated. No wallet signature and no funds move.')).toBeVisible();
  await page.getByRole('button', { name: 'Review order' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Enter an amount' })).toHaveText('Enter an amount greater than 0.');
});

test('simulated ticket stores a paper position and lists it in the explorer', async ({ page }) => {
  await page.goto('/app/market/eth-4k');
  const width = page.viewportSize()?.width ?? 1280;
  if (width < 900) await page.getByRole('button', { name: 'Open order ticket' }).click();
  await page.getByRole('button', { name: 'Yes', exact: true }).click();
  await page.getByLabel('Amount, USDC').fill('25');
  await page.getByRole('button', { name: 'Review order' }).click();
  await expect(page.getByText('Confirm this simulated order. No funds move.')).toBeVisible();
  await page.getByRole('button', { name: 'Confirm simulated order' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Simulated position opened' })).toBeVisible();
  await page.getByRole('tab', { name: 'Your positions' }).click();
  await expect(page.getByRole('listitem').filter({ hasText: 'yes 25 USDC' })).toBeVisible();
  await page.goto('/app');
  await expect(page.getByRole('region', { name: 'Simulated positions' })).toContainText('ETH closes above $4k this month');
});
