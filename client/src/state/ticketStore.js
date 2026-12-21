import { create } from 'zustand';
import axiosInstance from '../api/axiosInstance';
import { ENDPOINTS } from '../api/endpoints';

export const useTicketStore = create((set) => ({
  tickets: [],
  categories: [],
  loading: false,
  error: null,

  fetchCategories: async () => {
    try {
      const res = await axiosInstance.get(ENDPOINTS.CATEGORIES);
      set({ categories: res.data.data || [] });
    } catch {
      // fallback to default categories in UI if offline
    }
  },

  fetchMyTickets: async () => {
    set({ loading: true, error: null });
    try {
      const res = await axiosInstance.get(ENDPOINTS.TICKETS.BASE);
      set({ tickets: res.data.data || [], loading: false });
    } catch (err) {
      set({ error: err.response?.data?.error?.message || 'Failed to load tickets', loading: false });
    }
  },

  createTicket: async (formData) => {
    set({ loading: true, error: null });
    try {
      const res = await axiosInstance.post(ENDPOINTS.TICKETS.BASE, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      set({ loading: false });
      return res.data.data;
    } catch (err) {
      const message = err.response?.data?.error?.message || 'Could not submit ticket';
      set({ error: message, loading: false });
      throw new Error(message);
    }
  },
}));
