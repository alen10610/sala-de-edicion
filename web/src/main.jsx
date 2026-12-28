import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './estilos.css';
import './tema-digitalia.css';
import './panel.css';
import './tema-claro.css';

createRoot(document.getElementById('raiz')).render(<App />);
