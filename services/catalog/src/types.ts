import type { Rating } from '../../../packages/shared/src/index.ts';

export type TitleType = 'movie' | 'series';

export interface Title {
  id: string;
  type: TitleType;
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

export interface Season {
  number: number;
  episodeCount: number;
}

export interface TitleDetail extends Title {
  seasons: Season[];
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

export interface SeedSeries extends Omit<Title, 'runtimeMin'> {
  episodeRuntimeMin: number;
  seasons: { number: number; episodes: string[] }[];
}

export interface SeedData {
  movies: Title[];
  series: SeedSeries[];
}
