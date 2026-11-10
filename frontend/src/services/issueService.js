import api from './api';

export const issueService = {
  async issueBook(payload) {
    const response = await api.post('/issues', payload);
    return response.data;
  },

  async returnBook(id) {
    const response = await api.patch(`/issues/${id}/return`);
    return response.data;
  },

  async renewBook(id) {
    const response = await api.patch(`/issues/${id}/renew`);
    return response.data;
  },

  async payFine(id, payload = { paymentMethod: 'cash' }) {
    const response = await api.patch(`/issues/${id}/pay-fine`, payload);
    return response.data;
  },

  async getOverdueIssues() {
    const response = await api.get('/issues/overdue');
    return response.data;
  },

  async getIssues(params = {}) {
    const response = await api.get('/issues', { params });
    return response.data;
  },

  async getMyIssues() {
    const response = await api.get('/issues/my');
    return response.data;
  },

  async getCirculationStats() {
    const response = await api.get('/issues/stats');
    return response.data;
  },
};
