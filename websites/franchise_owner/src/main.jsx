import React from 'react';
import ReactDOM from 'react-dom/client';
import { AutoHideScrollbar } from '@cccp/shared-ui';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
    <AutoHideScrollbar />
  </React.StrictMode>
);
