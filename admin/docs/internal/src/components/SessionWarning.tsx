'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

const SESSION_DURATION = 30 * 60 * 1000; // 30 minutes
const WARNING_THRESHOLD = 2 * 60 * 1000; // 2 minutes

export function SessionWarning() {
  const router = useRouter();
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    const checkSession = () => {
      const sessionTime = document.cookie
        .split('; ')
        .find(row => row.startsWith('sghs_session_time='))
        ?.split('=')[1];

      if (!sessionTime) {
        setTimeRemaining(null);
        setShowModal(false);
        return;
      }

      const elapsed = Date.now() - parseInt(sessionTime);
      const remaining = SESSION_DURATION - elapsed;

      setTimeRemaining(remaining);

      // Show warning when 2 minutes or less remains
      if (remaining > 0 && remaining <= WARNING_THRESHOLD) {
        setShowModal(true);
      }
    };

    checkSession();
    const interval = setInterval(checkSession, 1000);

    return () => clearInterval(interval);
  }, []);

  const extendSession = async () => {
    try {
      // Reset session time cookie on client side
      const now = Date.now().toString();
      document.cookie = `sghs_session_time=${now}; path=/; max-age=${SESSION_DURATION / 1000}; SameSite=Lax`;
      
      // Verify the API is accessible (this refreshes the cookie on server side too)
      const response = await fetch('/api/internal-auth', {
        method: 'GET',
        credentials: 'include',
      });

      if (response.ok) {
        setShowModal(false);
      }
    } catch (error) {
      console.error('Failed to extend session:', error);
    }
  };

  const logOut = () => {
    document.cookie = 'sghs_internal_access=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC';
    document.cookie = 'sghs_session_time=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC';
    router.push('/internal-auth?expired=true');
    router.refresh();
  };

  const formatTime = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  if (!showModal || !timeRemaining) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-zinc-900 rounded-lg shadow-xl max-w-md w-full p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex-shrink-0 w-12 h-12 flex items-center justify-center rounded-full bg-yellow-100 dark:bg-yellow-900/30">
            <svg
              className="w-6 h-6 text-yellow-600 dark:text-yellow-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">
              Session Expiring Soon
            </h3>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Your session will expire in:
            </p>
          </div>
        </div>

        <div className="text-center py-4">
          <div className="text-4xl font-mono font-bold text-yellow-600 dark:text-yellow-400">
            {formatTime(timeRemaining)}
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={extendSession}
            className="flex-1 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium transition-colors"
          >
            Continue Session
          </button>
          <button
            onClick={logOut}
            className="flex-1 px-4 py-2 bg-zinc-200 hover:bg-zinc-300 dark:bg-zinc-700 dark:hover:bg-zinc-600 text-zinc-900 dark:text-white rounded-lg font-medium transition-colors"
          >
            Sign Out
          </button>
        </div>

        <p className="text-xs text-center text-zinc-500 dark:text-zinc-400">
          Click "Continue Session" to extend for another 30 minutes
        </p>
      </div>
    </div>
  );
}

