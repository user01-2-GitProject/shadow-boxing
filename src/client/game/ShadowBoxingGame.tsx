import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { TouchEvent as ReactTouchEvent } from 'react';
import { PERSONAS, PERSONA_ORDER } from './personas';
import type { Direction } from './personas';
import { MiniFace, RivalFace } from './RivalFace';
import { createGameEngine } from './engine';
import { useMeta } from '../hooks/useMeta';

const ARROW: Record<Direction, string> = {
  up: 'M12 3 L21 12 L15.5 12 L15.5 21 L8.5 21 L8.5 12 L3 12 Z',
  down: 'M12 21 L3 12 L8.5 12 L8.5 3 L15.5 3 L15.5 12 L21 12 Z',
  left: 'M3 12 L12 3 L12 8.5 L21 8.5 L21 15.5 L12 15.5 L12 21 Z',
  right: 'M21 12 L12 21 L12 15.5 L3 15.5 L3 8.5 L12 8.5 L12 3 Z',
};

const Heart = ({ filled }: { filled: boolean }) => (
  <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
    <path
      d="M12 21 C5 15.5 2.5 11.6 2.5 8.1 C2.5 5 4.9 2.8 7.7 2.8 C9.4 2.8 11 3.7 12 5.2 C13 3.7 14.6 2.8 16.3 2.8 C19.1 2.8 21.5 5 21.5 8.1 C21.5 11.6 19 15.5 12 21 Z"
      fill={filled ? '#ef4444' : 'none'}
      stroke={filled ? '#ef4444' : '#71717a'}
      strokeWidth="1.8"
    />
  </svg>
);

type PadButtonProps = {
  dir: Direction;
  className: string;
  onPress: (dir: Direction) => void;
};

const PadButton = ({ dir, className, onPress }: PadButtonProps) => (
  <button
    type="button"
    aria-label={`Look ${dir}`}
    className={className}
    onPointerDown={(e) => {
      e.preventDefault();
      onPress(dir);
    }}
  >
    <svg viewBox="0 0 24 24" className="w-7 h-7 pointer-events-none">
      <path d={ARROW[dir]} fill="currentColor" />
    </svg>
  </button>
);

/**
 * Shadow Boxing — view layer. All game rules live in ./engine.ts; this
 * component only renders engine.state and forwards input. The layout is
 * ONE STATIC SCREEN by law: header, stage, timer, D-pad and the rules
 * strip are all on screen at once, at every phase, with no scrolling.
 */
export type DirectionInput = {
  subscribe: (listener: (direction: Direction) => void) => () => void;
};

export type ShadowBoxingGameProps = {
  directionInput?: DirectionInput;
  inputLabel?: string;
  menuAccessory?: ReactNode;
  stageAccessory?: ReactNode;
};

export const ShadowBoxingGame = ({
  directionInput,
  inputLabel = 'Controls',
  menuAccessory,
  stageAccessory,
}: ShadowBoxingGameProps = {}) => {
  const meta = useMeta();
  const [engine] = useState(() => createGameEngine());
  const [, setTick] = useState(0);

  const metaRef = useRef(meta);
  useEffect(() => {
    metaRef.current = meta;
  }, [meta]);

  useEffect(() => {
    engine.setNotify(() => setTick((t) => t + 1));
    engine.setCallbacks({
      submitScore: (score) => {
        void metaRef.current.submitScore(score);
      },
      resetSubmission: () => metaRef.current.resetSubmission(),
      getExternalBest: () => metaRef.current.best,
    });
    return () => engine.dispose();
  }, [engine]);

  useEffect(() => directionInput?.subscribe(engine.pressDir), [directionInput, engine]);

  useEffect(() => {
    const dirMap: Record<string, Direction> = {
      ArrowUp: 'up',
      ArrowDown: 'down',
      ArrowLeft: 'left',
      ArrowRight: 'right',
      w: 'up',
      s: 'down',
      a: 'left',
      d: 'right',
      W: 'up',
      S: 'down',
      A: 'left',
      D: 'right',
    };
    const onKey = (e: KeyboardEvent) => {
      const dir = dirMap[e.key];
      if (dir) {
        e.preventDefault();
        engine.pressDir(dir);
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        engine.center();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [engine]);

  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: ReactTouchEvent) => {
    const t = e.touches[0];
    if (t) touchStart.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e: ReactTouchEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    const t = e.changedTouches[0];
    if (!start || !t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    engine.pressDir(
      Math.abs(dx) > Math.abs(dy)
        ? dx > 0
          ? 'right'
          : 'left'
        : dy > 0
          ? 'down'
          : 'up'
    );
  };

  const s = engine.state;
  const persona = PERSONAS[s.personaId];
  const isCham = s.skin === 'cham';
  const chantWord = isCham ? '참!' : 'ISH!';
  const inRun = s.phase !== 'menu' && s.phase !== 'gameover';
  const bestShown = Math.max(meta.best, s.sessionBest);
  const speedText = `${(700 / Math.max(350, 700 - (s.round - 1) * 25)).toFixed(1)}x`;
  const windowDanger = s.timerFrac < 0.3;

  const centerLabel =
    s.phase === 'menu'
      ? 'START'
      : s.phase === 'gameover'
        ? 'HOME'
        : s.paused
          ? 'RESUME'
          : 'PAUSE';

  const rootClass = isCham
    ? 'bg-amber-50 text-zinc-900'
    : 'bg-zinc-950 text-zinc-50';
  const stageClass = isCham
    ? 'bg-gradient-to-b from-amber-100 to-orange-100'
    : 'bg-gradient-to-b from-zinc-900 to-zinc-800';
  const accentBtn = isCham
    ? 'bg-rose-600 hover:bg-rose-500 text-white'
    : 'bg-red-600 hover:bg-red-500 text-white';
  const padBtn = isCham
    ? 'bg-white text-zinc-900 border-2 border-zinc-300 active:bg-amber-200'
    : 'bg-zinc-800 text-zinc-50 border-2 border-zinc-600 active:bg-zinc-600';

  const padClass = (dir: Direction) => {
    let cls = `${padBtn} flex items-center justify-center rounded-2xl cursor-pointer select-none touch-manipulation transition-colors h-14`;
    if (s.phase === 'reveal' && s.pointDir === dir) {
      cls += ' !bg-red-600 !border-red-300 text-white sb-snap';
    }
    if (
      s.playerDir === dir &&
      (s.phase === 'resolve' || s.phase === 'pointreveal' || s.phase === 'pointturn')
    ) {
      cls += isCham ? ' !bg-amber-300' : ' !bg-zinc-500';
    }
    return cls;
  };

  const flashClass =
    s.flash === 'good'
      ? 'bg-green-500/25'
      : s.flash === 'gold'
        ? 'bg-yellow-400/30'
        : s.flash === 'bad'
          ? 'bg-red-600/30'
          : '';

  return (
    <div
      className={`h-full flex flex-col overflow-hidden select-none ${rootClass}`}
      style={{ touchAction: 'manipulation' }}
    >
      {/* header: score / hearts / round */}
      <header className="shrink-0 h-11 flex items-center justify-between px-3 gap-2">
        <div className="flex items-baseline gap-2 min-w-0">
          <span className="text-lg font-black tabular-nums leading-none">{s.score}</span>
          <span
            className={`text-[0.65rem] font-bold uppercase tracking-wider ${
              s.streak >= 3 ? 'text-orange-500' : 'opacity-50'
            }`}
          >
            Streak {s.streak}
          </span>
        </div>
        <div className="flex gap-0.5" aria-label={`${s.hearts} hearts left`}>
          {[0, 1, 2].map((i) => (
            <Heart key={i} filled={i < s.hearts} />
          ))}
        </div>
        <div className="flex items-center gap-1.5 text-[0.65rem] font-bold uppercase tracking-wider opacity-70 tabular-nums">
          <span className="max-w-20 truncate">{inputLabel}</span>
          <span>R{s.round} · {speedText}</span>
        </div>
      </header>

      {/* middle: persona line + stage + overlays */}
      <div className="relative flex-1 min-h-0 flex flex-col">
        <div className="shrink-0 px-3 pt-1 pb-1.5 flex items-baseline gap-2 min-h-10">
          <span
            className="font-black text-sm whitespace-nowrap"
            style={{
              color: persona.accent === '#ffd23f' && !isCham ? '#ffd23f' : persona.shirt,
            }}
          >
            {persona.name}
          </span>
          <span className="text-[0.65rem] uppercase tracking-wider opacity-50 whitespace-nowrap">
            {persona.title}
          </span>
          <span className="text-sm leading-tight truncate">{s.line}</span>
        </div>

        <div
          className={`relative flex-1 min-h-0 ${stageClass}`}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          {s.flash && (s.phase === 'resolve' || s.phase === 'pointreveal') && (
            <div className={`absolute inset-0 ${flashClass} pointer-events-none`} />
          )}

          {stageAccessory}

          {/* chant bubbles */}
          <div className="absolute top-2 left-1/2 -translate-x-1/2 flex gap-2 z-10">
            {[1, 2, 3].map((i) => (
              <span
                key={`${s.round}-${i}-${s.beat >= i ? 'on' : 'off'}`}
                className={`px-2 py-0.5 rounded-full text-xs font-black border-2 ${
                  s.beat >= i
                    ? 'sb-pop bg-white text-zinc-900 border-zinc-900'
                    : 'bg-transparent text-current opacity-30 border-current'
                }`}
              >
                {s.beat >= i ? chantWord : '•'}
              </span>
            ))}
          </div>

          {/* rival */}
          <div className="absolute inset-0 flex items-center justify-center pt-6 pb-2">
            <div
              className={`h-full aspect-square max-w-full ${
                s.phase === 'chant' || s.phase === 'menu' || s.phase === 'intro'
                  ? 'sb-bob'
                  : ''
              } ${s.flash === 'bad' && s.phase === 'resolve' ? 'sb-shake' : ''}`}
            >
              <RivalFace
                persona={persona}
                mood={s.phase === 'chant' ? 'chant' : s.mood}
                pointDir={s.phase === 'reveal' ? s.pointDir : null}
                lookDir={s.phase === 'pointreveal' ? s.rivalLookDir : null}
              />
            </div>
          </div>

          {/* player mini face + point arrow */}
          <div className="absolute bottom-2 left-2 flex items-end gap-1.5 z-10">
            <div className="w-11 h-11">
              <MiniFace lookDir={s.playerDir} tone={isCham ? '#fcd34d' : '#e4e4e7'} />
            </div>
            {(s.phase === 'pointturn' || s.phase === 'pointreveal') && s.playerDir && (
              <svg viewBox="0 0 24 24" className="w-8 h-8 text-emerald-500 sb-pop">
                <path d={ARROW[s.playerDir]} fill="currentColor" />
              </svg>
            )}
            <span className="text-[0.6rem] font-bold uppercase tracking-wider opacity-60 pb-0.5">
              You
            </span>
          </div>

          {/* floating score */}
          {s.float && (
            <div
              key={s.float.key}
              className="absolute left-1/2 top-[38%] -translate-x-1/2 z-20 text-center pointer-events-none"
            >
              <div className="sb-float">
                <div className="text-3xl font-black drop-shadow">{s.float.text}</div>
                {s.float.label && (
                  <div className="text-xs font-black tracking-widest">{s.float.label}</div>
                )}
              </div>
            </div>
          )}

          {/* overlays live in the stage area only — the pad never gets covered */}
          {s.phase === 'menu' && !s.paused && (
            <div className="sb-menu absolute inset-0 z-30 flex flex-col items-center justify-center gap-2 px-4 text-center bg-black/70 text-white">
              <div className="sb-menu-title">
                <div className="text-[0.65rem] font-bold tracking-[0.3em] uppercase text-red-400">
                  Pawating presents
                </div>
                <div className="text-3xl font-black leading-none tracking-tight">
                  {isCham ? 'CHAM CHAM CHAM' : 'SHADOW BOXING'}
                </div>
                <div className="text-xs opacity-80 mt-0.5">
                  {isCham ? '참참참 · the Korean original' : 'aka the Ish Game'} — he
                  points, you look anywhere but there.
                </div>
              </div>
              <div className="sb-menu-personas flex flex-wrap justify-center gap-1.5 max-w-md">
                {PERSONA_ORDER.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => engine.selectRival(id)}
                    className={`px-2.5 py-1 rounded-full text-xs font-bold border-2 cursor-pointer ${
                      s.selectedRival === id
                        ? 'bg-white text-zinc-900 border-white'
                        : 'bg-transparent text-white border-white/40'
                    }`}
                  >
                    <span
                      className="inline-block w-2 h-2 rounded-full mr-1"
                      style={{ backgroundColor: PERSONAS[id].shirt }}
                    />
                    {PERSONAS[id].name}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => engine.selectRival('shuffle')}
                  className={`px-2.5 py-1 rounded-full text-xs font-bold border-2 cursor-pointer ${
                    s.selectedRival === 'shuffle'
                      ? 'bg-white text-zinc-900 border-white'
                      : 'bg-transparent text-white border-white/40'
                  }`}
                >
                  Shuffle
                </button>
              </div>
              <div className="sb-menu-skins flex gap-1.5">
                <button
                  type="button"
                  onClick={() => engine.setSkin('shadow')}
                  className={`px-2.5 py-1 rounded-full text-xs font-bold border-2 cursor-pointer ${
                    !isCham
                      ? 'bg-white text-zinc-900 border-white'
                      : 'bg-transparent text-white border-white/40'
                  }`}
                >
                  Shadow Boxing skin
                </button>
                <button
                  type="button"
                  onClick={() => engine.setSkin('cham')}
                  className={`px-2.5 py-1 rounded-full text-xs font-bold border-2 cursor-pointer ${
                    isCham
                      ? 'bg-white text-zinc-900 border-white'
                      : 'bg-transparent text-white border-white/40'
                  }`}
                >
                  Cham Cham Cham skin
                </button>
              </div>
              <div className="sb-menu-meta text-xs opacity-90">
                {bestShown > 0
                  ? `Your best: ${bestShown}`
                  : 'No games yet — set a best.'}
                {meta.totalGames > 0
                  ? ` · ${meta.totalGames} games played on Reddit`
                  : ''}
                {' · '}Tap <span className="font-black">START</span> in the middle of
                the pad
              </div>
              {menuAccessory}
            </div>
          )}

          {s.paused && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-black/55 text-white">
              <div className="text-3xl font-black tracking-tight">PAUSED</div>
              <div className="text-xs opacity-80">Center button resumes.</div>
              <button
                type="button"
                onClick={() => engine.toMenu()}
                className="px-4 py-1.5 rounded-full bg-white text-zinc-900 text-sm font-bold cursor-pointer"
              >
                Home
              </button>
            </div>
          )}

          {s.phase === 'gameover' && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-2 px-4 text-center bg-black/55 text-white">
              <div className="text-3xl font-black tracking-tight">GAME OVER</div>
              {s.newBest && (
                <div className="px-2.5 py-0.5 rounded-full bg-yellow-400 text-zinc-900 text-xs font-black sb-pop">
                  NEW BEST!
                </div>
              )}
              <div className="text-sm">
                Score <span className="font-black text-lg">{s.score}</span> · Best{' '}
                {bestShown}
              </div>
              <div className="flex gap-3 text-[0.7rem] uppercase tracking-wider opacity-90">
                <span>Rounds {s.round}</span>
                <span>Dodges {s.dodges}</span>
                <span>Catches {s.catches}</span>
                <span>Best streak {s.bestStreak}</span>
              </div>
              <div className="flex gap-2 mt-1">
                <button
                  type="button"
                  onClick={() => engine.startRun()}
                  className={`px-5 py-2 rounded-full font-bold cursor-pointer ${accentBtn}`}
                >
                  Play Again
                </button>
                <button
                  type="button"
                  onClick={() => engine.toMenu()}
                  className="px-5 py-2 rounded-full font-bold cursor-pointer bg-white text-zinc-900"
                >
                  Home
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* timer / pips zone */}
      <div className="shrink-0 h-7 flex items-center px-3">
        {s.phase === 'reveal' || s.phase === 'pointturn' ? (
          <div
            className={`w-full h-2.5 rounded-full overflow-hidden ${
              isCham ? 'bg-zinc-300' : 'bg-zinc-700'
            }`}
          >
            <div
              className={`h-full rounded-full ${
                windowDanger ? 'bg-red-500 animate-pulse' : 'bg-emerald-500'
              }`}
              style={{ width: `${s.timerFrac * 100}%` }}
            />
          </div>
        ) : s.phase === 'pointreveal' ? (
          <div className="w-full text-center text-[0.65rem] font-black tracking-widest uppercase">
            Your point — did he look?
          </div>
        ) : inRun ? (
          <div className="w-full flex items-center justify-center gap-1.5">
            <span className="text-[0.6rem] font-bold uppercase tracking-wider opacity-60 mr-1">
              Point in
            </span>
            {[0, 1, 2, 3, 4].map((i) => (
              <span
                key={i}
                className={`w-2.5 h-2.5 rounded-full ${
                  i < s.dodgesSinceFlip
                    ? 'bg-emerald-500'
                    : isCham
                      ? 'bg-zinc-300'
                      : 'bg-zinc-700'
                }`}
              />
            ))}
          </div>
        ) : (
          <div className="w-full text-center text-[0.65rem] font-bold uppercase tracking-wider opacity-60">
            He points — you look anywhere but there
          </div>
        )}
      </div>

      {/* controls: utilities | D-pad | utilities */}
      <div className="shrink-0 flex items-center justify-center gap-3 px-3 pb-1">
        <div className="flex flex-col gap-2 w-12">
          <button
            type="button"
            aria-label={s.soundOn ? 'Mute sound' : 'Unmute sound'}
            onClick={() => engine.toggleSound()}
            className={`${padBtn} h-12 rounded-xl flex items-center justify-center cursor-pointer`}
          >
            <svg viewBox="0 0 24 24" className="w-6 h-6">
              <path d="M4 9 L4 15 L8 15 L13 19 L13 5 L8 9 Z" fill="currentColor" />
              {s.soundOn ? (
                <path
                  d="M16 9 Q18.5 12 16 15 M18.5 6.5 Q22.5 12 18.5 17.5"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  fill="none"
                  strokeLinecap="round"
                />
              ) : (
                <path
                  d="M16 9 L22 15 M22 9 L16 15"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              )}
            </svg>
          </button>
          <button
            type="button"
            onClick={() => engine.toggleSkin()}
            className={`${padBtn} h-12 rounded-xl text-[0.55rem] font-black leading-tight cursor-pointer px-0.5`}
          >
            {isCham ? 'SHADOW SKIN' : 'CHAM SKIN'}
          </button>
        </div>

        {/* D-pad: 3x3 grid, center is the context button (Start/Pause/Resume/Home) */}
        <div className="grid grid-cols-3 gap-1.5 w-[11.5rem]">
          <span />
          <PadButton dir="up" className={padClass('up')} onPress={engine.pressDir} />
          <span />
          <PadButton dir="left" className={padClass('left')} onPress={engine.pressDir} />
          <button
            type="button"
            onClick={() => engine.center()}
            className={`h-14 rounded-full font-black text-[0.7rem] tracking-wide cursor-pointer border-2 border-white/30 shadow ${accentBtn}`}
          >
            {centerLabel}
          </button>
          <PadButton
            dir="right"
            className={padClass('right')}
            onPress={engine.pressDir}
          />
          <span />
          <PadButton dir="down" className={padClass('down')} onPress={engine.pressDir} />
          <span />
        </div>

        <div className="flex flex-col gap-2 w-12">
          <button
            type="button"
            onClick={() => engine.toMenu()}
            className={`${padBtn} h-12 rounded-xl text-[0.55rem] font-black leading-tight cursor-pointer px-0.5`}
          >
            HOME
          </button>
          <div
            className={`h-12 rounded-xl border-2 border-dashed flex items-center justify-center text-center text-[0.55rem] font-black leading-tight px-0.5 ${
              isCham ? 'border-zinc-300 text-zinc-500' : 'border-zinc-700 text-zinc-400'
            }`}
          >
            by Pawating
          </div>
        </div>
      </div>

      {/* rules strip — always visible, never scrolled to */}
      <footer
        className={`shrink-0 px-3 py-1.5 text-center text-[0.65rem] leading-snug ${
          isCham ? 'text-zinc-600' : 'text-zinc-400'
        }`}
      >
        He points — look <span className="font-bold">anywhere else</span>. Same way =
        caught. Freeze = caught. 5 dodges and <span className="font-bold">you</span>{' '}
        point: catch him looking for +250.
      </footer>
    </div>
  );
};
