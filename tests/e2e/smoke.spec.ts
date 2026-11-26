import { expect, test } from '@playwright/test';

test('Typlay landing and typing test smoke flow', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');

  await page.getByRole('link', { name: 'شروع تست سرعت تایپ' }).click();
  await expect(page).toHaveURL(/\/test\/?$/);
  await expect(page.locator('h1')).toBeVisible();
});
