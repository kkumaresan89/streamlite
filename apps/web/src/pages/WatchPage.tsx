import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Player } from '../components/Player';

export function WatchPage() {
  const { titleId = '' } = useParams();
  const [params] = useSearchParams();
  const episodeId = params.get('episode') ?? undefined;

  return (
    <div data-testid="watch-page">
      <Link to={`/title/${titleId}`} className="muted" data-testid="back-to-title">
        ← Back
      </Link>
      <Player key={`${titleId}:${episodeId ?? ''}`} titleId={titleId} episodeId={episodeId} />
    </div>
  );
}
