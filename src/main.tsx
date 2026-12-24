import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import { Theme } from '@astryxdesign/core/theme';
import { themes, defaultThemeSlug } from './astryx-themes';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import { reportError } from './lib/reportError';
import { clearPersistedBrowserStorage } from './lib/volatileStorage';
import './index.css';

clearPersistedBrowserStorage();

if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    reportError('unhandledrejection', event.reason);
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Theme theme={themes[defaultThemeSlug]} mode="light">
      <ErrorBoundary context="Root">
        <App />
      </ErrorBoundary>
    </Theme>
  </StrictMode>,
);
