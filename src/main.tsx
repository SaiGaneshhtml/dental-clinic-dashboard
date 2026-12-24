import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, HashRouter } from 'react-router-dom';
import App from './App';
import { SessionProvider } from './hooks/useSession';
import { ToastProvider } from './hooks/useToast';
import './index.css';

// Some hosts cannot send every address to index.html. `VITE_HASH=1 npm run build` keeps the address after a #.
const Router = import.meta.env.VITE_HASH ? HashRouter : BrowserRouter;

createRoot(document.getElementById('root')!).render(
  <StrictMode><Router><SessionProvider><ToastProvider><App /></ToastProvider></SessionProvider></Router></StrictMode>,
);
