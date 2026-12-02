import { useCallback, useMemo, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { authApi } from '@/api/auth'
import { AuthContext, sessionKey } from './authContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const session = useQuery({ queryKey: sessionKey, queryFn: authApi.me, retry: false })

  const signIn = useCallback(async (email: string, password: string) => {
    const response = await authApi.login(email, password)
    queryClient.setQueryData(sessionKey, response.user)
    return response.user
  }, [queryClient])

  const registerSeeker = useCallback((data: Parameters<typeof authApi.registerSeeker>[0]) => authApi.registerSeeker(data), [])
  const registerRecruiter = useCallback((data: Parameters<typeof authApi.registerRecruiter>[0]) => authApi.registerRecruiter(data), [])

  const signOut = useCallback(async () => {
    try {
      await authApi.logout()
    } finally {
      queryClient.setQueryData(sessionKey, null)
      await queryClient.invalidateQueries({ queryKey: sessionKey })
    }
  }, [queryClient])

  const refreshSession = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: sessionKey })
  }, [queryClient])

  const value = useMemo(() => ({
    user: session.data ?? null,
    isLoading: session.isPending,
    signIn,
    registerSeeker,
    registerRecruiter,
    signOut,
    refreshSession,
  }), [registerRecruiter, registerSeeker, refreshSession, session.data, session.isPending, signIn, signOut])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
