import { create } from 'zustand'

interface AuthState {
  token: string | null
  email: string | null
  isGuest: boolean
  setAuth: (token: string, email: string, isGuest?: boolean) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>(() => ({
  token: localStorage.getItem('monitor_token'),
  email: localStorage.getItem('monitor_email'),
  isGuest: localStorage.getItem('monitor_guest') === 'true',
  setAuth: (token: string, email: string, isGuest = false) => {
    localStorage.setItem('monitor_token', token)
    localStorage.setItem('monitor_email', email)
    localStorage.setItem('monitor_guest', String(isGuest))
    useAuthStore.setState({ token, email, isGuest })
  },
  logout: () => {
    localStorage.removeItem('monitor_token')
    localStorage.removeItem('monitor_email')
    localStorage.removeItem('monitor_guest')
    useAuthStore.setState({ token: null, email: null, isGuest: false })
  },
}))
