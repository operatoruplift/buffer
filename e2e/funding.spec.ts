import { expect, test } from '@playwright/test';
import { revealAppMenu } from './app-menu';

const signature = '5vw9kWYdea7tgW7rT4hxRQk3pNzjoby1jjYzNzK29v8ecdLoo5UUKtAbvX1LbC3e7rFioXuxXaHmG3Uck9r4v7er';

const board = {
  retrievedAt: '2026-12-06T16:45:00.000Z',
  rows: [{
    market: 'SOL-PERP',
    base: 'SOL',
    marketIndex: 0,
    oraclePrice: '62.50',
    velocityLast: { percentPerHour: '0.00125', eightHourRestatement: '0.01', settledAt: '2026-12-06T16:00:00.000Z', payer: 'longs' },
    velocityAverage24h: '0.0012',
    velocityAverage7d: '0.00007',
    pacificaLast: { percentPerHour: '0.00125', eightHourRestatement: '0.01', settledAt: '2026-12-06T16:44:00.000Z', payer: 'longs' },
    pacificaNext: { percentPerHour: '0.0011', eightHourRestatement: '0.0088', settledAt: '2026-12-06T16:44:00.000Z', payer: 'longs' },
    pacificaOpenInterestUsd: '167101.14',
    phoenixLast: { percentPerHour: '-0.0004', eightHourRestatement: '-0.0032', settledAt: '2026-12-06T16:00:00.000Z', payer: 'shorts' },
    hyperliquid: { percentPerHour: '0.00086', eightHourRestatement: '0.00688', settledAt: null, payer: 'longs' },
    solanaSpread: { highest: ['Velocity'], lowest: ['Phoenix'] },
  }],
  liquidations: [{
    at: '2026-12-06T16:40:00.000Z',
    market: 'SOL-PERP',
    side: 'long',
    baseSize: '1.66',
    oraclePrice: '62.93',
    notionalUsd: '104.4638',
    marginFreedUsd: '3.35',
    signature,
    slot: 478251034,
  }],
  liquidationStats: { dayCount: '0', dayAmountUsd: '0', monthCount: '12', monthAmountUsd: '80.5' },
  sources: [
    { id: 'velocity', label: 'Velocity', state: 'ready', detail: 'Velocity hourly funding loaded.' },
    { id: 'pacifica', label: 'Pacifica', state: 'ready', detail: 'Pacifica hourly funding loaded.' },
    { id: 'phoenix', label: 'Phoenix', state: 'ready', detail: 'Phoenix funding prints loaded.' },
    { id: 'hyperliquid', label: 'Hyperliquid reference', state: 'ready', detail: 'Hyperliquid reference funding loaded. This venue does not settle on Solana.' },
    { id: 'liquidations', label: 'Velocity liquidations', state: 'unavailable', detail: 'Velocity liquidation prints did not load.' },
  ],
};

test('funding board renders public prints and does not invent a missing source', async ({ page }) => {
  await page.route('**/api/funding', (route) => route.fulfill({ json: board, headers: { 'Cache-Control': 'no-store' } }));
  await page.goto('/app');
  await revealAppMenu(page);
  await page.getByRole('link', { name: 'Funding', exact: true }).click();
  await expect(page).toHaveURL(/\/app\/funding$/);
  await expect(page.getByRole('heading', { name: 'Funding and liquidations.', exact: true })).toBeVisible();
  await expect(page.getByTestId('funding-velocity-SOL')).toContainText('+0.001250%');
  await expect(page.getByTestId('funding-velocity-SOL')).toContainText('longs pay');
  await expect(page.getByTestId('funding-phoenix-SOL')).toContainText('−0.000400%');
  await expect(page.getByTestId('funding-phoenix-SOL')).toContainText('shorts pay');
  await expect(page.getByTestId('funding-hyperliquid-SOL')).toContainText('As of this read');
  await expect(page.getByTestId('funding-row-SOL')).toContainText('High Velocity');
  await expect(page.getByTestId('source-liquidations')).toContainText('Unavailable');
  await expect(page.getByTestId('liquidation-row')).toContainText('Long');
  await expect(page.getByRole('link', { name: `${signature.slice(0, 4)}…${signature.slice(-4)}` })).toHaveAttribute('href', `https://solscan.io/tx/${signature}`);
  await page.getByRole('checkbox', { name: 'Show the 8 hour restatement' }).check();
  await expect(page.getByTestId('funding-velocity-SOL')).toContainText('+0.010000%');
  await expect(page.getByTestId('funding-velocity-SOL')).toContainText('8 hour restatement');
  await page.getByText('How these numbers are read', { exact: true }).click();
  await expect(page.getByText('Hyperliquid is a reference. It is not a Solana venue.')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});

test('a failed funding read stays on screen as an error', async ({ page }) => {
  await page.route('**/api/funding', (route) => route.fulfill({ status: 502, json: { error: { message: 'Funding rates did not load. Please retry.' } } }));
  await page.goto('/app/funding');
  await expect(page.getByRole('alert').filter({ hasText: 'Funding rates did not load. Please retry.' })).toBeVisible();
  await expect(page.getByTestId('funding-row-SOL')).toHaveCount(0);
});
