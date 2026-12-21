import api from './api';

export const locationService = {
  async getComplaintLocations(params = {}) {
    const { data } = await api.get('/locations/complaints', { params });
    return data;
  },
  async getDivisionLocations() {
    const { data } = await api.get('/locations/divisions');
    return data;
  },
};
