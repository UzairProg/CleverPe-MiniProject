import api from '../api/client';

// Proposed endpoint: confirm the path and response with the backend team.
export const getSettlements = async (params) => {
  const { data } = await api.get('/reports/settlements', { params });
  return data;
};

const download = async (url, filename, params) => {
  const response = await api.get(url, { params, responseType: 'blob' });
  const href = window.URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = href;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(href);
};

export const downloadSettlementExcel = (range, dates = {}) =>
  download('/reports/settlement', `settlement-report-${range}.xlsx`, { range, ...dates });

export const downloadSettlementPDF = (range, dates = {}) =>
  download('/reports/settlement/pdf', `settlement-report-${range}.pdf`, { range, ...dates });
