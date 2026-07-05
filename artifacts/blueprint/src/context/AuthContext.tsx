import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { auth as authApi } from '@/lib/api';
import { useLocation } from 'wouter';

interface AuthContextType {
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (token: string) => void;
  logout: () => void;
  checkAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [, setLocation] = useLocation();

  const checkAuth = async () => {
    setIsLoading(true);
    try {
      const statusRes = await authApi.status();
      if (!statusRes.passwordSet) {
        setIsAuthenticated(false);
        setLocation('/setup');
        setIsLoading(false);
        return;
      }

      const token = localStorage.getItem('blueprint_token');
      if (!token) {
        setIsAuthenticated(false);
        setIsLoading(false);
        return;
      }

      await authApi.me();
      setIsAuthenticated(true);
    } catch (error) {
      console.error('Auth check failed:', error);
      setIsAuthenticated(false);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  const login = (token: string) => {
    localStorage.setItem('blueprint_token', token);
    setIsAuthenticated(true);
    setLocation('/');
  };

  const logout = () => {
    localStorage.removeItem('blueprint_token');
    setIsAuthenticated(false);
    setLocation('/login');
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, isLoading, login, logout, checkAuth }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
