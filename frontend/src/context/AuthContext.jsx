import React, { createContext, useState, useEffect } from 'react';
import api from '../interceptor/ApiClient';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Verify token on mount
  useEffect(() => {
    // Prefer a persisted token in localStorage so sessions survive reloads
    const persisted = localStorage.getItem('lms_token') || api.getToken();
    if (persisted) {
      api.setToken(persisted);
      verifyToken(persisted);
    }
  }, []);

  const verifyToken = async (token) => {
    try {
      const res = await api.get('/auth/verify');
      setUser(res.user);
      setIsAuthenticated(true);
    } catch (err) {
      logout();
    }
  };

  const login = async (userData, token) => {
    api.setToken(token);
    // persist token for page reloads
    try { localStorage.setItem('lms_token', token); } catch (e) { /* ignore */ }
    setUser(userData);
    setIsAuthenticated(true);
  };

  const logout = () => {
    api.setToken(null);
    try { localStorage.removeItem('lms_token'); } catch (e) { /* ignore */ }
    setUser(null);
    setIsAuthenticated(false);
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
