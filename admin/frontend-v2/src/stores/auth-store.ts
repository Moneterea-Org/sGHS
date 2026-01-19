import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { StaffUser } from "@/lib/api/auth";

interface AuthState {
  user: StaffUser | null;
  isLoading: boolean;
  error: string | null;
  mfaTempToken: string | null;
  setUser: (user: StaffUser | null) => void;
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
      name: "admin-auth-storage",
      partialize: (state) => ({
        user: state.user,
      }),
    }
  )
);
