import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/600.css';
import { App } from './App';
// Inter, self-hosted from a pinned package (DESIGN.md 3): no CDN, works offline, full Czech diacritics.
import '@fontsource/inter/400.css';
import '@fontsource/inter/700.css';
import './theme.css';
import './hr/hrCockpit.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
