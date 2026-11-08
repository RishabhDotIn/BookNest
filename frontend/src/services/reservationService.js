import api from './api';

export const reservationService = {
  async createReservation(payload) {
    const response = await api.post('/reservations', payload);
    return response.data;
  },

  async cancelReservation(id) {
    const response = await api.delete(`/reservations/${id}`);
    return response.data;
  },

  async getMyReservations() {
    const response = await api.get('/reservations/my');
    return response.data;
  },

  async getBookReservations(bookId) {
    const response = await api.get(`/reservations/book/${bookId}`);
    return response.data;
  },

  async getAllReservations(params = {}) {
    const response = await api.get('/reservations', { params });
    return response.data;
  },
};
