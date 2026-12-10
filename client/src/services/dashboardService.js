import api from '../api/client';

export const getDashboardStats = async (range) => {
  const { data } = await api.get('/dashboard/stats', {
    params: { range },
  });
  return data;
};

export const getOrdersOverTime = async (range) => {
  const { data } = await api.get('/dashboard/orders-over-time', {
    params: { range },
  });
  return data;
};

export const getTopMerchants = async (range, limit = 5) => {
  const { data } = await api.get('/dashboard/top-merchants', {
    params: { range, limit },
  });
  return data;
};

export const getOrderStatusBreakdown = async (range) => {
  const { data } = await api.get('/dashboard/status-breakdown', {
    params: { range },
  });
  return data;
};

export const getSalesByCity = async (range) => {
  const { data } = await api.get('/dashboard/sales-by-city', {
    params: { range },
  });
  return data;
};
