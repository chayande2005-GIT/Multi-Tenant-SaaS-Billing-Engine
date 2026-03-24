import axios from 'axios';
import { User, Project, Task, ActivityEvent, Notification } from '../types';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401 && !error.config._retry) {
      error.config._retry = true;
      try {
        const refreshResponse = await api.post('/auth/refresh');
        const newToken = refreshResponse.data.accessToken;
        localStorage.setItem('accessToken', newToken);
        error.config.headers.Authorization = `Bearer ${newToken}`;
        return api(error.config);
      } catch (refreshError) {
        localStorage.removeItem('accessToken');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (email: string, password: string) => 
    api.post<{ accessToken: string; user: User }>('/auth/login', { email, password }),
  refresh: () => api.post<{ accessToken: string }>('/auth/refresh'),
};

export const projectAPI = {
  getProjects: () => api.get<Project[]>('/projects'),
  createProject: (data: { client_id: string }) => api.post<Project>('/projects', data),
  deleteProject: (id: string) => api.delete(`/projects/${id}`),
};

export const taskAPI = {
  getTasks: (params?: { status?: string; priority?: string; due_date?: string }) => 
    api.get<Task[]>('/tasks', { params }),
  createTask: (data: {
    project_id: string;
    assigned_to_id: string;
    title: string;
    description?: string;
    priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    due_date?: string;
  }) => api.post<Task>('/tasks', data),
  updateTask: (id: string, data: { status: string }) => api.put<Task>(`/tasks/${id}`, data),
};

export const activityAPI = {
  getActivity: () => api.get<ActivityEvent[]>('/activity'),
};

export const notificationAPI = {
  getNotifications: () => api.get<Notification[]>('/notifications'),
  markAsRead: (id: string) => api.patch(`/notifications/${id}/read`),
  markAllAsRead: () => api.patch('/notifications/mark-all-read'),
};

export default api;