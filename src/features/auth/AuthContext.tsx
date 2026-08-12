import { createContext, useContext } from 'react';
import type { Session, User } from '@supabase/supabase-js';

export interface AuthState {
  /** Supabase session (null when not authenticated) */
  session: Session | null;
  /** Supabase user (null when not authenticated) */
  user: User | null;
  /** True while initial session check is in progress */
  loading: boolean;
  /** True if the user is authenticated with a non-anonymous account (teacher) */
  isTeacher: boolean;
  /** True if the user is authenticated anonymously (student) */
  isAnonymous: boolean;
  /** Sign in with email/password */
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  /** Sign up with email/password + optional metadata */
  signUp: (email: string, password: string, fullName?: string) => Promise<{ error: string | null }>;
  /** Sign in anonymously (for students joining via class code) */
  signInAnonymously: () => Promise<{ error: string | null }>;
  /** Sign out */
  signOut: () => Promise<void>;
}

const defaultState: AuthState = {
  session: null,
  user: null,
  loading: true,
  isTeacher: false,
  isAnonymous: false,
  signIn: async () => ({ error: 'AuthProvider not mounted' }),
  signUp: async () => ({ error: 'AuthProvider not mounted' }),
  signInAnonymously: async () => ({ error: 'AuthProvider not mounted' }),
  signOut: async () => {},
};

export const AuthContext = createContext<AuthState>(defaultState);

export const useAuthContext = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return ctx;
};
