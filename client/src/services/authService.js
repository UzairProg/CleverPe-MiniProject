import api, { refreshSession } from '../api/client';
import {
  clearAccessToken,
  getAccessTokenFromResponse,
  setAccessToken,
} from '../api/tokenManager.jsx';

export const loginAdmin = async (credentials) => {
  const { data } = await api.post('/auth/login', credentials);
  setAccessToken(getAccessTokenFromResponse(data));
  return data;
};

export const refreshAccessToken = async () => {
  return refreshSession();
};

export const logoutAdmin = async () => {
  try {
    const { data } = await api.post('/auth/logout');
    return data;
  } finally {
    clearAccessToken();
  }
};

export const getCurrentAdmin = async () => {
  const { data } = await api.get('/auth/me');
  return data;
};

export const requestPasswordReset = async (email) => {
  const { data } = await api.post('/auth/forgot-password', { email });
  return data;
};

export const resetPassword = async (token, password) => {
  const { data } = await api.post('/auth/reset-password', { token, password });
  return data;
};
