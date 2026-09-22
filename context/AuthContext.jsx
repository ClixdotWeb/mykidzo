"use client";

import React, { createContext, useState, useContext, useEffect } from 'react';
import { API_BASE_URL } from '@/config';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => typeof window !== 'undefined' ? localStorage.getItem('vaugun_token') : null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isServerOnline, setIsServerOnline] = useState(true);

  // Synchronize token state with localStorage
  useEffect(() => {
    if (token) {
      localStorage.setItem('vaugun_token', token);
    } else {
      localStorage.removeItem('vaugun_token');
    }
  }, [token]);

  // Load user profile on startup if token exists
  useEffect(() => {
    const fetchProfile = async () => {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`${API_BASE_URL}/auth/me`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          }
        });

        const result = await response.json();

        if (response.ok && result.success) {
          setUser(result.data);
          setIsServerOnline(true);
          await syncGuestOrders(result.data, token);
        } else {
          // Token expired or invalid
          setUser(null);
          setToken(null);
        }
      } catch (err) {
        console.warn('Backend server is offline. Running in offline/fallback mode.');
        setIsServerOnline(false);
        // Fallback to local profile during dev if offline
        const localUser = localStorage.getItem('vaugun_user_offline');
        if (localUser) {
          const parsed = JSON.parse(localUser);
          setUser(parsed);
          syncGuestOrders(parsed, token);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [token]);

  // Sync any guest orders stored in browser cache into the logged-in user account
  const syncGuestOrders = async (userData, authToken) => {
    try {
      if (typeof window === 'undefined' || !userData) return;
      const raw = localStorage.getItem('vaugun_orders');
      if (!raw) return;
      const orders = JSON.parse(raw);
      if (!Array.isArray(orders) || orders.length === 0) return;

      const userEmail = (userData.email || '').toLowerCase().trim();
      const userPhone = (userData.phone || '').trim();
      const userIdStr = (userData._id || userData.id || '').toString();

      let hasGuestOrders = false;
      const updatedOrders = orders.map(order => {
        // If it's a guest order or not yet assigned to this user, link it to this account!
        if (order.isGuest || !order.userId || order.userId === 'guest') {
          hasGuestOrders = true;
          return {
            ...order,
            userId: userIdStr,
            isGuest: false,
            email: order.email || userEmail,
            phone: order.phone || userPhone,
            user: userData.name || order.user
          };
        }
        return order;
      });

      if (hasGuestOrders) {
        localStorage.setItem('vaugun_orders', JSON.stringify(updatedOrders));
        
        // Also sync with database via /api/orders/sync
        const syncToken = authToken || token;
        if (syncToken) {
          try {
            await fetch(`${API_BASE_URL}/orders/sync`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${syncToken}`
              },
              body: JSON.stringify({ orders: updatedOrders })
            });
          } catch (syncErr) {
            console.warn('Server sync of guest orders skipped/failed:', syncErr);
          }
        }
        
        window.dispatchEvent(new CustomEvent('mykidzo_orders_synced', {
          detail: { count: updatedOrders.filter(o => o.userId === userIdStr).length }
        }));
      }
    } catch (err) {
      console.warn('Guest order sync failed:', err);
    }
  };

  // Register User
  const signup = async (name, emailOrPhone, password) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, emailOrPhone, password })
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Registration failed');
      }

      const userData = result.data;
      setToken(userData.token);
      setUser(userData);
      localStorage.setItem('vaugun_user_offline', JSON.stringify(userData));
      setIsServerOnline(true);
      await syncGuestOrders(userData, userData.token);
      return { success: true };
    } catch (err) {
      setError(err.message);
      setIsServerOnline(false);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  };

  // Login User
  const login = async (emailOrPhone, password) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emailOrPhone, password })
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Invalid email or password');
      }

      const userData = result.data;
      setToken(userData.token);
      setUser(userData);
      localStorage.setItem('vaugun_user_offline', JSON.stringify(userData));
      setIsServerOnline(true);
      await syncGuestOrders(userData, userData.token);
      return { success: true, user: userData };
    } catch (err) {
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  };



  // Logout User
  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('vaugun_user_offline');
    // Dispatch custom event for a beautiful toast
    window.dispatchEvent(new CustomEvent('vaugun_logout_success'));
  };

  // Update Avatar through Cloudinary
  const updateAvatar = async (file) => {
    if (!token) return { success: false, error: 'Authentication required' };

    setLoading(true);
    const formData = new FormData();
    formData.append('image', file);

    try {
      const response = await fetch(`${API_BASE_URL}/auth/update-avatar`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Avatar upload failed');
      }

      // Update user avatar locally
      setUser(prev => {
        const updated = { ...prev, avatar: result.data.avatar };
        localStorage.setItem('vaugun_user_offline', JSON.stringify(updated));
        return updated;
      });

      return { success: true, avatar: result.data.avatar };
    } catch (err) {
      console.error('Avatar upload failed:', err);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  };

  // Update Profile Details (Name)
  const updateProfile = async (name) => {
    if (!token) return { success: false, error: 'Authentication required' };
    try {
      const response = await fetch(`${API_BASE_URL}/auth/update-profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name })
      });

      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || 'Update failed');

      setUser(prev => {
        const updated = { ...prev, name: result.data.name };
        localStorage.setItem('vaugun_user_offline', JSON.stringify(updated));
        return updated;
      });

      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  };

  // Update Password
  const updatePassword = async (currentPassword, newPassword) => {
    if (!token) return { success: false, error: 'Authentication required' };
    try {
      const response = await fetch(`${API_BASE_URL}/auth/update-password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ currentPassword, newPassword })
      });

      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || 'Update failed');

      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      token,
      loading,
      error,
      isServerOnline,
      login,
      logout,
      signup,
      updateAvatar,
      updateProfile,
      updatePassword,
      syncGuestOrders,
      isAuthenticated: !!user
    }}>
      {children}
    </AuthContext.Provider>
  );
};
