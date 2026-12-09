import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/database/db'
import { useAuth } from '@/contexts/AuthContext'
import { localRepo } from '@/database/localRepo'
import { formatCLP, parseCLPInput } from '@/utils/money'
import { todayIso } from '@/utils/dates'
import type { Pet } from '@/types/domain'

function addMonths(dateStr: string, months: number): string {
  const d = new Date(dateStr + 'T00:00:00')
  const day = d.getDate()
  d.setMonth(d.getMonth() + months)
  // ajustar fin de mes
  if (d.getDate() < day) d.setDate(0)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${dd}`
}

function diffDays(from: string, to: string): number {
  const a = new Date(from + 'T00:00:00').getTime()
  const b = new Date(to + 'T00:00:00').getTime()
  return Math.round((b - a) / (1000 * 60 * 60 * 24))
}

export function MascotasPage() {
  const { user } = useAuth()
  const userId = user?.id ?? ''
  const [petName, setPetName] = useState('')
  const [petRef, setPetRef] = useState('')
  const [selectedPetId, setSelectedPetId] = useState('')
  const [amount, setAmount] = useState('')
  const [qty, setQty] = useState('')
  const [purchaseDate, setPurchaseDate] = useState(todayIso())
  const [durationMonths, setDurationMonths] = useState('1')
  const [note, setNote] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)

  const pets = useLiveQuery(
    async () => userId ? db.pets.where('user_id').equals(userId).filter(p => !p.deleted_at).sortBy('name') : [],
    [userId], [] as Pet[]
  )
  const purchases = useLiveQuery(
    async () => userId ? db.pet_food_purchases.where('user_id').equals(userId).filter(p => !p.deleted_at).toArray() : [],
    [userId], []
  )

  const selectedPet = pets.find(p => p.id === selectedPetId) ?? pets[0] ?? null
  const effectivePetId = selectedPet?.id ?? ''

  const petRows = useMemo(() => {
    const today = todayIso()
    return pets.map((pet) => {
      const petPurchases = purchases.filter(p => p.pet_id === pet.id).sort((a, b) => a.purchase_date.localeCompare(b.purchase_date))
      // apilar coberturas
      let coverageEnd = petPurchases.length > 0 ? petPurchases[0].purchase_date : today
      for (const p of petPurchases) {
        const start = p.purchase_date > coverageEnd ? p.purchase_date : coverageEnd
        coverageEnd = addMonths(start, Math.max(1, p.duration_months))
      }
      const remainingDays = petPurchases.length > 0 ? diffDays(today, coverageEnd) : 0
      const remainingMonthsApprox = Math.max(0, Math.round((remainingDays / 30) * 10) / 10)
      const lastPurchase = petPurchases[petPurchases.length - 1] ?? null
      return { pet, petPurchases, coverageEnd, remainingDays, remainingMonthsApprox, lastPurchase }
    })
  }, [pets, purchases])

  const selectedPurchases = useMemo(() => {
    return purchases.filter(p => p.pet_id === effectivePetId).sort((a,b) => b.purchase_date.localeCompare(a.purchase_date))
  }, [purchases, effectivePetId])

  async function createDefaults() {
    if (!userId) return
    const names = new Set(pets.map(p => p.name.toLowerCase()))
    if (!names.has('gato')) {
      await localRepo.createPet({ user_id: userId, name: 'Gato', monthly_reference: 10000 })
    }
    if (!names.has('perro')) {
      await localRepo.createPet({ user_id: userId, name: 'Perro', monthly_reference: 26000 })
    }
    setMsg('Mascotas de referencia creadas (Gato $10.000/mes, Perro $26.000/mes).')
  }

  async function createPet(e: React.FormEvent) {
    e.preventDefault()
    setErr(null); setMsg(null)
    if (!userId || !petName.trim()) { setErr('Nombre de mascota obligatorio.'); return }
    const ref = parseCLPInput(petRef)
    const p = await localRepo.createPet({ user_id: userId, name: petName.trim(), monthly_reference: ref })
    setPetName(''); setPetRef('')
    setSelectedPetId(p.id)
    setMsg('Mascota creada.')
  }

  async function removePet(pet: Pet) {
    if (!confirm(`¿Eliminar "${pet.name}"?`)) return
    await localRepo.deletePet(pet.id)
  }

  async function addPurchase(e: React.FormEvent) {
    e.preventDefault()
    setErr(null); setMsg(null)
    if (!userId || !effectivePetId) { setErr('Selecciona una mascota.'); return }
    const amt = parseCLPInput(amount)
    const months = Math.max(1, parseInt(durationMonths || '1', 10) || 1)
    await localRepo.createPetFoodPurchase({
      user_id: userId,
      pet_id: effectivePetId,
      amount: amt,
      quantity_label: qty.trim() || null,
      purchase_date: purchaseDate,
      duration_months: months,
      note: note.trim() || null,
    })
    setAmount(''); setQty(''); setNote(''); setDurationMonths('1')
    setMsg('Compra registrada.')
  }

  async function removePurchase(id: string) {
    if (!confirm('¿Eliminar esta compra?')) return
    await localRepo.deletePetFoodPurchase(id)
  }

  const selectedRow = petRows.find(r => r.pet.id === effectivePetId)

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Mascotas</h1>
          <p className="text-sm text-muted-foreground">Control de alimento y compras. Las compras no se generan automáticamente.</p>
        </div>
        <button onClick={() => void createDefaults()} className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-accent">
          Crear Gato/Perro (referencia)
        </button>
      </header>

      {err && <p className="text-sm text-rose-400">{err}</p>}
      {msg && <p className="text-sm text-emerald-400">{msg}</p>}

      <section className="grid gap-4 lg:grid-cols-3">
        <form onSubmit={createPet} className="rounded-xl border border-border bg-card p-5 space-y-3">
          <h2 className="font-semibold">Nueva mascota</h2>
          <input value={petName} onChange={(e) => setPetName(e.target.value)} placeholder="Nombre (ej: Gato)" className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
          <input value={petRef} onChange={(e) => setPetRef(e.target.value)} inputMode="numeric" placeholder="Referencia mensual CLP (ej: 10000)" className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
          <button type="submit" className="w-full rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Agregar mascota</button>
        </form>

        <div className="rounded-xl border border-border bg-card p-5 lg:col-span-2 space-y-3">
          <h2 className="font-semibold">Mascotas</h2>
          {petRows.length === 0 && <p className="text-sm text-muted-foreground">No hay mascotas registradas.</p>}
          {petRows.map(({ pet, coverageEnd, remainingDays, remainingMonthsApprox, lastPurchase }) => (
            <button key={pet.id} onClick={() => setSelectedPetId(pet.id)} className={`w-full rounded-lg border p-4 text-left ${effectivePetId === pet.id ? 'border-primary bg-primary/5' : 'border-border'}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium">{pet.name}</p>
                  <p className="text-xs text-muted-foreground">Referencia mensual: {formatCLP(pet.monthly_reference)}</p>
                  <p className="text-xs text-muted-foreground">
                    {lastPurchase ? `Última compra: ${lastPurchase.purchase_date} (${lastPurchase.quantity_label ?? 'sin cantidad'})` : 'Sin compras registradas'}
                  </p>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-semibold ${remainingDays <= 0 ? 'text-rose-400' : remainingDays <= 15 ? 'text-amber-400' : 'text-emerald-400'}`}>
                    {remainingDays <= 0 ? 'Sin stock estimado' : `~${remainingMonthsApprox} meses`}
                  </p>
                  <p className="text-xs text-muted-foreground">{lastPurchase ? `Cubre hasta: ${coverageEnd}` : '-'}</p>
                  <span onClick={(e) => { e.stopPropagation(); void removePet(pet) }} className="text-xs text-muted-foreground hover:text-rose-400">Eliminar</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <form onSubmit={addPurchase} className="rounded-xl border border-border bg-card p-5 space-y-3">
          <h2 className="font-semibold">Registrar compra de alimento</h2>
          <p className="text-xs text-muted-foreground">Mascota: {selectedPet?.name ?? 'Selecciona una mascota'}</p>
          <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="numeric" placeholder="Monto compra CLP" className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
          <input value={qty} onChange={(e) => setQty(e.target.value)} placeholder="Cantidad (ej: 8kg, 3 bolsas)" className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs text-muted-foreground">Fecha compra</label>
              <input type="date" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted-foreground">Duración (meses)</label>
              <input type="number" min={1} value={durationMonths} onChange={(e) => setDurationMonths(e.target.value)} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
            </div>
          </div>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Nota (opcional)" className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
          <button type="submit" disabled={!effectivePetId} className="w-full rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">Guardar compra</button>
          {selectedRow && (
            <p className="text-xs text-muted-foreground">Cobertura estimada hasta: <span className="text-foreground">{selectedRow.lastPurchase ? selectedRow.coverageEnd : '-'}</span></p>
          )}
        </form>

        <div className="rounded-xl border border-border bg-card p-5 lg:col-span-2">
          <h2 className="font-semibold mb-3">Compras de alimento</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-sm">
              <thead className="border-b border-border text-left text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">Fecha</th>
                  <th className="px-3 py-2 font-medium">Cantidad</th>
                  <th className="px-3 py-2 font-medium">Duración</th>
                  <th className="px-3 py-2 font-medium">Monto</th>
                  <th className="px-3 py-2 font-medium">Nota</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {selectedPurchases.map((p) => (
                  <tr key={p.id} className="border-b border-border/50 last:border-0">
                    <td className="px-3 py-2 text-muted-foreground">{p.purchase_date}</td>
                    <td className="px-3 py-2">{p.quantity_label ?? '-'}</td>
                    <td className="px-3 py-2">{p.duration_months} mes(es)</td>
                    <td className="px-3 py-2">{formatCLP(p.amount)}</td>
                    <td className="px-3 py-2 text-muted-foreground">{p.note ?? '-'}</td>
                    <td className="px-3 py-2 text-right"><button onClick={() => void removePurchase(p.id)} className="text-xs text-muted-foreground hover:text-rose-400">Eliminar</button></td>
                  </tr>
                ))}
                {selectedPurchases.length === 0 && <tr><td colSpan={6} className="px-3 py-8 text-center text-muted-foreground">Sin compras para esta mascota.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  )
}
