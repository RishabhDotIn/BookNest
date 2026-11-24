import axios from 'axios';

let rawBase = import.meta.env.VITE_API_BASE_URL || '/api';
let cleanBase = rawBase.replace(/\/+$/, '');
if (cleanBase.startsWith('http') && !cleanBase.endsWith('/api')) {
  cleanBase = `${cleanBase}/api`;
}

const api = axios.create({
  baseURL: cleanBase,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach JWT
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('booknest_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to format errors while preserving raw error attributes
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.error?.message ||
      error.response?.data?.message ||
      error.message ||
      'An unexpected error occurred';

    const customError = new Error(message);
    customError.status = error.response?.status || 500;
    customError.code = error.response?.data?.error?.code || 'NETWORK_ERROR';
    customError.message = message;
    customError.details = error.response?.data?.error?.details || [];
    customError.response = error.response;

    return Promise.reject(customError);
  }
);

export default api;
