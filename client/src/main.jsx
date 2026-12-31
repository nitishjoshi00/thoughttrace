import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/familjen-grotesk';
import '@fontsource-variable/atkinson-hyperlegible-next'; // only fetched by those who choose "Extra clear"
import '@fontsource/kalam/latin-400.css';
import '@fontsource/kalam/latin-ext-400.css';
import './styles.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// The app itself also opens without a network. See public/sw.js.
if (import.meta.env.PROD) navigator.serviceWorker?.register('/sw.js').catch(() => {});
