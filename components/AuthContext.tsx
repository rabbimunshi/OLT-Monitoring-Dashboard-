import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, UserRole } from '../types';
import { login as authLogin, logout as authLogout, getCurrentUser } from '../services/authService';

interface AuthContextType {
  user: User | null;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  isLoadingAuth: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState<boolean>(true);

  useEffect(() => {
    // Attempt to load user from local storage on component mount
    const storedUser = getCurrentUser();
    if (storedUser) {
      setUser(storedUser);
    }
    setIsLoadingAuth(false);
  }, []);

  const login = async (username: string, password: string): Promise<boolean> => {
    setIsLoadingAuth(true);
    const loggedInUser = await authLogin(username, password);
    setUser(loggedInUser);
    setIsLoadingAuth(false);
    return !!loggedInUser;
  };

  const logout = async () => {
    setIsLoadingAuth(true);
    await authLogout();
    setUser(null);
    setIsLoadingAuth(false);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, isLoadingAuth }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
