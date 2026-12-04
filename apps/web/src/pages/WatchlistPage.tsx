import { api } from '../api';
import { ErrorBanner, Loading } from '../components/Status';
import { TitleCard } from '../components/TitleCard';
import { useSession } from '../session';
import { useAsync } from '../useAsync';

export function WatchlistPage() {
  const { token, activeProfile } = useSession();
  const profileId = activeProfile!.id;

  const list = useAsync(async () => {
    const { items } = await api.watchlist(token!, profileId);
    const titles = await Promise.all(items.map((item) => api.title(item.titleId)));
    return items.map((item, i) => ({ ...item, title: titles[i] }));
  }, [profileId]);

  async function remove(titleId: string) {
    await api.removeFromWatchlist(token!, profileId, titleId);
    list.reload();
  }

  return (
    <div data-testid="watchlist-page">
      <h1>My List</h1>
      {list.loading && <Loading testId="watchlist-loading" />}
      {list.error && <ErrorBanner error={list.error} onRetry={list.reload} />}
      {list.data && list.data.length === 0 && (
        <p className="muted" data-testid="watchlist-empty">
          Nothing here yet. Add titles with “+ My List”.
        </p>
      )}
      {list.data && list.data.length > 0 && (
        <div className="grid" data-testid="watchlist-items">
          {list.data.map((item) => (
            <div key={`${item.titleId}-${item.addedAt}`} data-testid="watchlist-item" data-title-id={item.titleId}>
              <TitleCard title={item.title} />
              <button type="button" className="link-button" onClick={() => remove(item.titleId)} data-testid="watchlist-remove">
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
