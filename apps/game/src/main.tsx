import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './ui/styles/tokens.css';
import './ui/styles/themes.css';
import './ui/styles/sakura-iii-materials.css';
import './ui/styles/global.css';
import '@fontsource/zen-maru-gothic/500.css';
import '@fontsource/zen-maru-gothic/700.css';
import '@fontsource/zen-maru-gothic/900.css';
import '@fontsource/huninn/400.css';
import '@fontsource/yomogi/400.css';
import './ui/styles/kawaii-kit.css';
import './ui/styles/kawaii-slice.css';
import './ui/styles/kawaii-rollout.css';
import './ui/styles/quiet-sakura.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
