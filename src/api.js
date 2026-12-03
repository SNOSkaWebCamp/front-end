import axios from 'axios';

const TOKEN_KEY = 'equipment-rental-token';
export const MAIL_REQUEST_TIMEOUT_MS = 30000;

export function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '',
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token && !config.skipAuth) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

export function apiError(error, fallback) {
  const data = error.response?.data;
  const message = data?.message || data?.detail;
  return typeof message === 'string' && !/^no message available$/i.test(message)
    ? message
    : fallback;
}

export default api;
