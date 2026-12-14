import axios from 'axios';
import {
  clearAccessToken,
  getAccessToken,
  getAccessTokenFromResponse,
  setAccessToken,
} from './tokenManager.jsx';

const baseURL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD
    ? 'https://cleverpe-miniproject.onrender.com/api'
    : 'http://localhost:5000/api');
const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

const cookieClient = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

let refreshRequest = null;

export const refreshSession = () => {
  if (!refreshRequest) {
    refreshRequest = cookieClient
      .post('/auth/refresh')
      .then(({ data }) => {
        setAccessToken(getAccessTokenFromResponse(data));
        return data;
      })
      .finally(() => {
        refreshRequest = null;
      });
  }

  return refreshRequest;
};

const isAuthRequest = (url = '') =>
  /^\/?auth\/(login|refresh|logout|forgot-password|reset-password)(\/|$)/.test(
    String(url).split('?')[0]
  );

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const request = error.config;
    if (
      error.response?.status !== 401 ||
      !request ||
      request._retry ||
      isAuthRequest(request.url)
    ) {
      return Promise.reject(error);
    }

    request._retry = true;
    try {
      await refreshSession();
      request.headers.Authorization = `Bearer ${getAccessToken()}`;
      return api(request);
    } catch (refreshError) {
      clearAccessToken();
      window.dispatchEvent(new Event('auth:expired'));
      return Promise.reject(refreshError);
    }
  }
);

export default api;
