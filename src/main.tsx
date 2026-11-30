import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-400-italic.css';
import '@fontsource/ibm-plex-sans/latin-ext-400.css';
import '@fontsource/ibm-plex-sans/cyrillic-400.css';
import '@fontsource/ibm-plex-sans/cyrillic-400-italic.css';
import './index.css';
import themeJson from './data/theme.json';
import { applyTheme } from './lib/applyTheme';
import type { ThemeData } from './types/content';
import App from './App.tsx';

// Apply published theme tokens synchronously before first paint (no flash of default colors)
applyTheme(themeJson as ThemeData);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
