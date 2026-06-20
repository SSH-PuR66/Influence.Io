import axios, { AxiosInstance, AxiosError } from 'axios';
import type { User, Post } from '../types';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api: AxiosInstance = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data: { email: string; password: string; username?: string; full_name?: string }) =>
    api.post('/auth/register', data),
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data: Partial<User>) => api.patch('/auth/profile', data),
  changePassword: (data: { current_password: string; new_password: string }) =>
    api.patch('/auth/password', data),
  forgotPassword: (data: { email: string }) => api.post('/auth/forgot-password', data),
  resetPassword: (data: { token: string; new_password: string }) =>
    api.post('/auth/reset-password', data),
  verifyEmail: (data: { token: string }) => api.post('/auth/verify-email', data),
  deleteAccount: () => api.delete('/auth/account'),
};

export const postAPI = {
  create: (data: Partial<Post>) => api.post('/posts', data),
  getAll: (params?: { status?: string; page?: number; limit?: number }) =>
    api.get('/posts', { params }),
  getById: (id: number) => api.get(`/posts/${id}`),
  update: (id: number, data: Partial<Post>) => api.patch(`/posts/${id}`, data),
  delete: (id: number) => api.delete(`/posts/${id}`),
  getStats: () => api.get('/posts/stats'),
  generateAI: (data: { topic: string; tone?: string }) =>
    api.post('/ai/generate', data),
  generateHooks: (data: { topic: string }) =>
    api.post('/ai/hooks', data),
  improveContent: (data: { content: string }) =>
    api.post('/ai/improve', data),
  analyzeSentiment: (data: { content: string }) =>
    api.post('/ai/analyze', data),
};

export const subAPI = {
  getPlans: () => api.get('/subscriptions/plans'),
  create: (planKey: string) => api.post('/subscriptions/create', { planKey }),
  getCurrent: () => api.get('/subscriptions'),
  createPortal: () => api.post('/subscriptions/portal'),
  cancel: () => api.post('/subscriptions/cancel'),
  getHistory: () => api.get('/subscriptions/history'),
};

export const notificationAPI = {
  getAll: (params?: { page?: number; unread_only?: boolean }) =>
    api.get('/notifications', { params }),
  markRead: (id: number) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/read-all'),
  delete: (id: number) => api.delete(`/notifications/${id}`),
};

export const analyticsAPI = {
  getDashboard: () => api.get('/analytics/dashboard'),
  getEngagement: (days?: number) => api.get('/analytics/engagement', { params: { days } }),
  getTopPosts: (limit?: number) => api.get('/analytics/top-posts', { params: { limit } }),
  getPlatforms: () => api.get('/analytics/platforms'),
  exportData: (format?: string) => api.get('/analytics/export', { params: { format }, responseType: format === 'csv' ? 'blob' : 'json' }),
};

export const adminAPI = {
  getStats: () => api.get('/admin/stats'),
  getUsers: (params?: { page?: number; search?: string; tier?: string }) =>
    api.get('/admin/users', { params }),
  getUser: (id: number) => api.get(`/admin/users/${id}`),
  updateUserRole: (id: number, role: string) =>
    api.patch(`/admin/users/${id}/role`, { role }),
  toggleUserActive: (id: number) => api.patch(`/admin/users/${id}/toggle-active`),
  getAuditLogs: (params?: { page?: number; user_id?: number; action?: string }) =>
    api.get('/admin/audit-logs', { params }),
};

export default api;