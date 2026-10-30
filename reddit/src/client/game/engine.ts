import {
  PERSONAS,
  pickRandom,
  randomDirection,
  randomDirectionExcept,
  randomPersonaExcept,
} from './personas';
import type { Direction, PersonaId } from './personas';
import type { RivalMood } from './RivalFace';
import { setSoundMuted, sfx, unlockAudio } from './sound';

export type Phase =
  | 'menu'
  | 'intro'
  | 'chant'
  | 'reveal'
  | 'resolve'
  | 'pointturn'
  | 'pointreveal'
  | 'gameover';

export type Skin = 'shadow' | 'cham';
export type RivalSelection = PersonaId | 'shuffle';
export type FlashKind = 'good' | 'gold' | 'bad' | null;
export type FloatText = { text: string; label: string; key: number };

export type GameState = {
  phase: Phase;
  paused: boolean;
  score: number;
  streak: number;
  bestStreak: number;
  hearts: number;
  round: number;
  dodges: number;
  catches: number;
  dodgesSinceFlip: number;
  selectedRival: RivalSelection;
  personaId: PersonaId;
  skin: Skin;
  soundOn: boolean;
  beat: number;
  pointDir: Direction | null;
  playerDir: Direction | null;
  rivalLookDir: Direction | null;
  line: string;
  mood: RivalMood;
  timerFrac: number;
  flash: FlashKind;
  float: FloatText | null;
  sessionBest: number;
  newBest: boolean;
};

export type EngineCallbacks = {
  submitScore: (score: number) => void;
  resetSubmission: () => void;
  getExternalBest: () => number;
};

export type GameEngine = {
  readonly state: GameState;
  setNotify: (fn: (() => void) | null) => void;
  setCallbacks: (cb: EngineCallbacks) => void;
  startRun: () => void;
  toMenu: () => void;
  center: () => void;
  pressDir: (dir: Direction) => void;
  selectRival: (sel: RivalSelection) => void;
  setSkin: (skin: Skin) => void;
  toggleSkin: () => void;
  toggleSound: () => void;
  dispose: () => void;
};

const DODGES_PER_FLIP = 5;
const POINT_WINDOW_MS = 4000;

const initialState = (): GameState => ({
  phase: 'menu',
  paused: false,
  score: 0,
  streak: 0,
  bestStreak: 0,
  hearts: 3,
  round: 1,
  dodges: 0,
  catches: 0,
  dodgesSinceFlip: 0,
  selectedRival: 'captain',
  personaId: 'captain',
  skin: 'shadow',
  soundOn: true,
  beat: 0,
  pointDir: null,
  playerDir: null,
  rivalLookDir: null,
  line: 'Pick your rival. Then hit START in the middle of the pad.',
  mood: 'idle',
  timerFrac: 1,
  flash: null,
  float: null,
  sessionBest: 0,
  newBest: false,
});

/**
 * The Shadow Boxing game engine: a plain mutable state machine with timer
 * chains, deliberately kept outside React. The view subscribes via setNotify
 * and renders engine.state; all rules live here so they can be reasoned
 * about (and tested) without a DOM.
 */
export const createGameEngine = (): GameEngine => {
  const g: GameState = initialState();
  let notify: (() => void) | null = null;
  let callbacks: EngineCallbacks | null = null;

  let runId = 0;
  let timers: number[] = [];
  let pending: (() => void) | null = null;
  let windowInterval: number | null = null;
  let windowEnd = 0;
  let windowMs = 0;
  let windowExpire: (() => void) | null = null;
  let remainingMs = 0;
  let floatKey = 0;

  const render = () => {
    notify?.();
  };

  const P = () => PERSONAS[g.personaId];

  const clearTimers = () => {
    timers.forEach((id) => window.clearTimeout(id));
    timers = [];
  };

  const stopWindow = () => {
    if (windowInterval !== null) {
      window.clearInterval(windowInterval);
      windowInterval = null;
    }
  };

  const later = (ms: number, fn: () => void) => {
    const id0 = runId;
    const id = window.setTimeout(() => {
      if (runId !== id0 || g.paused) return;
      pending = null;
      fn();
    }, ms);
    timers.push(id);
    pending = fn;
  };

  const startWindow = (ms: number, onExpire: () => void) => {
    stopWindow();
    pending = null;
    windowMs = ms;
    windowExpire = onExpire;
    windowEnd = performance.now() + ms;
    g.timerFrac = 1;
    windowInterval = window.setInterval(() => {
      const remain = windowEnd - performance.now();
      g.timerFrac = Math.max(0, remain / windowMs);
      render();
      if (remain <= 0) {
        stopWindow();
        onExpire();
      }
    }, 30);
  };

  const beatMs = () => Math.max(230, P().baseBeatMs - (g.round - 1) * 14);
  const reactionWindowMs = () => Math.max(350, 700 - (g.round - 1) * 25);

  const startChant = () => {
    g.phase = 'chant';
    g.mood = 'chant';
    g.beat = 0;
    g.pointDir = null;
    g.playerDir = null;
    g.rivalLookDir = null;
    g.float = null;
    g.flash = null;
    render();
    later(300, () => chantTick(1));
  };

  const chantTick = (beat: number) => {
    g.beat = beat;
    sfx.chant(P().pitch);
    render();
    later(beatMs(), () => {
      if (beat < 3) {
        chantTick(beat + 1);
      } else {
        g.beat = 0;
        startReveal();
      }
    });
  };

  const startReveal = () => {
    g.phase = 'reveal';
    g.mood = 'point';
    g.pointDir = randomDirection();
    g.playerDir = null;
    g.line = 'LOOK!';
    render();
    sfx.point(P().pitch);
    startWindow(reactionWindowMs(), () => doCaught('freeze'));
  };

  const nextRound = () => {
    g.round += 1;
    g.pointDir = null;
    g.playerDir = null;
    g.rivalLookDir = null;
    g.float = null;
    g.flash = null;
    if (g.selectedRival === 'shuffle' && (g.round - 1) % 3 === 0) {
      g.personaId = randomPersonaExcept(g.personaId);
      g.phase = 'intro';
      g.mood = 'idle';
      g.line = P().intro;
      render();
      later(1000, startChant);
      return;
    }
    startChant();
  };

  const doDodge = (reactionMs: number) => {
    const frac = reactionMs / windowMs;
    const gain = frac <= 0.4 ? 50 : frac <= 0.7 ? 25 : 10;
    const label = gain === 50 ? 'LIGHTNING!' : gain === 25 ? 'SHARP!' : '';
    g.score += gain;
    g.streak += 1;
    g.bestStreak = Math.max(g.bestStreak, g.streak);
    g.dodges += 1;
    g.dodgesSinceFlip += 1;
    g.line = pickRandom(P().dodged);
    g.mood = 'sad';
    g.flash = gain === 50 ? 'gold' : 'good';
    floatKey += 1;
    g.float = { text: `+${gain}`, label, key: floatKey };
    if (gain === 50) sfx.lightning();
    else sfx.dodge();
    g.phase = 'resolve';
    render();
    later(720, () => {
      if (g.dodgesSinceFlip >= DODGES_PER_FLIP) startPointTurn();
      else nextRound();
    });
  };

  const doCaught = (kind: 'same' | 'freeze') => {
    stopWindow();
    g.hearts -= 1;
    g.streak = 0;
    if (kind === 'freeze') g.playerDir = g.pointDir;
    g.line =
      kind === 'freeze'
        ? `You froze! ${pickRandom(P().taunts)}`
        : pickRandom(P().taunts);
    g.mood = 'taunt';
    g.flash = 'bad';
    floatKey += 1;
    g.float = {
      text: 'CAUGHT!',
      label: kind === 'freeze' ? 'FROZEN' : '',
      key: floatKey,
    };
    if (kind === 'freeze') sfx.freeze();
    else sfx.caught();
    g.phase = 'resolve';
    render();
    later(950, () => {
      if (g.hearts <= 0) finishGameOver();
      else nextRound();
    });
  };

  const startPointTurn = () => {
    g.phase = 'pointturn';
    g.mood = 'idle';
    g.pointDir = null;
    g.playerDir = null;
    g.rivalLookDir = null;
    g.float = null;
    g.flash = null;
    g.line = 'Your turn — point a direction!';
    render();
    startWindow(POINT_WINDOW_MS, () => {
      g.dodgesSinceFlip = 0;
      g.line = 'Too slow — no point thrown!';
      g.phase = 'resolve';
      render();
      later(850, nextRound);
    });
  };

  const revealRivalLook = () => {
    const myPoint = g.playerDir;
    if (!myPoint) return;
    const caught = Math.random() < P().catchChance;
    g.rivalLookDir = caught ? myPoint : randomDirectionExcept(myPoint);
    g.phase = 'pointreveal';
    if (caught) {
      g.score += 250;
      g.catches += 1;
      g.flash = 'gold';
      floatKey += 1;
      g.float = { text: '+250', label: 'CAUGHT HIM!', key: floatKey };
      g.line = pickRandom(P().caughtByPlayer);
      g.mood = 'caught';
      sfx.catchBonus();
    } else {
      g.line = pickRandom(P().escapedPlayer);
      g.mood = 'taunt';
      sfx.dodge();
    }
    render();
    later(1200, () => {
      g.dodgesSinceFlip = 0;
      nextRound();
    });
  };

  const finishGameOver = () => {
    g.phase = 'gameover';
    g.mood = 'taunt';
    const externalBest = callbacks?.getExternalBest() ?? 0;
    const prevBest = Math.max(externalBest, g.sessionBest);
    g.newBest = g.score > prevBest && g.score > 0;
    g.sessionBest = Math.max(g.sessionBest, g.score);
    g.line = 'Game over.';
    render();
    callbacks?.submitScore(g.score);
  };

  const startRun = () => {
    runId += 1;
    clearTimers();
    stopWindow();
    g.paused = false;
    pending = null;
    g.score = 0;
    g.streak = 0;
    g.bestStreak = 0;
    g.hearts = 3;
    g.round = 1;
    g.dodges = 0;
    g.catches = 0;
    g.dodgesSinceFlip = 0;
    g.beat = 0;
    g.pointDir = null;
    g.playerDir = null;
    g.rivalLookDir = null;
    g.float = null;
    g.flash = null;
    g.newBest = false;
    g.personaId =
      g.selectedRival === 'shuffle'
        ? randomPersonaExcept(g.personaId)
        : g.selectedRival;
    g.phase = 'intro';
    g.mood = 'idle';
    g.line = P().intro;
    unlockAudio();
    callbacks?.resetSubmission();
    render();
    later(1100, startChant);
  };

  const toMenu = () => {
    runId += 1;
    clearTimers();
    stopWindow();
    g.paused = false;
    pending = null;
    g.phase = 'menu';
    g.score = 0;
    g.streak = 0;
    g.hearts = 3;
    g.round = 1;
    g.beat = 0;
    g.pointDir = null;
    g.playerDir = null;
    g.rivalLookDir = null;
    g.float = null;
    g.flash = null;
    g.mood = 'idle';
    g.line = 'Pick your rival. Then hit START in the middle of the pad.';
    render();
  };

  const pauseGame = () => {
    if (g.paused) return;
    if (
      !['intro', 'chant', 'reveal', 'resolve', 'pointturn', 'pointreveal'].includes(
        g.phase
      )
    ) {
      return;
    }
    g.paused = true;
    if (windowInterval !== null) {
      remainingMs = Math.max(0, windowEnd - performance.now());
      stopWindow();
    }
    clearTimers();
    render();
  };

  const resumeGame = () => {
    if (!g.paused) return;
    g.paused = false;
    render();
    if ((g.phase === 'reveal' || g.phase === 'pointturn') && windowExpire) {
      startWindow(remainingMs, windowExpire);
    } else if (pending) {
      const fn = pending;
      pending = null;
      fn();
    }
  };

  const pressDir = (dir: Direction) => {
    if (g.paused) return;
    if (g.phase === 'reveal') {
      const reactionMs = windowMs - Math.max(0, windowEnd - performance.now());
      stopWindow();
      g.playerDir = dir;
      if (dir === g.pointDir) doCaught('same');
      else doDodge(reactionMs);
    } else if (g.phase === 'pointturn') {
      stopWindow();
      g.playerDir = dir;
      sfx.point(1);
      render();
      later(480, revealRivalLook);
    }
  };

  const center = () => {
    unlockAudio();
    sfx.click();
    if (g.phase === 'menu') startRun();
    else if (g.phase === 'gameover') toMenu();
    else if (g.paused) resumeGame();
    else pauseGame();
  };

  return {
    state: g,
    setNotify: (fn) => {
      notify = fn;
    },
    setCallbacks: (cb) => {
      callbacks = cb;
    },
    startRun,
    toMenu,
    center,
    pressDir,
    selectRival: (sel) => {
      g.selectedRival = sel;
      if (sel !== 'shuffle') {
        g.personaId = sel;
        g.line = PERSONAS[sel].intro;
      } else {
        g.line = 'Shuffle: a new rival every 3 rounds.';
      }
      sfx.click();
      render();
    },
    setSkin: (skin) => {
      g.skin = skin;
      sfx.click();
      render();
    },
    toggleSkin: () => {
      g.skin = g.skin === 'cham' ? 'shadow' : 'cham';
      sfx.click();
      render();
    },
    toggleSound: () => {
      g.soundOn = !g.soundOn;
      setSoundMuted(!g.soundOn);
      if (g.soundOn) {
        unlockAudio();
        sfx.click();
      }
      render();
    },
    dispose: () => {
      runId += 1;
      clearTimers();
      stopWindow();
      notify = null;
    },
  };
};
