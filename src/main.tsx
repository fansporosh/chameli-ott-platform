/**
 * Chameli OTT Platform
 * Developer: Porosh Network Limited
 * Contact: 01608209669
 * © 2025 Porosh Network Limited. All Rights Reserved.
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
