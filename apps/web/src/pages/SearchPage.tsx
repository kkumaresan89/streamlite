import { useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { ErrorBanner, Loading } from '../components/Status';
import { TitleCard } from '../components/TitleCard';
import { useAsync } from '../useAsync';

export function SearchPage() {
  const [params] = useSearchParams();
  const query = params.get('q') ?? '';
  const search = useAsync(() => api.search(query), [query]);

  return (
    <div data-testid="search-page">
      <h1>
        Results for “<span data-testid="search-query">{query}</span>”
      </h1>
      {search.loading && <Loading testId="search-loading" />}
      {search.error && <ErrorBanner error={search.error} onRetry={search.reload} />}
      {search.data && search.data.count === 0 && (
        <p className="muted" data-testid="search-empty">
          No titles match your search.
        </p>
      )}
      {search.data && search.data.count > 0 && (
        <>
          <p className="muted" data-testid="search-count">
            {search.data.count} {search.data.count === 1 ? 'title' : 'titles'}
          </p>
          <div className="grid" data-testid="search-results">
            {search.data.results.map((title) => (
              <TitleCard key={title.id} title={title} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
