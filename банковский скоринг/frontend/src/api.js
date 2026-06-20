import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/api`
  : '/api'

const api = axios.create({ baseURL: BASE_URL, timeout: 60000 })

export const scoring = {
  predict: (data)              => api.post('/scoring/predict', data),
  applications: (limit, offset) => api.get('/scoring/applications', { params: { limit, offset } }),
  application: (id)            => api.get(`/scoring/applications/${id}`),
}

export const training = {
  train:   (file, modelType) => {
    const form = new FormData()
    form.append('file', file)
    form.append('model_type', modelType)
    return api.post('/training/train', form, { headers: { 'Content-Type': 'multipart/form-data' } })
  },
  models:  ()                  => api.get('/training/models'),
  active:  ()                  => api.get('/training/active'),
  activate:(version, modelType)=> api.post(`/training/models/${version}/activate?model_type=${modelType}`),
}

export const history = {
  dashboard: () => api.get('/history/dashboard'),
}

export default api
