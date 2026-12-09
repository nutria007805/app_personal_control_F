import { createClient } from '@supabase/supabase-js'

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim()
const rawKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim()

// Normaliza: quita slash final para evitar rutas dobles (//auth/v1/...)
export const supabaseUrl = rawUrl?.replace(/\/+$/, '')
export const supabaseAnonKey = rawKey

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  supabaseUrl.startsWith('https://') &&
  supabaseUrl.includes('.supabase.co')
)

if (!isSupabaseConfigured) {
  // No lanzamos error para permitir modo local/offline durante desarrollo inicial.
  console.warn(
    '[Mi Finanzas] Supabase no configurado. Define VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en .env.local',
  )
}

export const supabase = createClient(supabaseUrl ?? '', supabaseAnonKey ?? '', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})
