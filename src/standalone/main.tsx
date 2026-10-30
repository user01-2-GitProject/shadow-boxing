import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../client/index.css';
import { StandaloneApp } from './StandaloneApp';

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element.');

createRoot(root).render(
  <StrictMode>
    <StandaloneApp />
  </StrictMode>,
);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('./service-worker.js');
  });
}
