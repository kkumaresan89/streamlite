import { expect } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

export class HomePage {
  readonly page: Page;
  readonly root: Locator;
  readonly rows: Locator;
  readonly searchInput: Locator;

  constructor(page: Page) {
    this.page = page;
    this.root = page.getByTestId('home-page');
    this.rows = page.getByTestId('row');
    this.searchInput = page.getByTestId('search-input');
  }

  async goto(): Promise<void> {
    await this.page.goto('/');
    await expect(this.root).toBeVisible();
  }

  row(name: string): Locator {
    return this.rows.filter({ has: this.page.getByRole('heading', { name, exact: true }) });
  }

  titleCards(rowName: string): Locator {
    return this.row(rowName).getByTestId('title-card');
  }

  async search(query: string): Promise<void> {
    await this.searchInput.fill(query);
    await this.searchInput.press('Enter');
    await expect(this.page).toHaveURL(/\/search\?q=/);
  }

  async openTitle(name: string): Promise<void> {
    await this.page.getByTestId('title-card').filter({ hasText: name }).first().click();
    await expect(this.page.getByTestId('title-page')).toBeVisible();
  }
}
