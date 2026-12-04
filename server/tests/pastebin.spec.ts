import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  // want to run before each test and signs  on each page.
  await page.goto('http://localhost:3000/login');
  await page.getByLabel('Username').fill('pub1');
  await page.getByLabel('Password').fill('123456');
  await page.getByRole('button', { name: 'Login' }).click();
});

test('TC2 F2 log in and see the home page', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Recent Public Pastes' })).toBeVisible();
});

test('TC3 F3 create a paste and see it on the Home Page', async ({ page }) => {
  const pasteContent = 'TC3 ' + Date.now();
  await page.goto('http://localhost:3000/add');
  await page.getByLabel('Paste content').fill(pasteContent);
  await page.getByLabel('Visibility').selectOption('public');
  await page.getByRole('button', { name: 'Create Paste' }).click();

  await expect(page.getByRole('listitem').filter({ hasText: pasteContent })).toBeVisible();
});

test('TC4 F4 open a paste and see its text', async ({ page }) => {
  const pasteContent = 'TC4 ' + Date.now();
  await page.goto('http://localhost:3000/add');
  await page.getByLabel('Paste contents').fill(pasteContent);
  await page.getByLabel('Visibility').selectOption('private');
  await page.getByRole('button', { name: 'Create Paste' }).click();

  await page.getByRole('listitem').filter({ hasText: pasteContent }).getByRole('link').click();
  await expect(page.getByText(pasteContent)).toBeVisible();
});

test('TC6 F6 delete my own paste', async ({ page }) => {
  const pasteContent = 'TC6 ' + Date.now();
  await page.goto('http://localhost:3000/add');
  await page.getByLabel('Paste contents').fill(pasteContent);
  await page.getByLabel('Visibility').selectOption('private');
  await page.getByRole('button', { name: 'Create Paste' }).click();
  await page.getByRole('listitem').filter({ hasText: pasteContent }).getByRole('link').click();

  const url = page.url();

  await page.getByRole('button', { name: 'Delete' }).click();
  await page.goto(url);
  await expect(page.getByText('Paste wasnt found')).toBeVisible();
});

test('TC7 Ensuring another user cannot open my private paste', async ({ page }) => {
  const pasteContent = 'TC7 ' + Date.now();
  // signed in as user by beforeEach
  await page.goto('http://localhost:3000/add');
  await page.getByLabel('Paste contents').fill(pasteContent);
  await page.getByLabel('Visibility').selectOption('private');
  await page.getByRole('button', { name: 'Create Paste' }).click();
  await page.getByRole('listitem').filter({ hasText: pasteContent }).getByRole('link').click();

  const url = page.url();

  await page.getByRole('link', { name: 'Logout' }).click();
  await page.goto('http://localhost:3000/login');
  await page.getByLabel('Username').fill('pub2');
  await page.getByLabel('Password').fill('123456');
  await page.getByRole('button', { name: 'Login' }).click();

  await page.goto(url);
  await expect(page.getByText('Paste not found')).toBeVisible();
});