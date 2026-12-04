import { useState } from 'react';

// Shows the poster image; if it fails to load, falls back to the plain colour block.
export function Poster({ src, color, alt }: { src?: string; color: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <span data-testid="poster-fallback" style={{ position: 'absolute', inset: 0, background: color }} />;
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      data-testid="poster-img"
      onError={() => setFailed(true)}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
    />
  );
}
