import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL || 'https://whisperbox.koyeb.app'

const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('wb_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('wb_token')
      localStorage.removeItem('wb_user')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default api

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authAPI = {
  /**
   * POST /auth/register
   * Required fields per API docs:
   *   username, display_name, password,
   *   public_key, wrapped_private_key, pbkdf2_salt
   *
   * Returns: { access_token, refresh_token, token_type, expires_in, user }
   */
  register: (username, displayName, password, publicKey, wrappedPrivateKey, pbkdf2Salt) =>
    api.post('/auth/register', {
      username,
      display_name: displayName,
      password,
      public_key: publicKey,
      wrapped_private_key: wrappedPrivateKey,
      pbkdf2_salt: pbkdf2Salt,
    }),

  /**
   * POST /auth/login
   * Returns: { access_token, refresh_token, token_type, expires_in, user }
   */
  login: (username, password) => api.post('/auth/login', { username, password }),

  /** GET /auth/me */
  me: () => api.get('/auth/me'),

  /** POST /auth/refresh */
  refresh: (refreshToken) => api.post('/auth/refresh', { refresh_token: refreshToken }),
}

// ─── Users ────────────────────────────────────────────────────────────────────
export const usersAPI = {
  search: (query) => api.get('/users/search', { params: { q: query } }),
  getPublicKey: (userId) => api.get(`/users/${userId}/public-key`),
  getAll: () => api.get('/users'),
  me: () => api.get('/users/me'),
}

// ─── Messages ─────────────────────────────────────────────────────────────────
export const messagesAPI = {
  send: (recipientId, encryptedPayload) =>
    api.post('/messages', {
      recipient_id: recipientId,
      encrypted_key: encryptedPayload.encryptedKey,
      iv: encryptedPayload.iv,
      ciphertext: encryptedPayload.ciphertext,
    }),
  getConversation: (userId) => api.get(`/messages/${userId}`),
  getConversations: () => api.get('/messages/conversations'),
}
