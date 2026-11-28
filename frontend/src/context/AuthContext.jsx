import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { request } from '@/utils/request';
import { API_ENDPOINTS } from '@/utils/endpoints';
import toast from 'react-hot-toast';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('token') || null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    toast.success('Anda telah keluar dari akun.');
  }, []);

  // Fetch latest profile on initial load if token exists
  useEffect(() => {
    const fetchProfile = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await request.get(API_ENDPOINTS.AUTH.PROFILE);
        if (res.success && res.data) {
          setUser(res.data);
          localStorage.setItem('user', JSON.stringify(res.data));
        }
      } catch (err) {
        console.error('Fetch profile failed:', err);
        if (err.message && err.message.includes('Akses ditolak')) {
          logout();
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [token, logout]);

  const login = useCallback(async (usernameOrEmail, password) => {
    const res = await request.post(API_ENDPOINTS.AUTH.LOGIN, { usernameOrEmail, password });
    if (res.success) {
      setUser(res.user);
      setToken(res.token);
      localStorage.setItem('token', res.token);
      localStorage.setItem('user', JSON.stringify(res.user));
      toast.success(res.message || 'Login berhasil!');
      return res.user;
    }
    throw new Error(res.message || 'Login gagal');
  }, []);

  const register = useCallback(async (userData) => {
    const res = await request.post(API_ENDPOINTS.AUTH.REGISTER, userData);
    if (res.success) {
      setUser(res.user);
      setToken(res.token);
      localStorage.setItem('token', res.token);
      localStorage.setItem('user', JSON.stringify(res.user));
      toast.success(res.message || 'Pendaftaran berhasil!');
      return res.user;
    }
    throw new Error(res.message || 'Pendaftaran gagal');
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!token) return;
    try {
      const res = await request.get(API_ENDPOINTS.AUTH.PROFILE);
      if (res.success && res.data) {
        setUser(res.data);
        localStorage.setItem('user', JSON.stringify(res.data));
      }
    } catch (err) {
      console.error('Refresh profile error:', err);
    }
  }, [token]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        logout,
        refreshProfile,
        isAuthenticated: !!token && !!user,
        isAdmin: user?.role === 'admin',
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
