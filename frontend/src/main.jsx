import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
// Self-hosted variable fonts: Unbounded (display) and Onest (text).
import '@fontsource-variable/unbounded';
import '@fontsource-variable/onest';
import './styles/index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
