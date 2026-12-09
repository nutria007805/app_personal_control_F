import { NavLink, Outlet } from 'react-router-dom'
import {
  LayoutDashboard,
  ArrowDownCircle,
  ArrowUpCircle,
  PiggyBank,
  Wallet,
  PawPrint,
  Calendar,
  BarChart3,
  Settings,
  HardDriveDownload,
  Landmark,
  WifiOff,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'

const navItems = [
  { to: '/', label: 'Inicio', icon: LayoutDashboard },
  { to: '/ingresos', label: 'Ingresos', icon: ArrowDownCircle },
  { to: '/gastos', label: 'Gastos', icon: ArrowUpCircle },
  { to: '/presupuestos', label: 'Presupuestos', icon: Wallet },
  { to: '/ahorros', label: 'Ahorros', icon: PiggyBank },
  { to: '/cuentas', label: 'Cuentas', icon: Landmark },
  { to: '/mascotas', label: 'Mascotas', icon: PawPrint },
  { to: '/calendario', label: 'Calendario', icon: Calendar },
  { to: '/estadisticas', label: 'Estadísticas', icon: BarChart3 },
  { to: '/respaldo', label: 'Respaldo', icon: HardDriveDownload },
  { to: '/configuracion', label: 'Ajustes', icon: Settings },
]

const mobileItems = navItems.filter((i) =>
  ['/', '/ingresos', '/gastos', '/ahorros', '/configuracion'].includes(i.to),
)

export function AppLayout() {
  const online = useOnlineStatus()

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Sidebar escritorio */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-card md:flex">
        <div className="flex h-16 items-center gap-2 border-b border-border px-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold">
            $
          </div>
          <div>
            <p className="text-sm font-semibold leading-none">Mi Finanzas</p>
            <p className="text-xs text-muted-foreground">Personal</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                  isActive
                    ? 'bg-primary/10 text-primary font-medium'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                )
              }
            >
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-border p-4">
          <SyncBadge online={online} />
        </div>
      </aside>

      {/* Contenido */}
      <div className="md:pl-64">
        {/* Topbar móvil */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur md:hidden">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground text-sm font-bold">
              $
            </div>
            <span className="font-semibold">Mi Finanzas</span>
          </div>
          <SyncBadge online={online} compact />
        </header>

        <main className="mx-auto max-w-6xl p-4 pb-24 md:p-8 md:pb-8">
          <Outlet />
        </main>
      </div>

      {/* Nav inferior móvil */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-border bg-card md:hidden">
        {mobileItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              cn(
                'flex flex-1 flex-col items-center gap-1 py-2 text-[11px]',
                isActive ? 'text-primary' : 'text-muted-foreground',
              )
            }
          >
            <Icon className="h-5 w-5" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

function SyncBadge({ online, compact }: { online: boolean; compact?: boolean }) {
  if (online) {
    return (
      <div className={cn('flex items-center gap-2 text-xs text-emerald-400', compact && 'text-[11px]')}>
        <span className="h-2 w-2 rounded-full bg-emerald-400" />
        {!compact && <span>Sincronizado (local)</span>}
        {compact && <span>OK</span>}
      </div>
    )
  }
  return (
    <div className={cn('flex items-center gap-2 text-xs text-amber-400', compact && 'text-[11px]')}>
      <WifiOff className="h-3.5 w-3.5" />
      {!compact && <span>Sin conexión</span>}
      {compact && <span>Offline</span>}
    </div>
  )
}
