import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import App from './App.jsx';
import { MotionProvider } from './motion/index.js';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <MotionProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </MotionProvider>
  </StrictMode>,
);
