import { HttpError, REQUEST_ID_HEADER } from '../../../packages/shared/src/index.ts';
import type { Logger, Rating } from '../../../packages/shared/src/index.ts';

export interface ProfileInfo {
  id: string;
  name: string;
  kind: 'adult' | 'kids';
  maxRating: Rating;
}

export interface Playable {
  titleId: string;
  episodeId: string | null;
  titleName: string;
  episodeName: string | null;
  rating: Rating;
  durationSec: number;
}

interface UpstreamResponse {
  status: number;
  body: any;
}

export class AccountsClient {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  async getProfile(profileId: string, token: string, requestId: string): Promise<ProfileInfo> {
    const res = await fetch(`${this.baseUrl}/profiles/${encodeURIComponent(profileId)}`, {
      headers: { authorization: `Bearer ${token}`, [REQUEST_ID_HEADER]: requestId },
    });
    if (res.status === 401) throw new HttpError(401, 'unauthorized', 'Invalid or expired token');
    if (res.status === 404) throw new HttpError(404, 'profile_not_found', `No profile with id ${profileId}`);
    if (!res.ok) throw new HttpError(502, 'accounts_unavailable', `Accounts responded with ${res.status}`);
    return (await res.json()) as ProfileInfo;
  }
}

export class CatalogClient {
  private baseUrl: string;
  private timeoutMs: number;

  constructor(baseUrl: string, timeoutMs: number) {
    this.baseUrl = baseUrl;
    this.timeoutMs = timeoutMs;
  }

  private async get(path: string, requestId: string, log: Logger): Promise<UpstreamResponse> {
    const url = `${this.baseUrl}${path}`;
    try {
      const res = await fetch(url, {
        headers: { [REQUEST_ID_HEADER]: requestId },
        signal: AbortSignal.timeout(this.timeoutMs),
      });
      if (res.status < 500) return { status: res.status, body: await res.json() };
      log.warn('catalog request failed, retrying', { path, status: res.status });
    } catch (err) {
      log.warn('catalog request failed, retrying', { path, error: (err as Error).name });
    }

    try {
      const retry = await fetch(url, { signal: AbortSignal.timeout(this.timeoutMs) });
      return { status: retry.status, body: await retry.json() };
    } catch (err) {
      log.error('catalog unavailable', { path, error: (err as Error).name });
      throw new HttpError(502, 'catalog_unavailable', 'Catalog did not respond in time');
    }
  }

  async getPlayable(titleId: string, episodeId: string | undefined, requestId: string, log: Logger): Promise<Playable> {
    if (episodeId) {
      const { status, body } = await this.get(`/episodes/${encodeURIComponent(episodeId)}`, requestId, log);
      if (status === 404) throw new HttpError(404, 'episode_not_found', `No episode with id ${episodeId}`);
      if (status !== 200) throw new HttpError(502, 'catalog_unavailable', `Catalog responded with ${status}`);
      if (body.titleId !== titleId) {
        throw new HttpError(400, 'validation_error', `Episode ${episodeId} does not belong to ${titleId}`);
      }
      return {
        titleId,
        episodeId,
        titleName: body.title.name,
        episodeName: `S${body.seasonNumber}:E${body.episodeNumber} ${body.name}`,
        rating: body.title.rating,
        durationSec: body.runtimeMin * 60,
      };
    }

    const { status, body } = await this.get(`/titles/${encodeURIComponent(titleId)}`, requestId, log);
    if (status === 404) throw new HttpError(404, 'title_not_found', `No title with id ${titleId}`);
    if (status !== 200) throw new HttpError(502, 'catalog_unavailable', `Catalog responded with ${status}`);
    if (body.type === 'series') {
      throw new HttpError(400, 'episode_required', 'Pick an episode to play a series');
    }
    return {
      titleId,
      episodeId: null,
      titleName: body.name,
      episodeName: null,
      rating: body.rating,
      durationSec: body.runtimeMin * 60,
    };
  }
}
