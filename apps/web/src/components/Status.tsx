export function Loading({ testId = 'loading' }: { testId?: string }) {
  return (
    <p className="muted" data-testid={testId}>
      Loading…
    </p>
  );
}

export function ErrorBanner({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  return (
    <div className="card error" role="alert" data-testid="error-banner">
      <p>{error.message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
