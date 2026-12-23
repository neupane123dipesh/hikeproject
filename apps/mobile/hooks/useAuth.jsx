import { createContext, useContext, useEffect, useState } from 'react';
import { mobileApi, saveToken, clearToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    mobileApi
      .me()
      .then(({ user: current }) => {
        if (active) setUser(current);
      })
      .catch(() => clearToken())
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function login(email, password) {
    const result = await mobileApi.login({ email, password });
    await saveToken(result.token);
    setUser(result.user);
    return result.user;
  }

  async function register(name, email, password) {
    const result = await mobileApi.register({ name, email, password });
    await saveToken(result.token);
    setUser(result.user);
    return result.user;
  }

  async function logout() {
    await clearToken();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
