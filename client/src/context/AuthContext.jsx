import { createContext, useContext, useEffect, useState } from 'react';
import { fetchCurrentUser, loginUser, registerUser } from '../api/authApi';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('deploytrack_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('deploytrack_token'));
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('deploytrack_token')));

  useEffect(() => {
    let active = true;
    const verifySession = async () => {
      if (!token) {
        if (active) setLoading(false);
        return;
      }
      try {
        const currentUser = await fetchCurrentUser();
        if (active) {
          setUser(currentUser);
          localStorage.setItem('deploytrack_user', JSON.stringify(currentUser));
        }
      } catch {
        if (active) {
          localStorage.removeItem('deploytrack_token');
          localStorage.removeItem('deploytrack_user');
          setToken(null);
          setUser(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    verifySession();
    return () => {
      active = false;
    };
  }, [token]);

  const persistAuth = (nextToken, nextUser) => {
    localStorage.setItem('deploytrack_token', nextToken);
    localStorage.setItem('deploytrack_user', JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  };

  const login = async (credentials) => {
    const data = await loginUser(credentials);
    persistAuth(data.token, data.user);
    return data.user;
  };

  const register = async (payload) => {
    const data = await registerUser(payload);
    persistAuth(data.token, data.user);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('deploytrack_token');
    localStorage.removeItem('deploytrack_user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(token && user),
        isAdmin: user?.role === 'admin',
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
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
};
