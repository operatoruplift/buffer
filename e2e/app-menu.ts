import type { Page } from '@playwright/test';

/** On a phone the funding and account actions live in the header sheet. */
export async function revealAppMenu(page: Page) {
  const opener = page.getByRole('button', { name: 'Open app menu' });
  if (!(await opener.isVisible())) return;
  if ((await opener.getAttribute('aria-expanded')) === 'true') return;
  await opener.click();
}
