import { Navigate, Route, Routes } from 'react-router-dom';
import type { ReactNode } from 'react';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { ProfilesPage } from './pages/ProfilesPage';
import { useSession } from './session';

function RequireProfile({ children }: { children: ReactNode }) {
  const { token, activeProfile } = useSession();
  if (!token) return <Navigate to="/login" replace />;
  if (!activeProfile) return <Navigate to="/profiles" replace />;
  return <Layout>{children}</Layout>;
}

function Placeholder() {
  return <p>Coming soon.</p>;
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/profiles" element={<ProfilesPage />} />
      <Route path="/" element={<RequireProfile><Placeholder /></RequireProfile>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
