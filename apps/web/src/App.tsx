import { Navigate, Route, Routes } from 'react-router-dom';
import type { ReactNode } from 'react';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { ProfilesPage } from './pages/ProfilesPage';
import { SearchPage } from './pages/SearchPage';
import { TitlePage } from './pages/TitlePage';
import { WatchlistPage } from './pages/WatchlistPage';
import { WatchPage } from './pages/WatchPage';
import { useSession } from './session';

function RequireProfile({ children }: { children: ReactNode }) {
  const { token, activeProfile } = useSession();
  if (!token) return <Navigate to="/login" replace />;
  if (!activeProfile) return <Navigate to="/profiles" replace />;
  return <Layout>{children}</Layout>;
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/profiles" element={<ProfilesPage />} />
      <Route path="/" element={<RequireProfile><HomePage /></RequireProfile>} />
      <Route path="/search" element={<RequireProfile><SearchPage /></RequireProfile>} />
      <Route path="/title/:id" element={<RequireProfile><TitlePage /></RequireProfile>} />
      <Route path="/watch/:titleId" element={<RequireProfile><WatchPage /></RequireProfile>} />
      <Route path="/watchlist" element={<RequireProfile><WatchlistPage /></RequireProfile>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
