import React from 'react';
import ReactDOM from 'react-dom/client';
import { registerLicense } from '@syncfusion/ej2-base';
// Syncfusion 35.x ships component styles in the theme package, not in each control package:
// load its all-in-one Material 3 bundle (covers Button, Uploader, AppBar, Spinner, Toast, ...).
import '@syncfusion/ej2-material3-theme/styles/material3.css';
import App from './App';
import './styles.css';
import { BrowserRouter } from "react-router-dom";
import { getPublicBasePath } from './basePath';

// Syncfusion license registration — no watermark.
registerLicense(import.meta.env.VITE_SYNCFUSION_LICENSE_KEY);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter basename={getPublicBasePath()}>
    <App />
    </BrowserRouter>
  </React.StrictMode>,
);
