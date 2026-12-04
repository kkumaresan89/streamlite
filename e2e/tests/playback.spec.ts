import { expect, test } from '../fixtures/auth';
import { TitlePage } from '../pages/TitlePage';

test('plays an episode of a series', async ({ signedInPage: page }) => {
  const title = new TitlePage(page);
  await title.goto('orbit-station');

  await title.playEpisode('Night Shift');
  await page.waitForTimeout(1000);

  const player = page.getByTestId('player');
  expect(await player.getAttribute('data-state')).toBe('playing');
  await expect(page.getByTestId('player-title')).toContainText('Orbit Station');
});
