const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

async function request(endpoint, options = {}) {
  const token = localStorage.getItem('lms_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401 && !endpoint.includes('/auth/login')) {
      localStorage.removeItem('lms_token');
      localStorage.removeItem('lms_user');
    }
    const err = new Error(data.message || `Request failed with status ${response.status}`);
    err.status = response.status;
    throw err;
  }

  return data;
}

export const authApi = {
  login: (credentials) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    }),
  register: (payload) =>
    request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getMe: () => request('/auth/me'),
  updateMe: (payload) =>
    request('/auth/me', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
};

export const leadsApi = {
  getScoringConfig: () => request('/leads/scoring-config'),
  getAll: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '' && value !== 'all') {
        query.set(key, value);
      }
    });
    const qs = query.toString();
    return request(`/leads${qs ? `?${qs}` : ''}`);
  },
  getById: (id) => request(`/leads/${id}`),
  create: (payload) =>
    request('/leads', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (id, payload) =>
    request(`/leads/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  remove: (id) =>
    request(`/leads/${id}`, {
      method: 'DELETE',
    }),
  assign: (id, assignedTo) =>
    request(`/leads/${id}/assign`, {
      method: 'PATCH',
      body: JSON.stringify({ assignedTo }),
    }),
  updateStatus: (id, payload) =>
    request(`/leads/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  recalculateScore: (id, payload = {}) =>
    request(`/leads/${id}/score`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  addNote: (id, text) =>
    request(`/leads/${id}/notes`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    }),
};

export const analyticsApi = {
  getDashboard: () => request('/analytics/dashboard'),
};

export const usersApi = {
  getTeam: () => request('/users/team'),
  getAll: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '' && value !== 'all') {
        query.set(key, value);
      }
    });
    const qs = query.toString();
    return request(`/users${qs ? `?${qs}` : ''}`);
  },
  create: (payload) =>
    request('/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (id, payload) =>
    request(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  remove: (id) =>
    request(`/users/${id}`, {
      method: 'DELETE',
    }),
};
