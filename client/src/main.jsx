import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import Lab from './Lab.jsx';
import './index.css';
import '@fontsource/young-serif/400.css';
import '@fontsource/hanken-grotesk/400.css';
import '@fontsource/hanken-grotesk/500.css';
import '@fontsource/hanken-grotesk/600.css';
import '@fontsource/hanken-grotesk/700.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    {window.location.pathname.startsWith('/lab/') ? <Lab /> : <App />}
  </BrowserRouter>
);
