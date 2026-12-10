import api from '../api/client';

export const getMerchants = async (params = {}) => {
  const { data } = await api.get('/merchants', { params });
  return data;
};

export const createMerchant = async (merchantData) => {
  const { data } = await api.post('/merchants', merchantData);
  return data;
};

export const updateMerchant = async (id, merchantData) => {
  const { data } = await api.patch(`/merchants/${id}`, merchantData);
  return data;
};

export const deleteMerchant = async (id) => {
  const { data } = await api.delete(`/merchants/${id}`);
  return data;
};

export const exportMerchants = async (params = {}) => {
  const response = await api.get('/merchants/export', {
    params,
    responseType: 'blob',
  });

  const url = window.URL.createObjectURL(response.data);
  const link = document.createElement('a');

  link.href = url;
  link.download = 'merchants.csv';

  document.body.appendChild(link);
  link.click();
  link.remove();

  window.URL.revokeObjectURL(url);
};
