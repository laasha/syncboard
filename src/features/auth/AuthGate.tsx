import React from 'react';
import { motion } from 'motion/react';
import { Loader2 } from 'lucide-react';
import { useAuth } from './useAuth';
import { LoginForm } from './LoginForm';

interface AuthGateProps {
  children: React.ReactNode;
}

/**
 * Route guard that enforces teacher authentication.
 * - Shows loading spinner while session is being checked
 * - Shows LoginForm when not authenticated
 * - Renders children (dashboard) when authenticated as teacher
 *
 * Students bypass this gate — they use anonymous auth via the student join flow.
 */
export function AuthGate({ children }: AuthGateProps) {
  const { loading, isTeacher } = useAuth();

  // Loading state — checking session
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center gap-4"
        >
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl shadow-lg shadow-indigo-500/25">
            <span className="text-2xl font-black text-white tracking-tighter">SB</span>
          </div>
          <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
          <p className="text-slate-400 text-sm">იტვირთება...</p>
        </motion.div>
      </div>
    );
  }

  // Not authenticated as teacher → show login
  if (!isTeacher) {
    return <LoginForm />;
  }

  // Authenticated teacher → render dashboard
  return <>{children}</>;
}
