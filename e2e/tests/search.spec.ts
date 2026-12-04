import { expect, test } from '../fixtures/auth';
import { HomePage } from '../pages/HomePage';

test('search finds a title by name', async ({ signedInPage: page }) => {
  const home = new HomePage(page);

  await home.search('Harbor');

  const results = page.getByTestId('search-results');
  await expect(results.getByTestId('title-card').filter({ hasText: 'The Harbor Line' })).toBeVisible();
});
