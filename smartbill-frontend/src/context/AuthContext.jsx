import React, { createContext, useContext, useState } from 'react';
import { authService, clearAuthStorage } from '../services/api';

const AuthContext = createContext();

function readStoredUser() {
  try {
    const saved = localStorage.getItem('smartbill_user') || sessionStorage.getItem('smartbill_user');
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

function readStoredToken() {
  return localStorage.getItem('smartbill_token') || sessionStorage.getItem('smartbill_token');
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(readStoredUser);
  const [token, setToken] = useState(readStoredToken);
  const [loading, setLoading] = useState(false);

  const persistSession = (jwt, userData, remember = true) => {
    clearAuthStorage();
    const store = remember ? localStorage : sessionStorage;
    store.setItem('smartbill_token', jwt);
    store.setItem('smartbill_user', JSON.stringify(userData));
    setToken(jwt);
    setUser(userData);
  };

  const login = async (email, password, remember = true) => {
    setLoading(true);
    try {
      const response = await authService.login({ email, password });
      if (response.success && response.data) {
        const { token: jwt, ...userData } = response.data;
        persistSession(jwt, userData, remember);
        return { success: true, user: userData };
      }
      throw new Error(response.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const register = async (name, email, password, remember = true) => {
    setLoading(true);
    try {
      const response = await authService.register({ name, email, password });
      if (response.success && response.data) {
        const { token: jwt, ...userData } = response.data;
        persistSession(jwt, userData, remember);
        return { success: true, user: userData };
      }
      throw new Error(response.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    clearAuthStorage();
  };

  const isAdmin = user?.role === 'ADMIN';
  const isCashier = user?.role === 'CASHIER';

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token && !!user,
        isAdmin,
        isCashier,
        loading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
