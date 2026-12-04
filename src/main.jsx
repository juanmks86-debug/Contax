import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import { InventoryProvider } from './context/InventoryContext.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <InventoryProvider>
      <App />
    </InventoryProvider>
  </React.StrictMode>
);

// vite-plugin-pwa registra y actualiza automáticamente el Service Worker.
// No registrar manualmente /sw.js: ese archivo pertenecía a la caché antigua.
