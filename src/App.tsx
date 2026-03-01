import React from 'react';
import { BrowserRouter as Router, useRoutes } from 'react-router-dom';
import IntersectObserver from '@/components/common/IntersectObserver';
import { Toaster } from '@/components/ui/sonner';
import { AuthProvider } from '@/contexts/AuthContext';
import { RouteGuard } from '@/components/common/RouteGuard';
import { routes } from './routes';

const AppRoutes = () => {
  return useRoutes(routes);
};

const App: React.FC = () => {
  return (
    <Router>
      <AuthProvider>
        <RouteGuard>
          <IntersectObserver />
          <AppRoutes />
          <Toaster position="top-center" richColors />
        </RouteGuard>
      </AuthProvider>
    </Router>
  );
};

export default App;
