/**
 * @file main.jsx
 * @description React application entry point for TZW LTD FEMS (Fire Extinguisher Management System).
 *
 * Bootstrap order (outer → inner):
 * 1. BrowserRouter — client-side routing; future flags opt into React Router v7 behavior.
 * 2. ConfirmProvider — global promise-based confirm dialogs (replaces window.confirm).
 * 3. AuthProvider — JWT session restored from localStorage; exposes login/logout/register.
 * 4. App — route tree with public auth pages and private Layout shell.
 *
 * StrictMode double-invokes effects in development only; production behavior is unchanged.
 */

import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { ConfirmProvider } from './context/ConfirmContext';
import './index.css';

// Mount the SPA into the Vite index.html #root element
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {/* All authenticated routes live under /; API calls use relative /api (proxied to gateway) */}
    <BrowserRouter
      future={{
        v7_startTransition: true,
        v7_relativeSplatPath: true,
      }}
    >
      {/* ConfirmProvider must wrap AuthProvider so Layout logout can call useConfirm */}
      <ConfirmProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </ConfirmProvider>
    </BrowserRouter>
  </React.StrictMode>
);
