import { expect } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

export class TitlePage {
  readonly page: Page;
  readonly name: Locator;
  readonly rating: Locator;
  readonly playButton: Locator;
  readonly watchlistButton: Locator;
  readonly seasonSelect: Locator;
  readonly episodes: Locator;

  constructor(page: Page) {
    this.page = page;
    this.name = page.getByTestId('title-name');
    this.rating = page.getByTestId('title-rating');
    this.playButton = page.getByTestId('play-button');
    this.watchlistButton = page.getByTestId('watchlist-button');
    this.seasonSelect = page.getByTestId('season-select');
    this.episodes = page.getByTestId('episode-item');
  }

  async goto(titleId: string): Promise<void> {
    await this.page.goto(`/title/${titleId}`);
    await expect(this.name).toBeVisible();
  }

  async selectSeason(season: number): Promise<void> {
    await this.seasonSelect.selectOption(String(season));
  }

  episode(name: string): Locator {
    return this.episodes.filter({ hasText: name });
  }

  async playEpisode(name: string): Promise<void> {
    await this.episode(name).getByTestId('episode-play').click();
  }

  async play(): Promise<void> {
    await this.playButton.click();
  }
}
