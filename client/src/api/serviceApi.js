import api from './client';

export const getServices = async (q = '') => {
  const params = q ? { q } : {};
  const { data } = await api.get('/services', { params });
  return data.data;
};

export const createService = async (payload) => {
  const { data } = await api.post('/services', payload);
  return data.data;
};

export const updateService = async (id, payload) => {
  const { data } = await api.put(`/services/${id}`, payload);
  return data.data;
};

export const deleteService = async (id) => {
  const { data } = await api.delete(`/services/${id}`);
  return data;
};
