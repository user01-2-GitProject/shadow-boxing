export type InitResponse = {
  type: 'init';
  postId: string;
  username: string;
  /** The current player's personal best Shadow Boxing score. */
  best: number;
  /** Total finished games recorded across all players. */
  totalGames: number;
};

export type ScoreRequest = {
  score: number;
};

export type ScoreResponse = {
  type: 'score';
  /** The current player's personal best after this submission. */
  best: number;
  /** Total finished games recorded across all players. */
  totalGames: number;
};
