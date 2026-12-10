import api from '../api/client';

export const getCustomers = async (params = {}) => {
  const { data } = await api.get('/customers', { params });
  return data;
};

export const getCustomerOrders = async (id) => {
  const { data } = await api.get(`/customers/${id}/orders`);
  return data;
};

export const updateCustomer = async (id, customerData) => {
  const { data } = await api.patch(`/customers/${id}`, customerData);
  return data;
};

export const deleteCustomer = async (id) => {
  const { data } = await api.delete(`/customers/${id}`);
  return data;
};

export const exportCustomers = async (params = {}) => {
  const response = await api.get('/customers/export', {
    params,
    responseType: 'blob',
  });

  const url = window.URL.createObjectURL(response.data);
  const link = document.createElement('a');

  link.href = url;
  link.download = 'customers.csv';

  document.body.appendChild(link);
  link.click();
  link.remove();

  window.URL.revokeObjectURL(url);
};
