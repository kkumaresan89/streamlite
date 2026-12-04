import { test as base, expect } from '@playwright/test';
import type { Page } from '@playwright/test';

export interface TestUser {
  name: string;
  email: string;
  password: string;
}

export function uniqueUser(): TestUser {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return { name: 'E2E Viewer', email: `e2e-${id}@example.com`, password: 'e2e-password' };
}

export async function registerViaUi(page: Page, user: TestUser): Promise<void> {
  await page.goto('/login');
  await page.getByTestId('auth-mode-toggle').click();
  await page.getByTestId('name-input').fill(user.name);
  await page.getByTestId('email-input').fill(user.email);
  await page.getByTestId('password-input').fill(user.password);
  await page.getByTestId('auth-submit').click();
  await expect(page).toHaveURL(/\/profiles$/);
}

export async function chooseProfile(page: Page, kind: 'adult' | 'kids' = 'adult'): Promise<void> {
  await page.locator(`[data-testid="profile-option"][data-profile-kind="${kind}"]`).first().click();
  await expect(page.getByTestId('home-page')).toBeVisible();
}

interface AuthFixtures {
  user: TestUser;
  signedInPage: Page;
}

export const test = base.extend<AuthFixtures>({
  user: async ({}, use) => {
    await use(uniqueUser());
  },

  signedInPage: async ({ page, user }, use) => {
    await registerViaUi(page, user);
    await chooseProfile(page, 'adult');
    await use(page);
  },
});

export { expect };
