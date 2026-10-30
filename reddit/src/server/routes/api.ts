import { Hono } from 'hono';
import { context, redis, reddit } from '@devvit/web/server';
import type {
  InitResponse,
  ScoreRequest,
  ScoreResponse,
} from '../../shared/api';

type ErrorResponse = {
  status: 'error';
  message: string;
};

const TOTAL_GAMES_KEY = 'shadow-boxing:total-games';
const bestKeyFor = (username: string) => `shadow-boxing:best:${username}`;

export const api = new Hono();

api.get('/init', async (c) => {
  const { postId } = context;

  if (!postId) {
    console.error('API Init Error: postId not found in devvit context');
    return c.json<ErrorResponse>(
      {
        status: 'error',
        message: 'postId is required but missing from context',
      },
      400
    );
  }

  try {
    const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
    const [best, totalGames] = await Promise.all([
      redis.get(bestKeyFor(username)),
      redis.get(TOTAL_GAMES_KEY),
    ]);

    return c.json<InitResponse>({
      type: 'init',
      postId,
      username,
      best: best ? parseInt(best) : 0,
      totalGames: totalGames ? parseInt(totalGames) : 0,
    });
  } catch (error) {
    console.error(`API Init Error for post ${postId}:`, error);
    let errorMessage = 'Unknown error during initialization';
    if (error instanceof Error) {
      errorMessage = `Initialization failed: ${error.message}`;
    }
    return c.json<ErrorResponse>(
      { status: 'error', message: errorMessage },
      400
    );
  }
});

api.post('/score', async (c) => {
  try {
    const body = await c.req.json<ScoreRequest>();
    const score = Math.floor(body.score);
    if (!Number.isFinite(score) || score < 0) {
      return c.json<ErrorResponse>(
        { status: 'error', message: 'score must be a non-negative number' },
        400
      );
    }

    const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
    const key = bestKeyFor(username);
    const previous = await redis.get(key);
    const best = Math.max(previous ? parseInt(previous) : 0, score);
    if (best !== (previous ? parseInt(previous) : 0)) {
      await redis.set(key, String(best));
    }
    const totalGames = await redis.incrBy(TOTAL_GAMES_KEY, 1);

    return c.json<ScoreResponse>({
      type: 'score',
      best,
      totalGames,
    });
  } catch (error) {
    console.error('API Score Error:', error);
    return c.json<ErrorResponse>(
      { status: 'error', message: 'Failed to record score' },
      400
    );
  }
});
