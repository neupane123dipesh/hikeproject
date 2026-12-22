import { createContext, useContext, useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { mobileApi, saveToken, clearToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    mobileApi.me().then(({ user }) => setUser(user)).catch(() => clearToken()).finally(() => setLoading(false));
  }, []);

  async function login(email, password) { const result = await mobileApi.login({ email, password }); await saveToken(result.token); setUser(result.user); }
  async function register(name, email, password) { const result = await mobileApi.register({ name, email, password }); await saveToken(result.token); setUser(result.user); }
  async function logout() { await clearToken(); setUser(null); }

  return <AuthContext.Provider value={{ user, loading, login, register, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() { return useContext(AuthContext); }
