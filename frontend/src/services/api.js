import axios from 'axios';

const API_URL = 'http://localhost:8000/api';

export const fetchDatasetsAndAlgorithms = async () => {
  const response = await axios.get(`${API_URL}/datasets`);
  return response.data;
};

export const resampleData = async (dataset, algorithm, params) => {
  const response = await axios.post(`${API_URL}/resample`, {
    dataset,
    algorithm,
    params,
  });
  return response.data;
};
