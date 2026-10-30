import './index.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ShadowBoxingGame } from './game/ShadowBoxingGame';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ShadowBoxingGame />
  </StrictMode>
);
