import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/anybody/wdth.css';
import '@fontsource-variable/public-sans';
import '@fontsource-variable/martian-mono/wdth.css';
import './index.css';
import { App } from './App';
import { installInPageLinks } from './hooks';

const removeInPageLinks = installInPageLinks();
// Hot reload re-runs this module: take the old click listener out first.
import.meta.hot?.dispose(removeInPageLinks);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
