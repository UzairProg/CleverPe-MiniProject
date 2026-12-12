import api from '../api/client';

// Proposed endpoints: confirm paths and field names with the backend team.
export const changePassword = (currentPassword, newPassword) =>
  api.patch('/settings/password', { currentPassword, newPassword });

export const updateProfile = async (profile) => (await api.patch('/settings/profile', profile)).data;

export const getPreferences = async () => (await api.get('/settings/notifications')).data;

export const savePreferences = (preferences) => api.put('/settings/notifications', preferences);
