import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '@/services/supabase/client'
import { getSession, onAuthStateChange, signInWithPassword, signOut, signUpWithPassword, resetPassword } from '@/services/supabase/auth'

interface AuthContextValue {
  session: Session | null
  user: User | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string) => Promise<import('@supabase/supabase-js').AuthResponse['data']>
  resetPassword: (email: string) => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    void getSession()
      .then((s) => { if (mounted) setSession(s) })
      .finally(() => { if (mounted) setLoading(false) })

    const unsub = onAuthStateChange(() => {
      void supabase.auth.getSession().then(({ data }) => {
        if (mounted) setSession(data.session)
      })
    })
    return () => {
      mounted = false
      unsub()
    }
  }, [])

  const value = useMemo<AuthContextValue>(() => ({
    session,
    user: session?.user ?? null,
    loading,
    async signIn(email, password) { await signInWithPassword(email, password) },
    async signUp(email, password) { return await signUpWithPassword(email, password) },
    async resetPassword(email) { await resetPassword(email) },
    async signOut() { await signOut() },
  }), [session, loading])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return ctx
}
