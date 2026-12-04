import { useEffect, useRef, useState } from 'react';
import { api, ApiError } from '../api';
import { useSession } from '../session';
import type { PlaybackSession } from '../types';

export type PlayerState = 'loading' | 'playing' | 'paused' | 'ended' | 'error';

export function formatTime(totalSec: number): string {
  const sec = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

function errorMessage(err: unknown): string {
  if (err instanceof ApiError && err.code === 'not_entitled') return 'This title is not available on this profile.';
  if (err instanceof Error) return err.message;
  return 'Playback failed.';
}

interface PlayerProps {
  titleId: string;
  episodeId?: string;
}

export function Player({ titleId, episodeId }: PlayerProps) {
  const { token, activeProfile } = useSession();
  const [state, setState] = useState<PlayerState>('loading');
  const [session, setSession] = useState<PlaybackSession | null>(null);
  const [position, setPosition] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const positionRef = useRef(0);
  positionRef.current = position;

  useEffect(() => {
    if (!token || !activeProfile) return;
    let cancelled = false;
    setState('loading');
    setSession(null);
    setError(null);
    api
      .startPlayback(token, activeProfile.id, titleId, episodeId)
      .then((started) => {
        if (cancelled) return;
        setSession(started);
        setPosition(started.positionSec);
        setState('playing');
      })
      .catch((err) => {
        if (cancelled) return;
        setError(errorMessage(err));
        setState('error');
      });
    return () => {
      cancelled = true;
    };
  }, [token, activeProfile, titleId, episodeId]);

  useEffect(() => {
    if (state !== 'playing' || !session) return;
    const timer = setInterval(() => {
      setPosition((p) => Math.min(p + 1, session.durationSec));
    }, 1000);
    return () => clearInterval(timer);
  }, [state, session]);

  useEffect(() => {
    if (!token || state !== 'playing' || !session) return;
    const timer = setInterval(() => {
      api.heartbeat(token, session.sessionId, positionRef.current).catch(() => undefined);
    }, session.heartbeatIntervalSec * 1000);
    return () => clearInterval(timer);
  }, [token, state, session]);

  useEffect(() => {
    if (!token || !session || state !== 'playing') return;
    if (position >= session.durationSec) {
      setState('ended');
      api.complete(token, session.sessionId).catch(() => undefined);
    }
  }, [token, session, state, position]);

  function toggle() {
    if (!token || !session) return;
    if (state === 'playing') {
      setState('paused');
      api.heartbeat(token, session.sessionId, position).catch(() => undefined);
    } else if (state === 'ended') {
      setPosition(0);
      setState('playing');
    } else {
      setState('playing');
    }
  }

  function seek(value: number) {
    if (!token || !session) return;
    setPosition(value);
    api.heartbeat(token, session.sessionId, value).catch(() => undefined);
  }

  const duration = session?.durationSec ?? 0;

  return (
    <div className="player-wrap">
      {session && (
        <h1 data-testid="player-title">
          {session.titleName}
          {session.episodeName && <span className="muted"> · {session.episodeName}</span>}
        </h1>
      )}
      <div className="player" data-testid="player" data-state={state}>
        <div className="player-screen">
          {state === 'loading' && 'Loading…'}
          {state === 'paused' && 'Paused'}
          {state === 'ended' && 'Thanks for watching'}
          {state === 'error' && (
            <span className="error" role="alert" data-testid="player-error">
              {error}
            </span>
          )}
        </div>
        <div className="player-controls">
          <button
            type="button"
            onClick={toggle}
            disabled={state === 'loading' || state === 'error'}
            data-testid="player-toggle"
          >
            {state === 'playing' ? 'Pause' : state === 'ended' ? 'Replay' : 'Play'}
          </button>
          <input
            type="range"
            min={0}
            max={duration}
            value={position}
            onChange={(e) => seek(Number(e.target.value))}
            disabled={!session}
            aria-label="Seek"
            data-testid="player-seek"
          />
          <span data-testid="player-time" data-position={position}>
            {formatTime(position)} / {formatTime(duration)}
          </span>
        </div>
      </div>
    </div>
  );
}
