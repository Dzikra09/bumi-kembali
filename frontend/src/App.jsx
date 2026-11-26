import React from 'react';
import { AppRoutes } from './routes';
import { ToastProvider } from './components';

export function App() {
  return (
    <ToastProvider>
      <AppRoutes />
    </ToastProvider>
  );
}

export default App;
