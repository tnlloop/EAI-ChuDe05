import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import config from './config.js';
import './styles.css';

// Áp màu chủ đạo của từng ứng dụng
document.documentElement.style.setProperty('--accent', config.theme.accent);

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
