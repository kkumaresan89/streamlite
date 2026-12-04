import { useEffect, useState } from 'react';
import { api } from '../api';
import { useSession } from '../session';

export function WatchlistButton({ titleId }: { titleId: string }) {
  const { token, activeProfile } = useSession();
  const [inList, setInList] = useState<boolean | null>(null);

  useEffect(() => {
    if (!token || !activeProfile) return;
    let cancelled = false;
    api
      .watchlist(token, activeProfile.id)
      .then((res) => {
        if (!cancelled) setInList(res.items.some((item) => item.titleId === titleId));
      })
      .catch(() => {
        if (!cancelled) setInList(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token, activeProfile, titleId]);

  async function toggle() {
    if (!token || !activeProfile) return;
    if (inList) {
      await api.removeFromWatchlist(token, activeProfile.id, titleId);
      setInList(false);
    } else {
      await api.addToWatchlist(token, activeProfile.id, titleId);
      setInList(true);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={inList === null}
      data-testid="watchlist-button"
      data-in-list={inList ? 'true' : 'false'}
    >
      {inList ? '✓ In My List' : '+ My List'}
    </button>
  );
}
