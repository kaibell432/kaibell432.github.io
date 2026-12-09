import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/anybody/wdth.css';
import '@fontsource-variable/public-sans';
import '@fontsource-variable/martian-mono/wdth.css';
import './index.css';
import { App } from './App';
import { installInPageLinks } from './hooks';

installInPageLinks();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
