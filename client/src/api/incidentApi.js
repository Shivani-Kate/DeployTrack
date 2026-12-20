import api from './client';

export const getIncidents = async (params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
  );
  const { data } = await api.get('/incidents', { params: cleanParams });
  return data.data;
};

export const getIncidentById = async (id) => {
  const { data } = await api.get(`/incidents/${id}`);
  return data.data;
};

export const createIncident = async (payload) => {
  const { data } = await api.post('/incidents', payload);
  return data.data;
};

export const updateIncident = async (id, payload) => {
  const { data } = await api.patch(`/incidents/${id}`, payload);
  return data.data;
};

export const addIncidentUpdate = async (id, payload) => {
  const { data } = await api.post(`/incidents/${id}/updates`, payload);
  return data.data;
};

export const deleteIncident = async (id) => {
  const { data } = await api.delete(`/incidents/${id}`);
  return data;
};
