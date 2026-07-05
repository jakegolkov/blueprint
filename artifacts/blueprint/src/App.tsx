import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter, useLocation } from 'wouter';
import { useEffect } from 'react';

import { AuthProvider, useAuth } from '@/context/AuthContext';
import { Layout } from '@/components/Layout';

import Login from '@/pages/Login';
import Setup from '@/pages/Setup';
import Dashboard from '@/pages/Dashboard';
import Finance from '@/pages/Finance';
import Reviews from '@/pages/Reviews';
import Shares from '@/pages/Shares';
import Decisions from '@/pages/Decisions';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { isAuthenticated, isLoading } = useAuth();
  const [location] = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center animate-pulse">
          <div className="w-4 h-4 rounded-full bg-primary" />
        </div>
      </div>
    );
  }

  // AuthContext handles redirect to login/setup, so if we aren't loading and aren't authenticated, 
  // just return null while wouter redirects.
  if (!isAuthenticated && location !== '/login' && location !== '/setup') {
    return null; 
  }

  return (
    <Layout>
      <Component />
    </Layout>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/setup" component={Setup} />
      
      <Route path="/">
        <ProtectedRoute component={Dashboard} />
      </Route>
      <Route path="/finance">
        <ProtectedRoute component={Finance} />
      </Route>
      <Route path="/reviews">
        <ProtectedRoute component={Reviews} />
      </Route>
      <Route path="/shares">
        <ProtectedRoute component={Shares} />
      </Route>
      <Route path="/decisions">
        <ProtectedRoute component={Decisions} />
      </Route>
      
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  // Ensure dark mode is strictly enforced
  useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <AuthProvider>
            <Router />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
