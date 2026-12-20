import api from './client';

export const getDeployments = async (params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
  );
  const { data } = await api.get('/deployments', { params: cleanParams });
  return data.data;
};

export const createDeployment = async (payload) => {
  const { data } = await api.post('/deployments', payload);
  return data.data;
};

export const updateDeploymentStatus = async (id, payload) => {
  const { data } = await api.patch(`/deployments/${id}/status`, payload);
  return data.data;
};

export const deleteDeployment = async (id) => {
  const { data } = await api.delete(`/deployments/${id}`);
  return data;
};
