import axios from 'axios'

// In dev, VITE_API_URL is empty and the Vite proxy forwards /api and /media to
// Django (see vite.config.js). In production (Vercel) set VITE_API_URL to the
// backend's public URL, e.g. https://araz-api.up.railway.app
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

const api = axios.create({ baseURL: `${API_BASE}/api` })

const ACCESS_KEY = 'araz_access'
const REFRESH_KEY = 'araz_refresh'

export const tokenStore = {
  get access() {
    return localStorage.getItem(ACCESS_KEY)
  },
  get refresh() {
    return localStorage.getItem(REFRESH_KEY)
  },
  set({ access, refresh }) {
    if (access) localStorage.setItem(ACCESS_KEY, access)
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh)
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY)
    localStorage.removeItem(REFRESH_KEY)
  },
}

// Attach the access token to every request.
api.interceptors.request.use((config) => {
  const token = tokenStore.access
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// On a 401, try one refresh, then replay the original request. If refresh
// fails, clear tokens and let the caller/route guard redirect to login.
let refreshing = null
api.interceptors.response.use(
  (res) => {
    // A same-origin misconfig (empty VITE_API_URL) plus the SPA catch-all
    // rewrite makes /api/* return index.html with a 200. That would otherwise
    // resolve here and let callers read `.results` off an HTML string, which
    // white-screens the app. Treat an HTML body as a failure so the caller's
    // .catch handler runs instead.
    const contentType = res.headers?.['content-type'] || ''
    if (typeof res.data === 'string' && contentType.includes('text/html')) {
      return Promise.reject(
        new Error('Expected JSON from the API but got HTML — is VITE_API_URL set correctly?'),
      )
    }
    return res
  },
  async (error) => {
    const original = error.config
    const status = error.response?.status
    if (status === 401 && !original._retry && tokenStore.refresh) {
      original._retry = true
      try {
        refreshing =
          refreshing ||
          axios.post(`${API_BASE}/api/auth/refresh/`, { refresh: tokenStore.refresh })
        const { data } = await refreshing
        refreshing = null
        tokenStore.set({ access: data.access, refresh: data.refresh })
        original.headers.Authorization = `Bearer ${data.access}`
        return api(original)
      } catch (e) {
        refreshing = null
        tokenStore.clear()
        return Promise.reject(e)
      }
    }
    return Promise.reject(error)
  },
)

export default api
