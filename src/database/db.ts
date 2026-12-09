import Dexie, { type Table } from 'dexie'
import type {
  Account,
  Budget,
  Category,
  ConflictRecord,
  Expense,
  Income,
  OutboxItem,
  Pet,
  PetFoodPurchase,
  Profile,
  Reserve,
  ReserveMovement,
  SavingsGoal,
  SavingsMovement,
  SyncMeta,
} from '@/types/domain'

export class MiFinanzasDB extends Dexie {
  profiles!: Table<Profile, string>
  accounts!: Table<Account, string>
  categories!: Table<Category, string>
  incomes!: Table<Income, string>
  expenses!: Table<Expense, string>
  budgets!: Table<Budget, string>
  savings_goals!: Table<SavingsGoal, string>
  savings_movements!: Table<SavingsMovement, string>
  reserves!: Table<Reserve, string>
  reserve_movements!: Table<ReserveMovement, string>
  pets!: Table<Pet, string>
  pet_food_purchases!: Table<PetFoodPurchase, string>
  outbox!: Table<OutboxItem, string>
  sync_meta!: Table<SyncMeta, string>
  conflicts!: Table<ConflictRecord, string>

  constructor() {
    super('mi_finanzas_db')

    this.version(1).stores({
      profiles: 'user_id, updated_at',
      accounts: 'id, user_id, updated_at, deleted_at, is_active',
      categories: 'id, user_id, updated_at, deleted_at, kind',
      incomes: 'id, user_id, date, status, updated_at, deleted_at, [user_id+date]',
      expenses: 'id, user_id, date, category_id, updated_at, deleted_at, [user_id+date], [user_id+category_id]',
      budgets: 'id, user_id, month, category_id, updated_at, deleted_at, [user_id+month], [user_id+category_id+month]',
      savings_goals: 'id, user_id, updated_at, deleted_at, is_active',
      savings_movements: 'id, user_id, goal_id, date, updated_at, deleted_at, [user_id+goal_id], [user_id+date]',
      reserves: 'id, user_id, status, due_date, updated_at, deleted_at',
      reserve_movements: 'id, user_id, reserve_id, date, updated_at, deleted_at, [user_id+reserve_id]',
      pets: 'id, user_id, updated_at, deleted_at',
      pet_food_purchases: 'id, user_id, pet_id, purchase_date, updated_at, deleted_at, [user_id+pet_id]',
      outbox: 'id, table, record_id, status, created_at, updated_at, [status+created_at]',
      sync_meta: 'key, updated_at',
      conflicts: 'id, table, record_id, resolved, created_at',
    })
  }
}

export const db = new MiFinanzasDB()
