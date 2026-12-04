import type {
  AuthResponse,
  Episode,
  HomeRow,
  PlaybackSession,
  Profile,
  ProgressItem,
  Rating,
  Title,
  TitleDetail,
  WatchlistItem,
} from './types';

type Service = 'catalog' | 'accounts' | 'playback';

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function newRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `web-${Date.now().toString(16)}-${Math.random().toString(16).slice(2, 10)}`;
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  token?: string;
}

async function request<T>(service: Service, path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { 'x-request-id': newRequestId() };
  if (options.body !== undefined) headers['content-type'] = 'application/json';
  if (options.token) headers.authorization = `Bearer ${options.token}`;

  const res = await fetch(`/api/${service}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });

  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(res.status, data.error ?? 'request_failed', data.message ?? `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  register: (email: string, password: string, name: string) =>
    request<AuthResponse>('accounts', '/register', { method: 'POST', body: { email, password, name } }),

  login: (email: string, password: string) =>
    request<AuthResponse>('accounts', '/login', { method: 'POST', body: { email, password } }),

  logout: (token: string) => request<void>('accounts', '/logout', { method: 'POST', token }),

  profiles: (token: string) => request<{ profiles: Profile[] }>('accounts', '/profiles', { token }),

  createProfile: (token: string, name: string, kind: Profile['kind']) =>
    request<Profile>('accounts', '/profiles', { method: 'POST', token, body: { name, kind } }),

  watchlist: (token: string, profileId: string) =>
    request<{ items: WatchlistItem[] }>('accounts', `/profiles/${profileId}/watchlist`, { token }),

  addToWatchlist: (token: string, profileId: string, titleId: string) =>
    request<WatchlistItem>('accounts', `/profiles/${profileId}/watchlist`, { method: 'POST', token, body: { titleId } }),

  removeFromWatchlist: (token: string, profileId: string, titleId: string) =>
    request<void>('accounts', `/profiles/${profileId}/watchlist/${encodeURIComponent(titleId)}`, {
      method: 'DELETE',
      token,
    }),

  home: (maxRating: Rating) => request<{ rows: HomeRow[] }>('catalog', `/home?maxRating=${encodeURIComponent(maxRating)}`),

  search: (query: string) =>
    request<{ query: string; count: number; results: Title[] }>('catalog', `/search?q=${encodeURIComponent(query)}`),

  title: (id: string) => request<TitleDetail>('catalog', `/titles/${encodeURIComponent(id)}`),

  episodes: (id: string, season: number) =>
    request<{ episodes: Episode[] }>('catalog', `/titles/${encodeURIComponent(id)}/episodes?season=${season}`),

  startPlayback: (token: string, profileId: string, titleId: string, episodeId?: string) =>
    request<PlaybackSession>('playback', '/sessions', {
      method: 'POST',
      token,
      body: { profileId, titleId, episodeId },
    }),

  heartbeat: (token: string, sessionId: string, positionSec: number) =>
    request<ProgressItem>('playback', `/sessions/${sessionId}/heartbeat`, {
      method: 'POST',
      token,
      body: { positionSec },
    }),

  complete: (token: string, sessionId: string) =>
    request<ProgressItem>('playback', `/sessions/${sessionId}/complete`, { method: 'POST', token }),

  continueWatching: (token: string, profileId: string) =>
    request<{ items: ProgressItem[] }>('playback', `/continue-watching?profileId=${encodeURIComponent(profileId)}`, {
      token,
    }),
};
