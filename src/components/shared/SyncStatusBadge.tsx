import { Cloud, CloudOff, Loader2, AlertCircle, RefreshCw } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useSyncStatus } from '@/hooks/useSyncStatus'

export function SyncStatusBadge({ compact = false }: { compact?: boolean }) {
  const { status, pendingCount, lastError, syncNow } = useSyncStatus()

  const map = {
    synced: { label: 'Sincronizado', icon: Cloud, className: 'text-emerald-400' },
    pending: { label: `Cambios pendientes${pendingCount ? ` (${pendingCount})` : ''}`, icon: RefreshCw, className: 'text-amber-400' },
    syncing: { label: 'Sincronizando...', icon: Loader2, className: 'text-sky-400' },
    error: { label: 'Error de sincronización', icon: AlertCircle, className: 'text-rose-400' },
    offline: { label: 'Sin conexión', icon: CloudOff, className: 'text-amber-400' },
  } as const

  const cfg = map[status]
  const Icon = cfg.icon
  const spinning = status === 'syncing'

  return (
    <button
      type="button"
      onClick={syncNow}
      className={cn('inline-flex items-center gap-2 text-xs hover:opacity-80', cfg.className, compact && 'text-[11px]')}
      title={lastError ?? cfg.label}
    >
      <Icon className={cn('h-3.5 w-3.5', spinning && 'animate-spin')} />
      {!compact && <span>{cfg.label}</span>}
      {compact && <span>{status === 'synced' ? 'OK' : status === 'offline' ? 'Offline' : status === 'error' ? 'Error' : '...'}</span>}
    </button>
  )
}
