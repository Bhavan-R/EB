import api from './api';

export const complaintService = {
  async getOptions() {
    const { data } = await api.get('/complaints/meta/options');
    return data;
  },
  async create(payload) {
    const { data } = await api.post('/complaints', payload);
    return data;
  },
  async list(params = {}) {
    const { data } = await api.get('/complaints', { params });
    return data;
  },
  async getById(id) {
    const { data } = await api.get(`/complaints/${id}`);
    return data;
  },
  async trackByReference(ref) {
    const { data } = await api.get(`/complaints/track/${encodeURIComponent(ref.trim())}`);
    return data;
  },
  async uploadAttachment(complaintId, fileType, file, analyze = true) {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await api.post(
      `/complaints/${complaintId}/attachments?file_type=${fileType}&analyze=${analyze}`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return data;
  },
  async updateStatus(id, payload) {
    const { data } = await api.patch(`/complaints/${id}/status`, payload);
    return data;
  },
  async assign(id, payload) {
    const { data } = await api.post(`/complaints/${id}/assign`, payload);
    return data;
  },
  async addRemark(id, payload) {
    const { data } = await api.post(`/complaints/${id}/remarks`, payload);
    return data;
  },
  async reviewDuplicate(id, payload) {
    const { data } = await api.patch(`/complaints/${id}/duplicate`, payload);
    return data;
  },
};
