import { Poster } from '../components/Poster';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { ErrorBanner, Loading } from '../components/Status';
import { WatchlistButton } from '../components/WatchlistButton';
import { useAsync } from '../useAsync';
import type { TitleDetail } from '../types';

function Episodes({ title }: { title: TitleDetail }) {
  const navigate = useNavigate();
  const [season, setSeason] = useState(title.seasons[0]?.number ?? 1);
  const episodes = useAsync(() => api.episodes(title.id, season), [title.id, season]);

  return (
    <section data-testid="episodes">
      <label>
        Season{' '}
        <select value={season} onChange={(e) => setSeason(Number(e.target.value))} data-testid="season-select">
          {title.seasons.map((s) => (
            <option key={s.number} value={s.number}>
              Season {s.number} ({s.episodeCount} episodes)
            </option>
          ))}
        </select>
      </label>
      {episodes.loading && <Loading testId="episodes-loading" />}
      {episodes.error && <ErrorBanner error={episodes.error} onRetry={episodes.reload} />}
      {episodes.data && (
        <ol className="episode-list" data-testid="episode-list">
          {episodes.data.episodes.map((episode) => (
            <li key={episode.id} className="episode-item" data-testid="episode-item" data-episode-id={episode.id}>
              <span className="muted">E{episode.episodeNumber}</span>
              <span className="episode-name">{episode.name}</span>
              <span className="muted">{episode.runtimeMin}m</span>
              <button
                type="button"
                onClick={() => navigate(`/watch/${title.id}?episode=${episode.id}`)}
                data-testid="episode-play"
                aria-label={`Play ${episode.name}`}
              >
                ▶ Play
              </button>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export function TitlePage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const title = useAsync(() => api.title(id), [id]);

  if (title.loading) return <Loading testId="title-loading" />;
  if (title.error || !title.data) return <ErrorBanner error={title.error ?? new Error('Title not found')} />;

  const t = title.data;
  return (
    <article data-testid="title-page" data-title-id={t.id}>
      <div className="title-hero">
        <div className="title-art" style={{ background: t.artColor, position: 'relative', overflow: 'hidden' }}>
          <Poster src={t.imageUrl} color={t.artColor} alt={`${t.name} poster`} />
        </div>
        <div>
          <h1 data-testid="title-name">{t.name}</h1>
          <p className="title-meta">
            {t.year} · <span data-testid="title-rating">{t.rating}</span> · {t.genres.join(', ')}
            {t.runtimeMin ? ` · ${t.runtimeMin} min` : ''}
          </p>
          <p data-testid="title-description">{t.description}</p>
          <div className="actions">
            {t.type === 'movie' && (
              <button type="button" className="primary" onClick={() => navigate(`/watch/${t.id}`)} data-testid="play-button">
                ▶ Play
              </button>
            )}
            <WatchlistButton titleId={t.id} />
          </div>
        </div>
      </div>
      {t.type === 'series' && <Episodes title={t} />}
    </article>
  );
}
