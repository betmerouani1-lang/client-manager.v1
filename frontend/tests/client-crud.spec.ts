import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:3000';

test.describe('Client CRUD', () => {
  let clientName = `TestClient_${Date.now()}`;
  let clientId = null;

  test('Create client', async ({ page }) => {
    await page.goto(`${BASE_URL}/clients`);
    await page.click('button:has-text("Ajouter client")');
    await page.fill('input[name="firstName"]', clientName);
    await page.fill('input[name="lastName"]', 'Auto');
    await page.fill('input[name="phone"]', '0600000000');
    await page.fill('input[name="email"]', `${clientName}@test.com`);
    await page.click('button:has-text("Enregistrer")');
    await expect(page.locator(`text=${clientName}`)).toBeVisible();
  });

  test('Read client', async ({ page }) => {
    await page.goto(`${BASE_URL}/clients`);
    await expect(page.locator(`text=${clientName}`)).toBeVisible();
  });

  test('Update client', async ({ page }) => {
    await page.goto(`${BASE_URL}/clients`);
    await page.click(`tr:has-text("${clientName}") button:has-text("Modifier")`);
    await page.fill('input[name="phone"]', '0700000000');
    await page.click('button:has-text("Enregistrer")');
    await expect(page.locator('input[name="phone"]').inputValue()).resolves.toBe('0700000000');
  });

  test('Delete client', async ({ page }) => {
    await page.goto(`${BASE_URL}/clients`);
    await page.click(`tr:has-text("${clientName}") button:has-text("Supprimer")`);
    await page.click('button:has-text("Confirmer")');
    await expect(page.locator(`text=${clientName}`)).not.toBeVisible();
  });
});

// Add similar blocks for Projects, Payments, Documents, etc. as needed.
