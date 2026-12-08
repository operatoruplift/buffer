import { expect, test, type Page } from '@playwright/test';

const routes = ['/', '/app', '/app/funding', '/auth', '/demo', '/privacy', '/brand-kit', '/missing-page'];
const widths = [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1280, height: 900 },
] as const;

async function paint(page: Page, theme: 'light' | 'dark') {
  await page.addInitScript((chosen) => {
    try { localStorage.setItem('buffer-theme', chosen); } catch { /* storage can be blocked */ }
  }, theme);
}

test.describe('theme surfaces stay inside the viewport', () => {
  for (const theme of ['light', 'dark'] as const) {
    for (const size of widths) {
      test(`${theme} ${size.name}`, async ({ page }) => {
        await page.setViewportSize({ width: size.width, height: size.height });
        await paint(page, theme);
        for (const route of routes) {
          await page.goto(route);
          await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
          const box = await page.evaluate(() => ({
            scroll: document.documentElement.scrollWidth,
            view: window.innerWidth,
            background: getComputedStyle(document.body).backgroundColor,
          }));
          expect(box.scroll, route).toBeLessThanOrEqual(box.view + 1);
          if (theme === 'dark') expect(box.background).not.toBe('rgb(255, 255, 255)');
          if (theme === 'light') expect(box.background).not.toBe('rgb(4, 5, 7)');
        }
        const toggle = page.getByRole('button', { name: theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode' });
        if (await toggle.count()) {
          await toggle.first().click();
          await expect(page.locator('html')).toHaveAttribute('data-theme', theme === 'dark' ? 'light' : 'dark');
        }
      });
    }
  }
});
