import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('cl_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Global error handler – redirect to login on 401
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('cl_token');
      localStorage.removeItem('cl_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// ─── Auth ────────────────────────────────────────────────────────────────────
export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
  updateProfile: (data) => api.patch('/auth/me', data),
};

// ─── Resumes ─────────────────────────────────────────────────────────────────
export const resumeApi = {
  upload: (formData) => api.post('/resumes', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  list: () => api.get('/resumes'),
  getById: (id) => api.get(`/resumes/${id}`),
  delete: (id) => api.delete(`/resumes/${id}`),
  getAnalysis: (id) => api.get(`/resumes/${id}/analysis`),
  reanalyse: (id) => api.post(`/resumes/${id}/reanalyse`),
};

// ─── Jobs ─────────────────────────────────────────────────────────────────────
export const jobApi = {
  list: (params) => api.get('/jobs', { params }),
  getById: (id) => api.get(`/jobs/${id}`),
  create: (data) => api.post('/jobs', data),
  update: (id, data) => api.patch(`/jobs/${id}`, data),
  delete: (id) => api.delete(`/jobs/${id}`),
};

// ─── Matches ──────────────────────────────────────────────────────────────────
export const matchApi = {
  getForResume: (resumeId, params) => api.get(`/matches/${resumeId}`, { params }),
};

// ─── Roadmap ──────────────────────────────────────────────────────────────────
export const roadmapApi = {
  get: (resumeId) => api.get(`/roadmap/${resumeId}`),
  toggleSkill: (resumeId, skillId) => api.patch(`/roadmap/${resumeId}/skills/${skillId}/toggle`),
};

// ─── Documents ───────────────────────────────────────────────────────────────
export const documentApi = {
  generateCoverLetter: (data) => api.post('/documents/cover-letter', data),
  generateLinkedIn: (data) => api.post('/documents/linkedin-summary', data),
  list: () => api.get('/documents'),
  getById: (id) => api.get(`/documents/${id}`),
};

// ─── Interviews ───────────────────────────────────────────────────────────────
export const interviewApi = {
  startSession: (data) => api.post('/interviews/sessions', data),
  listSessions: () => api.get('/interviews/sessions'),
  getSession: (id) => api.get(`/interviews/sessions/${id}`),
  submitAnswer: (sessionId, data) => api.post(`/interviews/sessions/${sessionId}/answers`, data),
  completeSession: (sessionId) => api.post(`/interviews/sessions/${sessionId}/complete`),
};

// ─── Applications ─────────────────────────────────────────────────────────────
export const applicationApi = {
  kanban: () => api.get('/applications/kanban'),
  add: (data) => api.post('/applications', data),
  update: (id, data) => api.patch(`/applications/${id}`, data),
  delete: (id) => api.delete(`/applications/${id}`),
};

// ─── Officer ─────────────────────────────────────────────────────────────────
export const officerApi = {
  dashboard: () => api.get('/officer/dashboard'),
  analytics: () => api.get('/officer/analytics'),
  notReady: (params) => api.get('/officer/students/not-ready', { params }),
  studentDetail: (id) => api.get(`/officer/students/${id}`),
  exportCsv: () => api.get('/officer/export/csv', { responseType: 'blob' }),
};

export default api;
