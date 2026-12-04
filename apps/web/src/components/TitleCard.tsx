import { Link } from 'react-router-dom';
import type { Title } from '../types';
import { Poster } from './Poster';

export function TitleCard({ title }: { title: Title }) {
  return (
    <Link to={`/title/${title.id}`} className="title-card" data-testid="title-card" data-title-id={title.id}>
      <div className="title-art" style={{ background: title.artColor, position: 'relative', overflow: 'hidden' }}>
        <Poster src={title.imageUrl} color={title.artColor} alt={`${title.name} poster`} />
        <span style={{ position: 'relative' }}>{title.name}</span>
      </div>
      <div className="title-meta">
        <span data-testid="title-card-name">{title.name}</span>
        <span>
          {' '}
          · {title.year} · {title.rating}
        </span>
      </div>
    </Link>
  );
}
