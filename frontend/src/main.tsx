import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import { loadSiteImages, installImageFallback } from './utils/siteImages';

installImageFallback();

// Load the image map first, then import the app so every image path is resolved against it.
loadSiteImages()
  .catch(() => undefined)
  .then(() => import('./App'))
  .then(({ default: App }) => {
    ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
      <React.StrictMode>
        <App />
      </React.StrictMode>
    );
  });
