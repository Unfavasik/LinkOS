import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import { Theme } from '@astryxdesign/core/theme';
import { themes, defaultThemeSlug } from './astryx-themes';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import { initAppTheme, useAppTheme } from './lib/appTheme';
import { initAppPreferences } from './lib/appPreferences';
import { initAppAutoRefresh } from './lib/appAutoRefresh';
import { reportError } from './lib/reportError';
import { clearPersistedBrowserStorage } from './lib/volatileStorage';
import './index.css';

clearPersistedBrowserStorage();
initAppTheme();
initAppPreferences();
initAppAutoRefresh();

if (typeof window !== 'undefined') {
  window.addEventListener('error', (event) => {
    reportError('window.error', event.error ?? event.message, {
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno,
    });
  });
  window.addEventListener('unhandledrejection', (event) => {
    reportError('unhandledrejection', event.reason);
  });
}

function RootShell() {
  const { resolved } = useAppTheme();
  return (
    <Theme theme={themes[defaultThemeSlug]} mode={resolved}>
      <ErrorBoundary context="Root">
        <App />
      </ErrorBoundary>
    </Theme>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RootShell />
  </StrictMode>,
);
