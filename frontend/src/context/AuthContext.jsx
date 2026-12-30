import { createContext, useCallback, useContext, useState } from 'react';
import {
  getDemoSession,
  loginDemoUser,
  loginWithDemoAccount,
  logoutDemoUser,
  registerDemoUser
} from '../services/authService.js';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => getDemoSession()?.user || null);

  const login = useCallback(async (credentials) => {
    const session = await loginDemoUser(credentials);
    setUser(session.user);
    return session;
  }, []);

  const loginDemo = useCallback(() => {
    const session = loginWithDemoAccount();
    setUser(session.user);
    return session;
  }, []);

  const register = useCallback(async (payload) => {
    const session = await registerDemoUser(payload);
    setUser(session.user);
    return session;
  }, []);

  const logout = useCallback(() => {
    logoutDemoUser();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isDemo: true,
        initializing: false,
        login,
        loginDemo,
        register,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};
