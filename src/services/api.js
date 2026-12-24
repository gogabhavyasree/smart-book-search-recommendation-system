const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8001/api';
const TOKEN_STORAGE_KEY = 'sbs_auth_token';

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

async function request(path, options = {}) {
  const token = getAuthToken();
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return null;
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message = data?.detail || `Request failed (${response.status})`;
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }
  return data;
}

export const api = {
  health: () => request('/health'),

  // Auth & Profile
  login: (payload) => request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  logoutAllDevices: () => request('/auth/logout-all', { method: 'POST' }),
  changePassword: (payload) =>
    request('/auth/change-password', { method: 'POST', body: JSON.stringify(payload) }),
  getActiveSessions: () => request('/auth/sessions'),
  register: (payload) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  resetPassword: (payload) =>
    request('/auth/reset-password', { method: 'POST', body: JSON.stringify(payload) }),
  getMe: () => request('/auth/me'),
  updateProfile: (payload) =>
    request('/users/profile', { method: 'PUT', body: JSON.stringify(payload) }),
  uploadProfilePhoto: (fileOrBlob, filename = 'profile.png') => {
    const formData = new FormData();
    formData.append('file', fileOrBlob, filename);
    return request('/users/profile/photo', { method: 'POST', body: formData });
  },
  removeProfilePhoto: () => request('/users/profile/photo', { method: 'DELETE' }),

  // Books & Search
  listBooks: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'All' && v !== 'all') {
        qs.set(k, String(v));
      }
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/books${suffix}`);
  },
  getBook: (bookId) => request(`/books/${encodeURIComponent(bookId)}`),
  getBookAvailability: (bookId) => request(`/books/${encodeURIComponent(bookId)}/availability`),
  recordBookView: (bookId) =>
    request(`/books/${encodeURIComponent(bookId)}/view`, { method: 'POST' }),

  // Shelf Finder
  findShelf: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v) qs.set(k, String(v));
    });
    return request(`/shelf-finder?${qs.toString()}`);
  },

  // Recommendations
  getRecommendations: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        qs.set(k, String(v));
      }
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/recommendations${suffix}`);
  },
  getSimilarBooks: (bookId, limit = 4) =>
    request(`/books/${encodeURIComponent(bookId)}/similar?limit=${limit}`),

  // Reading List
  getReadingList: () => request('/reading-list'),
  addToReadingList: (bookId, status = 'Want to Read') =>
    request('/reading-list', {
      method: 'POST',
      body: JSON.stringify({ bookId, status }),
    }),
  updateReadingStatus: (bookId, status) =>
    request(`/reading-list/${encodeURIComponent(bookId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  removeFromReadingList: (bookId) =>
    request(`/reading-list/${encodeURIComponent(bookId)}`, {
      method: 'DELETE',
    }),

  // Dashboard & Live Users
  getDashboardStats: () => request('/dashboard/stats'),
  getLiveUsers: () => request('/live-users'),

  // AI Library Assistant (Phase 2 Gemini LLM)
  sendChatMessage: (message, conversationId = null) =>
    request('/chat', {
      method: 'POST',
      body: JSON.stringify({
        message,
        conversation_id: conversationId || undefined,
      }),
    }),
  getChatHistory: (conversationId = null) => {
    const suffix = conversationId
      ? `?conversation_id=${encodeURIComponent(conversationId)}`
      : '';
    return request(`/chat/history${suffix}`);
  },
  clearChatHistory: (conversationId = null) => {
    const suffix = conversationId
      ? `?conversation_id=${encodeURIComponent(conversationId)}`
      : '';
    return request(`/chat/history${suffix}`, { method: 'DELETE' });
  },
};
