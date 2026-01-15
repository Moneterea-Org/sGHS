// lib/stores/auth-store.ts
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { User } from "@/lib/api/auth";

interface AuthState {
  user: User | null;
  isLoading: boolean;
  error: string | null;
  mfaTempToken: string | null;
  setUser: (user: User | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setMfaTempToken: (token: string | null) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isLoading: false,
      error: null,
      mfaTempToken: null,

      setUser: (user) => set({ user, error: null }),
      setLoading: (isLoading) => set({ isLoading }),
      setError: (error) => set({ error }),
      setMfaTempToken: (mfaTempToken) => set({ mfaTempToken }),
      clearAuth: () => set({ user: null, error: null, mfaTempToken: null }),
    }),
    {
      name: "auth-storage",
      partialize: (state) => ({
        // Only persist user, not loading/error states
        user: state.user,
      }),
    }
  )
);