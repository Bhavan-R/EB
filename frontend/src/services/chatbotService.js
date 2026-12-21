import api from './api';

export const chatbotService = {
  async getStatus() {
    const { data } = await api.get('/chatbot/status');
    return data;
  },
  async sendMessage(message, history = [], language = 'en') {
    const { data } = await api.post('/chatbot/message', { message, history, language });
    return data;
  },
};
