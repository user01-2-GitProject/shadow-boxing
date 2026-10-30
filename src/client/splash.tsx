import './index.css';

import { navigateTo } from '@devvit/web/client';
import { context, requestExpandedMode } from '@devvit/web/client';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

export const Splash = () => {
  return (
    <div className="flex relative flex-col justify-center items-center h-full gap-3 bg-zinc-950 text-white px-6 py-4 overflow-hidden">
      <div className="flex flex-col items-center gap-1 text-center">
        <span className="text-[0.7rem] font-bold tracking-[0.3em] text-red-500 uppercase">
          Pawating presents
        </span>
        <h1 className="text-4xl font-black tracking-tight leading-none">
          SHADOW
          <br />
          BOXING
        </h1>
        <p className="text-sm text-zinc-300 mt-1">
          He points. You look — <span className="font-bold text-white">anywhere but there.</span>
        </p>
        <p className="text-xs text-zinc-400">
          Look the same way he points and you're caught. Three hearts. Four rivals.
          {context.username ? ` Good luck, ${context.username}.` : ''}
        </p>
      </div>
      <button
        className="flex items-center justify-center bg-red-600 text-white font-bold h-11 rounded-full cursor-pointer transition-colors px-8 hover:bg-red-500 active:bg-red-700"
        onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
      >
        Tap to Play
      </button>
      <footer className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-2 text-[0.75rem] text-zinc-500 whitespace-nowrap">
        <span>by</span>
        <button
          className="cursor-pointer font-semibold text-zinc-300 hover:text-white transition-colors"
          onClick={() => navigateTo('https://pawating.com')}
        >
          Pawating
        </button>
      </footer>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
