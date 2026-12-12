import { create } from 'zustand'

interface AuthState {
  token: string | null
  email: string | null
  setAuth: (token: string, email: string) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>(() => ({
  token: localStorage.getItem('monitor_token'),
  email: localStorage.getItem('monitor_email'),
  setAuth: (token: string, email: string) => {
    localStorage.setItem('monitor_token', token)
    localStorage.setItem('monitor_email', email)
    useAuthStore.setState({ token, email })
  },
  logout: () => {
    localStorage.removeItem('monitor_token')
    localStorage.removeItem('monitor_email')
    localStorage.removeItem('monitor_guest')
    useAuthStore.setState({ token: null, email: null })
  },
}))
