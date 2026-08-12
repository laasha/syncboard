import { useAuthContext } from './AuthContext';

/**
 * Convenience re-export of the auth context hook.
 * Usage: const { user, isTeacher, signIn, signOut } = useAuth();
 */
export const useAuth = useAuthContext;
