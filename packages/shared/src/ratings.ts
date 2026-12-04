export const RATINGS = ['G', 'PG', 'PG-13', 'R', 'TV-MA'] as const;

export type Rating = (typeof RATINGS)[number];

export const KIDS_MAX_RATING: Rating = 'PG';

export function isRating(value: unknown): value is Rating {
  return typeof value === 'string' && (RATINGS as readonly string[]).includes(value);
}

export function ratingRank(rating: Rating): number {
  return RATINGS.indexOf(rating);
}

export function isAllowed(rating: Rating, maxRating: Rating): boolean {
  return ratingRank(rating) <= ratingRank(maxRating);
}
