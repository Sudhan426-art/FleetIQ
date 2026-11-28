import React, { createContext, useContext, useState } from 'react';
import { api } from '../api/client';

export type UserRole = 'SuperAdmin' | 'FleetManager' | 'MaintenanceManager' | 'ClientOwner';

export interface AuthUser {
  userId: number;
  fullName: string;
  email: string;
  role: UserRole;
  clientId?: number;
  companyName: string;
}

interface AuthContextType {
  user: AuthUser | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(() => {
    const raw = localStorage.getItem('fleetiq_user');
    return raw ? JSON.parse(raw) : null;
  });

  const login = async (email: string, password: string) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('fleetiq_token', data.token);
    localStorage.setItem('fleetiq_user', JSON.stringify(data.user));
    setUser(data.user);
  };

  const logout = () => {
    localStorage.removeItem('fleetiq_token');
    localStorage.removeItem('fleetiq_user');
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
