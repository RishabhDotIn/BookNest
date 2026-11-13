import api from './api';

export const reportService = {
  async getPopularBooks(params = {}) {
    const response = await api.get('/reports/popular', { params });
    return response.data;
  },

  async getCirculationMetrics() {
    const response = await api.get('/reports/circulation');
    return response.data;
  },

  async getOverdueReport() {
    const response = await api.get('/reports/overdue');
    return response.data;
  },
};
