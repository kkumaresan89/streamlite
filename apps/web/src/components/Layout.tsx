import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useSession } from '../session';

export function Layout({ children }: { children: ReactNode }) {
  const { token, activeProfile, signOut } = useSession();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  function onSearch(event: FormEvent) {
    event.preventDefault();
    if (query.length === 0) return;
    navigate(`/search?q=${encodeURIComponent(query)}`);
  }

  async function onSignOut() {
    if (token) await api.logout(token).catch(() => undefined);
    signOut();
    navigate('/login');
  }

  return (
    <div className="app">
      <header className="topbar">
        <Link to="/" className="brand" data-testid="brand">
          StreamLite
        </Link>
        <nav className="nav">
          <NavLink to="/" end data-testid="nav-home">
            Home
          </NavLink>
          <NavLink to="/watchlist" data-testid="nav-watchlist">
            My List
          </NavLink>
        </nav>
        <form className="search" role="search" onSubmit={onSearch}>
          <input
            type="search"
            placeholder="Search titles"
            aria-label="Search titles"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            data-testid="search-input"
          />
          <button type="submit" data-testid="search-submit">
            Search
          </button>
        </form>
        <div className="account">
          <Link to="/profiles" className="profile-badge" data-testid="active-profile" data-profile-kind={activeProfile?.kind}>
            {activeProfile?.name}
            {activeProfile?.kind === 'kids' ? ' (Kids)' : ''}
          </Link>
          <button type="button" className="link-button" onClick={onSignOut} data-testid="sign-out">
            Sign out
          </button>
        </div>
      </header>
      <main className="content">{children}</main>
    </div>
  );
}
