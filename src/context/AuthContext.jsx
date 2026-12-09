import { createContext, useContext, useMemo, useState } from 'react';
import { getCurrentUser, signInDemo, signOutDemo, signUpDemo } from '../services/storeService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getCurrentUser());

  const signIn = async (creds) => {
    const session = await signInDemo(creds);
    setUser(session);
    return session;
  };

  const signUp = async (data) => {
    const session = await signUpDemo(data);
    setUser(session);
    return session;
  };

  const signOut = async () => {
    await signOutDemo();
    setUser(null);
  };

  const value = useMemo(() => ({ user, signIn, signUp, signOut }), [user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
