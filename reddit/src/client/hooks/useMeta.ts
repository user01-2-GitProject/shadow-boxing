import { useCallback, useEffect, useRef, useState } from 'react';
import type { InitResponse, ScoreResponse } from '../../shared/api';

type MetaState = {
  username: string | null;
  /** Personal best from the server (0 until loaded / when offline). */
  best: number;
  totalGames: number;
  loaded: boolean;
};

/**
 * Best-effort bridge to the Devvit server: fetches the player's Reddit
 * username + personal best, and records finished games. The game itself
 * never depends on this — every failure is swallowed and play continues.
 */
export const useMeta = () => {
  const [meta, setMeta] = useState<MetaState>({
    username: null,
    best: 0,
    totalGames: 0,
    loaded: false,
  });
  const submittedRef = useRef(false);

  useEffect(() => {
    const init = async () => {
      try {
        const res = await fetch('/api/init');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: InitResponse = await res.json();
        if (data.type !== 'init') throw new Error('Unexpected response');
        setMeta({
          username: data.username,
          best: data.best,
          totalGames: data.totalGames,
          loaded: true,
        });
      } catch {
        setMeta((prev) => ({ ...prev, loaded: true }));
      }
    };
    void init();
  }, []);

  const submitScore = useCallback(async (score: number) => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    try {
      const res = await fetch('/api/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ score }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: ScoreResponse = await res.json();
      if (data.type === 'score') {
        setMeta((prev) => ({
          ...prev,
          best: data.best,
          totalGames: data.totalGames,
        }));
      }
    } catch {
      // Offline or no server context — the score still counts on screen.
    }
  }, []);

  const resetSubmission = useCallback(() => {
    submittedRef.current = false;
  }, []);

  return { ...meta, submitScore, resetSubmission } as const;
};
