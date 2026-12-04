export type Rating = 'G' | 'PG' | 'PG-13' | 'R' | 'TV-MA';

export interface Title {
  id: string;
  type: 'movie' | 'series';
  name: string;
  year: number;
  rating: Rating;
  genres: string[];
  description: string;
  runtimeMin: number | null;
  popularity: number;
  addedAt: string;
  artColor: string;
  imageUrl?: string;
}

export interface TitleDetail extends Title {
  seasons: { number: number; episodeCount: number }[];
}

export interface Episode {
  id: string;
  titleId: string;
  seasonNumber: number;
  episodeNumber: number;
  name: string;
  runtimeMin: number;
  description: string;
}

export interface HomeRow {
  id: string;
  name: string;
  titles: Title[];
}

export interface User {
  id: string;
  email: string;
  name: string;
}

export interface Profile {
  id: string;
  name: string;
  kind: 'adult' | 'kids';
  maxRating: Rating;
}

export interface AuthResponse {
  token: string;
  user: User;
  profiles: Profile[];
}

export interface WatchlistItem {
  titleId: string;
  addedAt: string;
}

export interface PlaybackSession {
  sessionId: string;
  titleId: string;
  episodeId: string | null;
  titleName: string;
  episodeName: string | null;
  durationSec: number;
  positionSec: number;
  heartbeatIntervalSec: number;
}

export interface ProgressItem {
  titleId: string;
  episodeId: string | null;
  titleName: string;
  episodeName: string | null;
  positionSec: number;
  durationSec: number;
  progress: number;
  completed: boolean;
  updatedAt: string;
}
