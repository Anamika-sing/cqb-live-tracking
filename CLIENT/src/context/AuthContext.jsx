import { createContext, useContext, useState } from 'react';
import { api } from '../api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('cqb_token'));
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('cqb_user'));
    } catch {
      return null;
    }
  });

  const login = async (username, password, role) => {
    const data = await api('/auth/login', { method: 'POST', body: { username, password, role } });
    localStorage.setItem('cqb_token', data.token);
    localStorage.setItem('cqb_user', JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('cqb_token');
    localStorage.removeItem('cqb_user');
    setToken(null);
    setUser(null);
  };

  return <AuthContext.Provider value={{ token, user, login, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);