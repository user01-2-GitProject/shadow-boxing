import { useCallback, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { Direction } from '../client/game/personas';
import {
  ShadowBoxingGame,
  type DirectionInput,
} from '../client/game/ShadowBoxingGame';
import { useHeadCamera } from './camera/useHeadCamera';

type InputMode = 'controls' | 'camera';

const initialMode = (): InputMode =>
  new URLSearchParams(window.location.search).get('mode') === 'camera'
    ? 'camera'
    : 'controls';

export const StandaloneApp = () => {
  const [mode, setModeState] = useState<InputMode>(initialMode);
  const setMode = useCallback((next: InputMode) => {
    setModeState(next);
    const url = new URL(window.location.href);
    if (next === 'camera') url.searchParams.set('mode', 'camera');
    else url.searchParams.delete('mode');
    window.history.replaceState(null, '', url);
  }, []);

  const picker = <ModePicker mode={mode} setMode={setMode} />;
  return mode === 'camera' ? (
    <CameraGame modePicker={picker} />
  ) : (
    <ShadowBoxingGame
      inputLabel="Controls"
      menuAccessory={picker}
    />
  );
};

const ModePicker = ({
  mode,
  setMode,
}: {
  mode: InputMode;
  setMode: (mode: InputMode) => void;
}) => (
  <div className="rounded-2xl border border-white/25 bg-black/30 p-1.5" aria-label="Game version">
    <div className="sb-mode-label mb-1 text-[0.6rem] font-black uppercase tracking-[0.18em] text-white/70">
      Choose your version
    </div>
    <div className="flex gap-1.5">
      <button
        type="button"
        onClick={() => setMode('controls')}
        className={`rounded-full px-3 py-1 text-xs font-black ${
          mode === 'controls' ? 'bg-white text-zinc-950' : 'bg-white/10 text-white'
        }`}
      >
        Controls
      </button>
      <button
        type="button"
        onClick={() => setMode('camera')}
        className={`rounded-full px-3 py-1 text-xs font-black ${
          mode === 'camera' ? 'bg-white text-zinc-950' : 'bg-white/10 text-white'
        }`}
      >
        Head Camera
      </button>
    </div>
  </div>
);

const CameraGame = ({ modePicker }: { modePicker: ReactNode }) => {
  const [enabled, setEnabled] = useState(false);
  const bus = useMemo(() => {
    const listeners = new Set<(direction: Direction) => void>();
    const input: DirectionInput = {
      subscribe: (listener) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
    };
    return {
      input,
      emit: (direction: Direction) => listeners.forEach((listener) => listener(direction)),
    };
  }, []);
  const onDirection = useCallback((direction: Direction) => bus.emit(direction), [bus]);
  const {
    videoRef,
    status,
    message,
    progress,
    pose,
    lastDirection,
    recalibrate,
  } = useHeadCamera(enabled, onDirection);

  const menuAccessory = (
    <div className="flex flex-col items-center gap-1.5">
      {modePicker}
      {!enabled ? (
        <button
          type="button"
          onClick={() => setEnabled(true)}
          className="rounded-full bg-emerald-500 px-4 py-1.5 text-xs font-black text-zinc-950 shadow-lg"
        >
          Enable private head tracking
        </button>
      ) : (
        <button
          type="button"
          onClick={recalibrate}
          className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-white"
        >
          {status === 'error' ? 'Retry camera' : 'Recalibrate facing forward'}
        </button>
      )}
      <p className="sb-camera-privacy max-w-sm text-[0.62rem] leading-tight text-white/70">
        Frames stay on this device and are never recorded or uploaded. Camera mode
        needs HTTPS or localhost. The D-pad, keys, and swipe remain available.
      </p>
    </div>
  );

  const stageAccessory = (
    <aside className="absolute right-2 top-2 z-20 w-28 overflow-hidden rounded-xl border border-white/25 bg-zinc-950/85 text-white shadow-xl">
      <div className="relative aspect-[4/3] bg-zinc-900">
        <video
          ref={videoRef}
          muted
          playsInline
          className={`h-full w-full -scale-x-100 object-cover ${enabled ? 'opacity-90' : 'opacity-20'}`}
          aria-label="Mirrored camera preview"
        />
        {!enabled && (
          <div className="absolute inset-0 grid place-items-center text-[0.55rem] font-black uppercase tracking-wider">
            Camera off
          </div>
        )}
        {lastDirection && (
          <div className="absolute bottom-1 left-1 rounded bg-emerald-400 px-1.5 py-0.5 text-[0.55rem] font-black uppercase text-zinc-950">
            {lastDirection}
          </div>
        )}
      </div>
      <div className="p-1.5 text-[0.55rem] leading-tight">
        <div className="font-black uppercase tracking-wider text-emerald-300">
          {status.replace('-', ' ')}
        </div>
        <div className="text-white/75">{message}</div>
        {status === 'calibrating' && (
          <div className="mt-1 h-1 overflow-hidden rounded bg-white/15">
            <div className="h-full bg-emerald-400" style={{ width: `${progress * 100}%` }} />
          </div>
        )}
        {pose && status === 'ready' && (
          <div className="mt-0.5 font-mono text-white/55">
            Y {pose.yaw.toFixed(0)}° · P {pose.pitch.toFixed(0)}°
          </div>
        )}
      </div>
    </aside>
  );

  return (
    <ShadowBoxingGame
      inputLabel="Head camera"
      directionInput={bus.input}
      menuAccessory={menuAccessory}
      stageAccessory={stageAccessory}
    />
  );
};
