import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { api, ApiError } from '../api';
import { useSession } from '../session';
import type { Profile } from '../types';

export function ProfilesPage() {
  const { token, profiles, setProfiles, selectProfile } = useSession();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [kind, setKind] = useState<Profile['kind']>('kids');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    api
      .profiles(token)
      .then((res) => setProfiles(res.profiles))
      .catch(() => undefined);
  }, [token]);

  if (!token) return <Navigate to="/login" replace />;

  function choose(profile: Profile) {
    selectProfile(profile.id);
    navigate('/');
  }

  async function onAdd(event: FormEvent) {
    event.preventDefault();
    if (!token || name.trim() === '') return;
    setError(null);
    try {
      const profile = await api.createProfile(token, name.trim(), kind);
      setProfiles([...profiles, profile]);
      setName('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create profile');
    }
  }

  return (
    <div className="profiles-page">
      <h1>Who's watching?</h1>
      <ul className="profile-list" data-testid="profile-list">
        {profiles.map((profile) => (
          <li key={profile.id}>
            <button
              type="button"
              className={`profile-option ${profile.kind}`}
              onClick={() => choose(profile)}
              data-testid="profile-option"
              data-profile-kind={profile.kind}
            >
              <span className="avatar">{profile.name.slice(0, 1).toUpperCase()}</span>
              <span className="profile-name">{profile.name}</span>
              {profile.kind === 'kids' && <span className="tag">Kids</span>}
            </button>
          </li>
        ))}
      </ul>

      <form className="card add-profile" onSubmit={onAdd}>
        <h2>Add a profile</h2>
        <input
          placeholder="Profile name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          data-testid="new-profile-name"
        />
        <select value={kind} onChange={(e) => setKind(e.target.value as Profile['kind'])} data-testid="new-profile-kind">
          <option value="kids">Kids</option>
          <option value="adult">Adult</option>
        </select>
        <button type="submit" data-testid="add-profile">
          Add profile
        </button>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </form>
    </div>
  );
}
