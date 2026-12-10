import api from '../api/client';

export const downloadSettlementExcel = async (range) => {
  const response = await api.get('/reports/settlement', {
    params: { range },
    responseType: 'blob',
  });

  const url = window.URL.createObjectURL(response.data);
  const link = document.createElement('a');

  link.href = url;
  link.download = `settlement-report-${range}.xlsx`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  window.URL.revokeObjectURL(url);
};

export const downloadSettlementPDF = async (range) => {
  const response = await api.get('/reports/settlement/pdf', {
    params: { range },
    responseType: 'blob',
  });

  const url = window.URL.createObjectURL(response.data);
  const link = document.createElement('a');

  link.href = url;
  link.download = `settlement-report-${range}.pdf`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  window.URL.revokeObjectURL(url);
};
