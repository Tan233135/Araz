import { createContext, useContext, useEffect, useState } from 'react'
import api, { tokenStore } from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // On mount, if we have a token, hydrate the user from /me.
  useEffect(() => {
    let active = true
    async function bootstrap() {
      if (!tokenStore.access) {
        setLoading(false)
        return
      }
      try {
        const { data } = await api.get('/auth/me/')
        if (active) setUser(data)
      } catch {
        tokenStore.clear()
      } finally {
        if (active) setLoading(false)
      }
    }
    bootstrap()
    return () => {
      active = false
    }
  }, [])

  async function login(email, password) {
    const { data } = await api.post('/auth/login/', { email, password })
    tokenStore.set({ access: data.access, refresh: data.refresh })
    setUser(data.user)
    return data.user
  }

  async function register(payload) {
    await api.post('/auth/register/', payload)
    // Auto-login after signup for a smoother flow.
    return login(payload.email, payload.password)
  }

  function logout() {
    tokenStore.clear()
    setUser(null)
  }

  const value = { user, loading, login, register, logout, setUser }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
