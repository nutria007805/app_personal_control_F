import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { isSupabaseConfigured } from '@/services/supabase/client'

export function LoginPage() {
  const { user, loading, signIn, signUp, resetPassword } = useAuth()
  const [mode, setMode] = useState<'login' | 'signup' | 'reset'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (!loading && user) return <Navigate to="/" replace />

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setMsg(null)
    setBusy(true)
    try {
      if (mode === 'login') {
        await signIn(email, password)
      } else if (mode === 'signup') {
        const result = await signUp(email, password)
        if (result.session) {
          setMsg('Cuenta creada. Sesión iniciada.')
        } else {
          setMsg('Cuenta creada. Revisa tu correo para confirmar la cuenta y luego inicia sesión.')
          setMode('login')
        }
      } else {
        await resetPassword(email)
        setMsg('Si el correo existe, se envió un enlace de recuperación.')
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error de autenticación'
      if (message.toLowerCase().includes('invalid path')) {
        setError('URL de Supabase inválida. Revisa VITE_SUPABASE_URL en .env.local (debe ser https://TU-PROYECTO.supabase.co, sin rutas extra ni barra final). Luego reinicia npm run dev.')
      } else {
        setError(message)
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold">$</div>
          <div>
            <h1 className="text-xl font-bold">Mi Finanzas</h1>
            <p className="text-sm text-muted-foreground">Acceso personal</p>
          </div>
        </div>

        {!isSupabaseConfigured && (
          <div className="mb-4 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200">
            Supabase no está configurado. Crea <code>.env.local</code> con <code>VITE_SUPABASE_URL</code> y <code>VITE_SUPABASE_ANON_KEY</code>.
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Correo</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              placeholder="tu@correo.com"
            />
          </div>
          {mode !== 'reset' && (
            <div>
              <label className="mb-1 block text-sm font-medium">Contraseña</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                placeholder="••••••••"
              />
            </div>
          )}

          {error && <p className="text-sm text-rose-400">{error}</p>}
          {msg && <p className="text-sm text-emerald-400">{msg}</p>}

          <button
            type="submit"
            disabled={busy || !isSupabaseConfigured}
            className="w-full rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
          >
            {busy ? 'Procesando...' : mode === 'login' ? 'Iniciar sesión' : mode === 'signup' ? 'Crear cuenta' : 'Enviar enlace'}
          </button>
        </form>

        <div className="mt-4 flex flex-col gap-2 text-sm text-muted-foreground">
          {mode !== 'login' && <button onClick={() => setMode('login')} className="text-left hover:text-foreground">Volver a iniciar sesión</button>}
          {mode === 'login' && (
            <>
              <button onClick={() => setMode('signup')} className="text-left hover:text-foreground">Crear cuenta</button>
              <button onClick={() => setMode('reset')} className="text-left hover:text-foreground">Olvidé mi contraseña</button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
