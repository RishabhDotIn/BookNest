import api from './api';

export const bookService = {
  async getBooks(params = {}) {
    const response = await api.get('/books', { params });
    return response.data;
  },

  async getStats() {
    const response = await api.get('/books/stats');
    return response.data;
  },

  async getFeaturedBooks() {
    const response = await api.get('/books/featured');
    return response.data;
  },

  async getBookById(id) {
    const response = await api.get(`/books/${id}`);
    return response.data;
  },

  async createBook(bookData) {
    const response = await api.post('/books', bookData);
    return response.data;
  },

  async updateBook(id, bookData) {
    const response = await api.put(`/books/${id}`, bookData);
    return response.data;
  },

  async deleteBook(id) {
    const response = await api.delete(`/books/${id}`);
    return response.data;
  },

  async lookupBookByIsbn(isbn) {
    const response = await api.get(`/books/lookup-isbn/${isbn}`);
    return response.data;
  },

  async getRecommendations(params = {}) {
    const response = await api.get('/books/recommendations', { params });
    return response.data;
  },

  async uploadCover(file) {
    const formData = new FormData();
    formData.append('cover', file);
    const response = await api.post('/upload/cover', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },
};

