import React, { createContext, useContext, useState, useEffect } from 'react';
import { config } from '../config';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Load user from localStorage on app start
    const savedUser = localStorage.getItem('dockskope-user');
    if (savedUser) {
      setCurrentUser(JSON.parse(savedUser));
    } else {
      // Set default development user for testing
      const defaultUser = {
        id: 1,
        email: 'admin@dockskope.com',
        name: 'Admin User',
        role: 'admin',
        permissions: {
          dashboard: true,
          containers: true,
          logs: true,
          alerts: true,
          users: true,
          admin: true,
          settings: true,
        },
      };
      setCurrentUser(defaultUser);
      localStorage.setItem('dockskope-user', JSON.stringify(defaultUser));
    }
    setLoading(false);
  }, []);

  const login = (userData) => {
    setCurrentUser(userData);
    localStorage.setItem('dockskope-user', JSON.stringify(userData));

    // Log the login event
    logAccessEvent('Login', '/auth/login', 'success');

    // Update last login time in backend
    updateLastLogin(userData.id);
  };

  const updateLastLogin = async (userId) => {
    try {
      await fetch(
        `${config.API_BASE_URL}/users/update-last-login?id=${userId}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );
    } catch (error) {
      console.error('Error updating last login:', error);
    }
  };

  const logout = () => {
    // Log the logout event before clearing user
    if (currentUser) {
      logAccessEvent('Logout', '/auth/logout', 'success');
    }
    setCurrentUser(null);
    localStorage.removeItem('dockskope-user');
  };

  const logAccessEvent = async (action, resource, status = 'success') => {
    if (!currentUser) return;

    try {
      const logData = {
        user_id: currentUser.id,
        username: currentUser.email,
        action: action,
        resource: resource,
        ip_address: '127.0.0.1', // In a real app, this would come from the request
        user_agent: navigator.userAgent,
        status: status,
      };

      // Send to backend
      const response = await fetch(
        `${config.API_BASE_URL}/security/access/log`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(logData),
        }
      );

      if (!response.ok) {
        console.error('Failed to log access event:', response.statusText);
      }
    } catch (error) {
      console.error('Error logging access event:', error);
    }
  };

  const hasPermission = (permission) => {
    if (!currentUser) return false;
    return currentUser.permissions?.[permission] || false;
  };

  const hasRole = (role) => {
    if (!currentUser) return false;
    return currentUser.role === role;
  };

  const isAdmin = () => {
    return hasRole('admin');
  };

  const value = {
    currentUser,
    loading,
    login,
    logout,
    hasPermission,
    hasRole,
    isAdmin,
    logAccessEvent,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
