import api from './api';

export const dashboardService = {
  async getCitizen() {
    const { data } = await api.get('/dashboard/citizen');
    return data;
  },
  async getOfficial() {
    const { data } = await api.get('/dashboard/official');
    return data;
  },
  async getAdmin() {
    const { data } = await api.get('/dashboard/admin');
    return data;
  },
  async getAnalyticsOverview() {
    const { data } = await api.get('/analytics/overview');
    return data;
  },
  async getAnalyticsCategories() {
    const { data } = await api.get('/analytics/categories');
    return data;
  },
  async getAnalyticsSla() {
    const { data } = await api.get('/analytics/sla');
    return data;
  },
  async getNotifications() {
    const { data } = await api.get('/notifications');
    return data;
  },
  async markNotificationRead(id) {
    const { data } = await api.patch(`/notifications/${id}/read`);
    return data;
  },
  async markAllNotificationsRead() {
    const { data } = await api.post('/notifications/read-all');
    return data;
  },
  // Admin endpoints
  async getUsers() {
    const { data } = await api.get('/admin/users');
    return data;
  },
  async createUser(payload) {
    const { data } = await api.post('/admin/users', payload);
    return data;
  },
  async updateUser(id, payload) {
    const { data } = await api.patch(`/admin/users/${id}`, payload);
    return data;
  },
  async getDivisions() {
    const { data } = await api.get('/admin/divisions');
    return data;
  },
  async createDivision(payload) {
    const { data } = await api.post('/admin/divisions', payload);
    return data;
  },
  async updateDivision(id, payload) {
    const { data } = await api.patch(`/admin/divisions/${id}`, payload);
    return data;
  },
  async getSettings() {
    const { data } = await api.get('/admin/settings');
    return data;
  },
  async upsertSetting(key, payload) {
    const { data } = await api.put(`/admin/settings/${encodeURIComponent(key)}`, payload);
    return data;
  },
};
