'use client';
import { useEffect } from 'react';
import { withBasePath } from '../lib/basePath';

const PWARegister = () => {
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register(withBasePath('/sw.js'))
        .then((reg) => console.log('SW registered', reg.scope))
        .catch((err) => console.warn('SW registration failed', err));
    }
  }, []);

  return null;
};

export default PWARegister;
