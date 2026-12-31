import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/base.css';
import './seasonal/diwali/diwali.css';
import './seasonal/winter/winter.css';
import './seasonal/newyear/newyear.css';
import { applySeason } from './seasonal/season';
import App from './App.tsx';

// The season is on <html> before React paints, so even the boot screen wears it.
applySeason();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
