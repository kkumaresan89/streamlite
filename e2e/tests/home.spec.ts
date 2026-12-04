import { expect, test } from '../fixtures/auth';
import { HomePage } from '../pages/HomePage';

test('home shows the Trending and New rows', async ({ signedInPage: page }) => {
  const home = new HomePage(page);

  await expect(home.row('Trending')).toBeVisible();
  await expect(home.row('New')).toBeVisible();
  await expect(home.titleCards('Trending').first()).toBeVisible();
});
