import { useCallback, useEffect, useRef, useState } from 'react';
import type { InitResponse, ScoreResponse } from '../../shared/api';

type MetaState = {
  username: string | null;
  /** Personal best from the server (0 until loaded / when offline). */
  best: number;
  totalGames: number;
  loaded: boolean;
};

const LOCAL_META_KEY = 'shadow-boxing:meta';

const readLocalMeta = (): Pick<MetaState, 'best' | 'totalGames'> => {
  try {
    const value = JSON.parse(localStorage.getItem(LOCAL_META_KEY) ?? '{}') as {
      best?: unknown;
      totalGames?: unknown;
    };
    return {
      best: typeof value.best === 'number' && value.best >= 0 ? value.best : 0,
      totalGames:
        typeof value.totalGames === 'number' && value.totalGames >= 0
          ? value.totalGames
          : 0,
    };
  } catch {
    return { best: 0, totalGames: 0 };
  }
};

const writeLocalMeta = (best: number, totalGames: number) => {
  try {
    localStorage.setItem(LOCAL_META_KEY, JSON.stringify({ best, totalGames }));
  } catch {
    // Storage can be unavailable in private or embedded contexts.
  }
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
      const local = readLocalMeta();
      try {
        const res = await fetch('/api/init');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: InitResponse = await res.json();
        if (data.type !== 'init') throw new Error('Unexpected response');
        setMeta({
          username: data.username,
          best: Math.max(data.best, local.best),
          totalGames: Math.max(data.totalGames, local.totalGames),
          loaded: true,
        });
      } catch {
        setMeta((prev) => ({ ...prev, ...local, loaded: true }));
      }
    };
    void init();
  }, []);

  const submitScore = useCallback(async (score: number) => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setMeta((prev) => {
      const next = {
        ...prev,
        best: Math.max(prev.best, score),
        totalGames: prev.totalGames + 1,
      };
      writeLocalMeta(next.best, next.totalGames);
      return next;
    });
    try {
      const res = await fetch('/api/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ score }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: ScoreResponse = await res.json();
      if (data.type === 'score') {
        setMeta((prev) => {
          const next = {
            ...prev,
            best: Math.max(prev.best, data.best),
            totalGames: Math.max(prev.totalGames, data.totalGames),
          };
          writeLocalMeta(next.best, next.totalGames);
          return next;
        });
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
