export type UUID = string
export type ISODateTime = string // ISO 8601
export type ISODate = string // YYYY-MM-DD
export type CLP = number // entero, pesos chilenos

export type SyncStatus = 'synced' | 'pending' | 'syncing' | 'error' | 'offline'

export interface Syncable {
  id: UUID
  user_id: UUID
  created_at: ISODateTime
  updated_at: ISODateTime
  version: number
  deleted_at: ISODateTime | null
}

export interface Profile {
  user_id: UUID
  email: string | null
  display_name: string | null
  theme: 'dark' | 'light'
  created_at: ISODateTime
  updated_at: ISODateTime
  version: number
}

export type AccountType = 'cash' | 'bank' | 'other'
export interface Account extends Syncable {
  name: string
  type: AccountType
  is_active: boolean
}

export type CategoryKind = 'expense' | 'income' | 'both'
export interface Category extends Syncable {
  name: string
  kind: CategoryKind
  color: string | null
  icon: string | null
  is_system: boolean
}

export type IncomeStatus = 'expected' | 'confirmed' | 'cancelled'
export type IncomeSource = 'salary' | 'other'
export interface Income extends Syncable {
  account_id: UUID | null
  category_id: UUID | null
  expected_amount: CLP
  actual_amount: CLP | null
  date: ISODate
  status: IncomeStatus
  source: IncomeSource
  note: string | null
}

export interface Expense extends Syncable {
  account_id: UUID | null
  category_id: UUID | null
  reserve_id: UUID | null
  amount: CLP
  date: ISODate
  description: string
  note: string | null
  is_reserve_payment: boolean
}

export interface Budget extends Syncable {
  category_id: UUID
  month: string // YYYY-MM
  limit_amount: CLP
}

export interface SavingsGoal extends Syncable {
  name: string
  target_amount: CLP
  current_amount: CLP
  start_date: ISODate
  target_date: ISODate | null
  is_active: boolean
}

export type SavingsMovementType = 'deposit' | 'withdrawal'
export interface SavingsMovement extends Syncable {
  goal_id: UUID
  account_id: UUID | null
  type: SavingsMovementType
  amount: CLP
  date: ISODate
  note: string | null
}

export type ReserveStatus = 'active' | 'funded' | 'paid' | 'cancelled'
export interface Reserve extends Syncable {
  name: string
  category_id: UUID | null
  target_amount: CLP
  funded_amount: CLP
  due_date: ISODate | null
  status: ReserveStatus
}

export type ReserveMovementType = 'fund' | 'release'
export interface ReserveMovement extends Syncable {
  reserve_id: UUID
  type: ReserveMovementType
  amount: CLP
  date: ISODate
  note: string | null
}

export interface Pet extends Syncable {
  name: string
  monthly_reference: CLP
}

export interface PetFoodPurchase extends Syncable {
  pet_id: UUID
  amount: CLP
  quantity_label: string | null
  purchase_date: ISODate
  duration_months: number
  note: string | null
}

export type TableName =
  | 'profiles'
  | 'accounts'
  | 'categories'
  | 'incomes'
  | 'expenses'
  | 'budgets'
  | 'savings_goals'
  | 'savings_movements'
  | 'reserves'
  | 'reserve_movements'
  | 'pets'
  | 'pet_food_purchases'

export type SyncOperationType = 'upsert' | 'delete'
export type OutboxStatus = 'pending' | 'syncing' | 'error' | 'done'

export interface OutboxItem {
  id: UUID
  table: TableName
  record_id: UUID
  operation: SyncOperationType
  payload: unknown
  base_version: number
  status: OutboxStatus
  attempts: number
  last_error: string | null
  created_at: ISODateTime
  updated_at: ISODateTime
}

export interface SyncMeta {
  key: string // ej: last_pull:incomes
  value: string
  updated_at: ISODateTime
}

export interface ConflictRecord {
  id: UUID
  table: TableName
  record_id: UUID
  local_payload: unknown
  remote_payload: unknown
  reason: string
  resolved: boolean
  created_at: ISODateTime
}
