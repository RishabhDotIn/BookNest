import api from './api';

export const authService = {
  async register(name, email, password) {
    const response = await api.post('/auth/register', { name, email, password });
    return response.data;
  },

  async login(email, password) {
    const response = await api.post('/auth/login', { email, password });
    return response.data;
  },

  async getMe() {
    const response = await api.get('/auth/me');
    return response.data;
  },

  async getUsers(params = {}) {
    const response = await api.get('/auth/users', { params });
    return response.data;
  },

  async createUser(userData) {
    const response = await api.post('/auth/users', userData);
    return response.data;
  },

  async updateUserRole(id, role) {
    const response = await api.patch(`/auth/users/${id}/role`, { role });
    return response.data;
  },

  async updateUserStatus(id, isActive) {
    const response = await api.patch(`/auth/users/${id}/status`, { isActive });
    return response.data;
  },

  async deleteUser(id) {
    const response = await api.delete(`/auth/users/${id}`);
    return response.data;
  },
};
