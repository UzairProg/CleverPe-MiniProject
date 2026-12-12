import api from '../api/client';

// Proposed endpoints: confirm with the backend team.
export const getNotifications = async () => (await api.get('/notifications')).data;
export const markAsRead = (id) => api.patch(`/notifications/${id}/read`);
export const markAllAsRead = () => api.patch('/notifications/read-all');
