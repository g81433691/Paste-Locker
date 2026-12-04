import { test, expect } from '@playwright/test';

test('TC1 register a new account', async ({ page }) => {
  await page.goto('http://localhost:3000/register');
  await page.getByLabel('Username').fill('stu' + Date.now());
  await page.getByLabel('Password').fill('password123');
  await page.getByRole('button', { name: 'Register' }).click();

  await expect(page.getByRole('heading', { name: 'Login' })).toBeVisible();
});