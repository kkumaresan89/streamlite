import type { ReactNode } from 'react';

interface RowProps {
  id: string;
  name: string;
  children: ReactNode;
}

export function Row({ id, name, children }: RowProps) {
  return (
    <section className="row" data-testid="row" data-row-id={id}>
      <h2 data-testid="row-title">{name}</h2>
      <div className="row-items">{children}</div>
    </section>
  );
}
