import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
// Self-hosted variable fonts: Big Shoulders Display (headlines) and Onest (text).
import '@fontsource-variable/big-shoulders-display';
import '@fontsource-variable/onest';
import './styles/index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
