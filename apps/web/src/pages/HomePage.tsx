import { Link } from 'react-router-dom';
import { api } from '../api';
import { Row } from '../components/Row';
import { ErrorBanner, Loading } from '../components/Status';
import { TitleCard } from '../components/TitleCard';
import { useSession } from '../session';
import { useAsync } from '../useAsync';
import type { ProgressItem } from '../types';

function watchLink(item: ProgressItem): string {
  return item.episodeId ? `/watch/${item.titleId}?episode=${item.episodeId}` : `/watch/${item.titleId}`;
}

function ContinueWatching({ items }: { items: ProgressItem[] }) {
  if (items.length === 0) return null;
  return (
    <Row id="continue-watching" name="Continue Watching">
      {items.map((item) => (
        <Link
          key={item.titleId}
          to={watchLink(item)}
          className="title-card"
          data-testid="continue-watching-item"
          data-title-id={item.titleId}
        >
          <div className="title-art" style={{ background: '#2d3748' }}>
            <span>{item.titleName}</span>
          </div>
          <div className="progress-bar">
            <span style={{ width: `${Math.round(item.progress * 100)}%` }} />
          </div>
          <div className="title-meta">{item.episodeName ?? item.titleName}</div>
        </Link>
      ))}
    </Row>
  );
}

export function HomePage() {
  const { token, activeProfile } = useSession();
  const profile = activeProfile!;

  const home = useAsync(() => api.home(profile.maxRating), [profile.id]);
  const resume = useAsync(
    () => api.continueWatching(token!, profile.id).catch(() => ({ items: [] as ProgressItem[] })),
    [profile.id],
  );

  if (home.loading) return <Loading testId="home-loading" />;
  if (home.error) return <ErrorBanner error={home.error} onRetry={home.reload} />;

  return (
    <div data-testid="home-page">
      <ContinueWatching items={resume.data?.items ?? []} />
      {home.data?.rows.map((row) => (
        <Row key={row.id} id={row.id} name={row.name}>
          {row.titles.map((title) => (
            <TitleCard key={title.id} title={title} />
          ))}
        </Row>
      ))}
    </div>
  );
}
