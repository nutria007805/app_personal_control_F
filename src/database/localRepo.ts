import { db } from '@/database/db'
import { enqueueOutbox } from '@/offline/outbox'
import { nowIso } from '@/utils/dates'
import { newId } from '@/utils/id'
import type {
  Account,
  Budget,
  Category,
  Expense,
  Income,
  Pet,
  PetFoodPurchase,
  Reserve,
  ReserveMovement,
  SavingsGoal,
  SavingsMovement,
  Syncable,
  TableName,
} from '@/types/domain'

type CreateInput<T extends Syncable> = Omit<T, 'id' | 'created_at' | 'updated_at' | 'version' | 'deleted_at'> & {
  id?: string
}

function baseRecord<T extends Syncable>(input: CreateInput<T>): T {
  const now = nowIso()
  return {
    ...(input as object),
    id: input.id ?? newId(),
    created_at: now,
    updated_at: now,
    version: 1,
    deleted_at: null,
  } as T
}

async function upsertLocal<T extends Syncable>(table: TableName, record: T): Promise<T> {
  const tableRef = db.table<T, string>(table)
  const prev = await tableRef.get(record.id)
  const next: T = prev
    ? ({ ...prev, ...record, updated_at: nowIso(), version: (prev.version ?? 0) + 1 } as T)
    : record

  await db.transaction('rw', tableRef, db.outbox, async () => {
    await tableRef.put(next)
    await enqueueOutbox({
      table,
      record_id: next.id,
      operation: 'upsert',
      payload: next,
      base_version: prev?.version ?? 0,
    })
  })
  return next
}

async function softDeleteLocal<T extends Syncable>(table: TableName, id: string): Promise<void> {
  const tableRef = db.table<T, string>(table)
  const prev = await tableRef.get(id)
  if (!prev) return
  const next = { ...prev, deleted_at: nowIso(), updated_at: nowIso(), version: (prev.version ?? 0) + 1 } as T
  await db.transaction('rw', tableRef, db.outbox, async () => {
    await tableRef.put(next)
    await enqueueOutbox({
      table,
      record_id: id,
      operation: 'delete',
      payload: next,
      base_version: prev.version ?? 0,
    })
  })
}

export const localRepo = {
  // Accounts
  async createAccount(input: CreateInput<Account>) {
    return upsertLocal<Account>('accounts', baseRecord<Account>(input))
  },
  async updateAccount(id: string, patch: Partial<Account>) {
    const prev = await db.accounts.get(id)
    if (!prev) throw new Error('Cuenta no encontrada')
    return upsertLocal<Account>('accounts', { ...prev, ...patch, id })
  },
  async deleteAccount(id: string) { return softDeleteLocal<Account>('accounts', id) },
  listAccounts(userId: string) {
    return db.accounts.where('user_id').equals(userId).filter((a) => !a.deleted_at).sortBy('name')
  },

  // Categories
  async createCategory(input: CreateInput<Category>) {
    return upsertLocal<Category>('categories', baseRecord<Category>(input))
  },
  async updateCategory(id: string, patch: Partial<Category>) {
    const prev = await db.categories.get(id)
    if (!prev) throw new Error('Categoría no encontrada')
    return upsertLocal<Category>('categories', { ...prev, ...patch, id })
  },
  async deleteCategory(id: string) { return softDeleteLocal<Category>('categories', id) },
  listCategories(userId: string) {
    return db.categories.where('user_id').equals(userId).filter((c) => !c.deleted_at).sortBy('name')
  },

  // Incomes
  async createIncome(input: CreateInput<Income>) {
    return upsertLocal<Income>('incomes', baseRecord<Income>(input))
  },
  async updateIncome(id: string, patch: Partial<Income>) {
    const prev = await db.incomes.get(id)
    if (!prev) throw new Error('Ingreso no encontrado')
    return upsertLocal<Income>('incomes', { ...prev, ...patch, id })
  },
  async deleteIncome(id: string) { return softDeleteLocal<Income>('incomes', id) },
  listIncomesByMonth(userId: string, month: string) {
    return db.incomes.where('user_id').equals(userId).filter((i) => !i.deleted_at && i.date.startsWith(month)).sortBy('date')
  },

  // Expenses
  async createExpense(input: CreateInput<Expense>) {
    return upsertLocal<Expense>('expenses', baseRecord<Expense>(input))
  },
  async updateExpense(id: string, patch: Partial<Expense>) {
    const prev = await db.expenses.get(id)
    if (!prev) throw new Error('Gasto no encontrado')
    return upsertLocal<Expense>('expenses', { ...prev, ...patch, id })
  },
  async deleteExpense(id: string) { return softDeleteLocal<Expense>('expenses', id) },
  listExpensesByMonth(userId: string, month: string) {
    return db.expenses.where('user_id').equals(userId).filter((e) => !e.deleted_at && e.date.startsWith(month)).sortBy('date')
  },

  // Budgets
  async createBudget(input: CreateInput<Budget>) { return upsertLocal<Budget>('budgets', baseRecord<Budget>(input)) },
  async updateBudget(id: string, patch: Partial<Budget>) {
    const prev = await db.budgets.get(id)
    if (!prev) throw new Error('Presupuesto no encontrado')
    return upsertLocal<Budget>('budgets', { ...prev, ...patch, id })
  },
  async deleteBudget(id: string) { return softDeleteLocal<Budget>('budgets', id) },
  listBudgetsByMonth(userId: string, month: string) {
    return db.budgets.where('[user_id+month]').equals([userId, month]).filter((b) => !b.deleted_at).toArray()
  },

  // Savings goals
  async createSavingsGoal(input: CreateInput<SavingsGoal>) { return upsertLocal<SavingsGoal>('savings_goals', baseRecord<SavingsGoal>(input)) },
  async updateSavingsGoal(id: string, patch: Partial<SavingsGoal>) {
    const prev = await db.savings_goals.get(id)
    if (!prev) throw new Error('Meta de ahorro no encontrada')
    return upsertLocal<SavingsGoal>('savings_goals', { ...prev, ...patch, id })
  },
  async deleteSavingsGoal(id: string) { return softDeleteLocal<SavingsGoal>('savings_goals', id) },
  listSavingsGoals(userId: string) {
    return db.savings_goals.where('user_id').equals(userId).filter((g) => !g.deleted_at).sortBy('name')
  },

  // Savings movements
  async createSavingsMovement(input: CreateInput<SavingsMovement>) { return upsertLocal<SavingsMovement>('savings_movements', baseRecord<SavingsMovement>(input)) },
  async deleteSavingsMovement(id: string) { return softDeleteLocal<SavingsMovement>('savings_movements', id) },
  listSavingsMovements(userId: string, goalId: string) {
    return db.savings_movements.where('[user_id+goal_id]').equals([userId, goalId]).filter((m) => !m.deleted_at).sortBy('date')
  },

  // Reserves
  async createReserve(input: CreateInput<Reserve>) { return upsertLocal<Reserve>('reserves', baseRecord<Reserve>(input)) },
  async updateReserve(id: string, patch: Partial<Reserve>) {
    const prev = await db.reserves.get(id)
    if (!prev) throw new Error('Reserva no encontrada')
    return upsertLocal<Reserve>('reserves', { ...prev, ...patch, id })
  },
  async deleteReserve(id: string) { return softDeleteLocal<Reserve>('reserves', id) },
  listReserves(userId: string) {
    return db.reserves.where('user_id').equals(userId).filter((r) => !r.deleted_at).sortBy('name')
  },

  // Reserve movements
  async createReserveMovement(input: CreateInput<ReserveMovement>) { return upsertLocal<ReserveMovement>('reserve_movements', baseRecord<ReserveMovement>(input)) },
  async deleteReserveMovement(id: string) { return softDeleteLocal<ReserveMovement>('reserve_movements', id) },
  listReserveMovements(userId: string, reserveId: string) {
    return db.reserve_movements.where('[user_id+reserve_id]').equals([userId, reserveId]).filter((m) => !m.deleted_at).sortBy('date')
  },

  // Pets
  async createPet(input: CreateInput<Pet>) { return upsertLocal<Pet>('pets', baseRecord<Pet>(input)) },
  async updatePet(id: string, patch: Partial<Pet>) {
    const prev = await db.pets.get(id)
    if (!prev) throw new Error('Mascota no encontrada')
    return upsertLocal<Pet>('pets', { ...prev, ...patch, id })
  },
  async deletePet(id: string) { return softDeleteLocal<Pet>('pets', id) },
  listPets(userId: string) { return db.pets.where('user_id').equals(userId).filter((p) => !p.deleted_at).sortBy('name') },

  // Pet food purchases
  async createPetFoodPurchase(input: CreateInput<PetFoodPurchase>) { return upsertLocal<PetFoodPurchase>('pet_food_purchases', baseRecord<PetFoodPurchase>(input)) },
  async deletePetFoodPurchase(id: string) { return softDeleteLocal<PetFoodPurchase>('pet_food_purchases', id) },
  listPetFoodPurchases(userId: string, petId: string) {
    return db.pet_food_purchases.where('[user_id+pet_id]').equals([userId, petId]).filter((p) => !p.deleted_at).sortBy('purchase_date')
  },
}
