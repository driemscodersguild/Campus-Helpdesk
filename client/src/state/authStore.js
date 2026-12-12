import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import axiosInstance from '../api/axiosInstance';
import { ENDPOINTS } from '../api/endpoints';

export const useAuthStore = create(
  persist(
    (set) => ({
      user: null,
      token: null,
      loading: false,
      error: null,

      login: async (email, password) => {
        set({ loading: true, error: null });
        try {
          const res = await axiosInstance.post(ENDPOINTS.AUTH.LOGIN, { email, password });
          const { token, user } = res.data.data;
          set({ token, user, loading: false });
          return user;
        } catch (err) {
          const message =
            err.response?.data?.error?.message || 'Invalid email or password';
          set({ error: message, loading: false });
          throw new Error(message);
        }
      },

      setDemoSession: (user, token = 'demo-jwt-token') => {
        set({ user, token, error: null });
      },

      logout: () => {
        set({ user: null, token: null, error: null });
      },
    }),
    {
      name: 'helpdesk-auth',
    }
  )
);
