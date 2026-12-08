// src/main.jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import './styles/luxe.css';
import './styles/polish.css';
import './styles/features.css';
import './styles/sidebar.css';
import './styles/v9.css';
import './styles/design/index.css';
import api from './api.js';
import { attachNetworkProgress } from './ui/motion.js';
import { initPerf } from './ui/perf.js';
import { initOverlayEscape } from './ui/escape.js';

// Applique le thème mémorisé avant le premier rendu (évite le flash clair → sombre)
try {
  const t = localStorage.getItem('theme');
  if (t === 'dark' || t === 'light') document.documentElement.classList.add(t);
} catch { /* ignore */ }

initPerf();
initOverlayEscape();
// (ripple et halo de carte retirés : remplacés par components/fx/InteractiveFX.jsx)
attachNetworkProgress(api);

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
