import { useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from '@/components/shared/AppLayout'
import { ProtectedRoute } from '@/components/shared/ProtectedRoute'
import { startSyncEngine } from '@/services/sync/syncEngine'
import { LoginPage } from '@/pages/LoginPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { IngresosPage } from '@/pages/IngresosPage'
import { GastosPage } from '@/pages/GastosPage'
import { PresupuestosPage } from '@/pages/PresupuestosPage'
import { AhorrosPage } from '@/pages/AhorrosPage'
import { CuentasReservasPage } from '@/pages/CuentasReservasPage'
import { MascotasPage } from '@/pages/MascotasPage'
import { CalendarioPage } from '@/pages/CalendarioPage'
import { EstadisticasPage } from '@/pages/EstadisticasPage'
import { ConfiguracionPage } from '@/pages/ConfiguracionPage'
import { RespaldoPage } from '@/pages/RespaldoPage'

export default function App() {
  useEffect(() => {
    const stop = startSyncEngine()
    return () => stop()
  }, [])

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/ingresos" element={<IngresosPage />} />
        <Route path="/gastos" element={<GastosPage />} />
        <Route path="/presupuestos" element={<PresupuestosPage />} />
        <Route path="/ahorros" element={<AhorrosPage />} />
        <Route path="/cuentas" element={<CuentasReservasPage />} />
        <Route path="/mascotas" element={<MascotasPage />} />
        <Route path="/calendario" element={<CalendarioPage />} />
        <Route path="/estadisticas" element={<EstadisticasPage />} />
        <Route path="/configuracion" element={<ConfiguracionPage />} />
        <Route path="/respaldo" element={<RespaldoPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Route>
    </Routes>
  )
}
