import api from './api';

export const aiService = {
  async getStatus() {
    const { data } = await api.get('/ai/status');
    return data;
  },
  async analyzeComplaint(payload) {
    const { data } = await api.post('/ai/analyze-complaint', payload);
    return data;
  },
  async analyzeImage(file, contextNote = '') {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('context_note', contextNote);
    const { data } = await api.post('/ai/analyze-image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
  async analyzeAudio(file, languageHint = 'auto') {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('language_hint', languageHint);
    const { data } = await api.post('/ai/analyze-audio', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
};
