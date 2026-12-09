import { ArrowDownCircle, ArrowUpCircle, PiggyBank, Wallet } from 'lucide-react'

export function DashboardPage() {
  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Resumen de tus finanzas personales.</p>
        </div>
        <div className="flex gap-2">
          <button className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500">
            <ArrowDownCircle className="h-4 w-4" /> Registrar ingreso
          </button>
          <button className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-500">
            <ArrowUpCircle className="h-4 w-4" /> Registrar gasto
          </button>
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Saldo real" value="$0" subtitle="Dinero disponible" icon={Wallet} tone="default" />
        <StatCard title="Reservado" value="$0" subtitle="Obligaciones apartadas" icon={Wallet} tone="amber" />
        <StatCard title="Ahorrado" value="$0" subtitle="En objetivos de ahorro" icon={PiggyBank} tone="emerald" />
        <StatCard title="Libre" value="$0" subtitle="Real - reservado" icon={Wallet} tone="blue" />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Panel title="Próximas obligaciones" empty="Aún no hay obligaciones registradas." />
        <Panel title="Presupuestos del mes" empty="Aún no hay presupuestos configurados." />
      </section>

      <p className="text-xs text-muted-foreground">
        Fase 2: base del proyecto lista. Los datos reales se conectarán en las siguientes fases.
      </p>
    </div>
  )
}

function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  tone,
}: {
  title: string
  value: string
  subtitle: string
  icon: React.ComponentType<{ className?: string }>
  tone: 'default' | 'amber' | 'emerald' | 'blue'
}) {
  const tones = {
    default: 'text-foreground',
    amber: 'text-amber-400',
    emerald: 'text-emerald-400',
    blue: 'text-sky-400',
  }
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{title}</p>
        <Icon className={`h-4 w-4 ${tones[tone]}`} />
      </div>
      <p className={`mt-3 text-2xl font-bold ${tones[tone]}`}>{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>
    </div>
  )
}

function Panel({ title, empty }: { title: string; empty: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <h2 className="text-sm font-semibold">{title}</h2>
      <p className="mt-6 text-sm text-muted-foreground">{empty}</p>
    </div>
  )
}
