import { createContext } from 'react'
import { authApi } from '@/api/auth'
import type { User } from '@/api/contracts'

export const sessionKey = ['session', 'current-user'] as const

export interface AuthContextValue {
  user: User | null
  isLoading: boolean
  signIn: (email: string, password: string) => Promise<User>
  registerSeeker: (data: Parameters<typeof authApi.registerSeeker>[0]) => Promise<User>
  registerRecruiter: (data: Parameters<typeof authApi.registerRecruiter>[0]) => Promise<User>
  signOut: () => Promise<void>
  refreshSession: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
