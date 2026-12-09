-- Mi Finanzas - 0002_rls_policies.sql
-- Ejecutar DESPUÉS de 0001_init_schema.sql en el SQL Editor de Supabase.
-- Habilita RLS y crea políticas por usuario (auth.uid() = user_id).
-- NO crea políticas públicas.

begin;

-- Helper: aplica patrón estándar de políticas por tabla con columna user_id
-- (Se hace explícito por tabla para claridad/auditoría.)

-- PROFILES (usa user_id como PK)
alter table public.profiles enable row level security;
alter table public.profiles force row level security;
drop policy if exists profiles_select_own on public.profiles;
drop policy if exists profiles_insert_own on public.profiles;
drop policy if exists profiles_update_own on public.profiles;
drop policy if exists profiles_delete_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select using (auth.uid() = user_id);
create policy profiles_insert_own on public.profiles
  for insert with check (auth.uid() = user_id);
create policy profiles_update_own on public.profiles
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy profiles_delete_own on public.profiles
  for delete using (auth.uid() = user_id);

-- ACCOUNTS
alter table public.accounts enable row level security;
alter table public.accounts force row level security;
drop policy if exists accounts_select_own on public.accounts;
drop policy if exists accounts_insert_own on public.accounts;
drop policy if exists accounts_update_own on public.accounts;
drop policy if exists accounts_delete_own on public.accounts;
create policy accounts_select_own on public.accounts
  for select using (auth.uid() = user_id);
create policy accounts_insert_own on public.accounts
  for insert with check (auth.uid() = user_id);
create policy accounts_update_own on public.accounts
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy accounts_delete_own on public.accounts
  for delete using (auth.uid() = user_id);

-- CATEGORIES
alter table public.categories enable row level security;
alter table public.categories force row level security;
drop policy if exists categories_select_own on public.categories;
drop policy if exists categories_insert_own on public.categories;
drop policy if exists categories_update_own on public.categories;
drop policy if exists categories_delete_own on public.categories;
create policy categories_select_own on public.categories
  for select using (auth.uid() = user_id);
create policy categories_insert_own on public.categories
  for insert with check (auth.uid() = user_id);
create policy categories_update_own on public.categories
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy categories_delete_own on public.categories
  for delete using (auth.uid() = user_id);

-- INCOMES
alter table public.incomes enable row level security;
alter table public.incomes force row level security;
drop policy if exists incomes_select_own on public.incomes;
drop policy if exists incomes_insert_own on public.incomes;
drop policy if exists incomes_update_own on public.incomes;
drop policy if exists incomes_delete_own on public.incomes;
create policy incomes_select_own on public.incomes
  for select using (auth.uid() = user_id);
create policy incomes_insert_own on public.incomes
  for insert with check (auth.uid() = user_id);
create policy incomes_update_own on public.incomes
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy incomes_delete_own on public.incomes
  for delete using (auth.uid() = user_id);

-- RESERVES
alter table public.reserves enable row level security;
alter table public.reserves force row level security;
drop policy if exists reserves_select_own on public.reserves;
drop policy if exists reserves_insert_own on public.reserves;
drop policy if exists reserves_update_own on public.reserves;
drop policy if exists reserves_delete_own on public.reserves;
create policy reserves_select_own on public.reserves
  for select using (auth.uid() = user_id);
create policy reserves_insert_own on public.reserves
  for insert with check (auth.uid() = user_id);
create policy reserves_update_own on public.reserves
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy reserves_delete_own on public.reserves
  for delete using (auth.uid() = user_id);

-- RESERVE_MOVEMENTS
alter table public.reserve_movements enable row level security;
alter table public.reserve_movements force row level security;
drop policy if exists reserve_movements_select_own on public.reserve_movements;
drop policy if exists reserve_movements_insert_own on public.reserve_movements;
drop policy if exists reserve_movements_update_own on public.reserve_movements;
drop policy if exists reserve_movements_delete_own on public.reserve_movements;
create policy reserve_movements_select_own on public.reserve_movements
  for select using (auth.uid() = user_id);
create policy reserve_movements_insert_own on public.reserve_movements
  for insert with check (auth.uid() = user_id);
create policy reserve_movements_update_own on public.reserve_movements
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy reserve_movements_delete_own on public.reserve_movements
  for delete using (auth.uid() = user_id);

-- EXPENSES
alter table public.expenses enable row level security;
alter table public.expenses force row level security;
drop policy if exists expenses_select_own on public.expenses;
drop policy if exists expenses_insert_own on public.expenses;
drop policy if exists expenses_update_own on public.expenses;
drop policy if exists expenses_delete_own on public.expenses;
create policy expenses_select_own on public.expenses
  for select using (auth.uid() = user_id);
create policy expenses_insert_own on public.expenses
  for insert with check (auth.uid() = user_id);
create policy expenses_update_own on public.expenses
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy expenses_delete_own on public.expenses
  for delete using (auth.uid() = user_id);

-- BUDGETS
alter table public.budgets enable row level security;
alter table public.budgets force row level security;
drop policy if exists budgets_select_own on public.budgets;
drop policy if exists budgets_insert_own on public.budgets;
drop policy if exists budgets_update_own on public.budgets;
drop policy if exists budgets_delete_own on public.budgets;
create policy budgets_select_own on public.budgets
  for select using (auth.uid() = user_id);
create policy budgets_insert_own on public.budgets
  for insert with check (auth.uid() = user_id);
create policy budgets_update_own on public.budgets
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy budgets_delete_own on public.budgets
  for delete using (auth.uid() = user_id);

-- SAVINGS_GOALS
alter table public.savings_goals enable row level security;
alter table public.savings_goals force row level security;
drop policy if exists savings_goals_select_own on public.savings_goals;
drop policy if exists savings_goals_insert_own on public.savings_goals;
drop policy if exists savings_goals_update_own on public.savings_goals;
drop policy if exists savings_goals_delete_own on public.savings_goals;
create policy savings_goals_select_own on public.savings_goals
  for select using (auth.uid() = user_id);
create policy savings_goals_insert_own on public.savings_goals
  for insert with check (auth.uid() = user_id);
create policy savings_goals_update_own on public.savings_goals
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy savings_goals_delete_own on public.savings_goals
  for delete using (auth.uid() = user_id);

-- SAVINGS_MOVEMENTS
alter table public.savings_movements enable row level security;
alter table public.savings_movements force row level security;
drop policy if exists savings_movements_select_own on public.savings_movements;
drop policy if exists savings_movements_insert_own on public.savings_movements;
drop policy if exists savings_movements_update_own on public.savings_movements;
drop policy if exists savings_movements_delete_own on public.savings_movements;
create policy savings_movements_select_own on public.savings_movements
  for select using (auth.uid() = user_id);
create policy savings_movements_insert_own on public.savings_movements
  for insert with check (auth.uid() = user_id);
create policy savings_movements_update_own on public.savings_movements
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy savings_movements_delete_own on public.savings_movements
  for delete using (auth.uid() = user_id);

-- PETS
alter table public.pets enable row level security;
alter table public.pets force row level security;
drop policy if exists pets_select_own on public.pets;
drop policy if exists pets_insert_own on public.pets;
drop policy if exists pets_update_own on public.pets;
drop policy if exists pets_delete_own on public.pets;
create policy pets_select_own on public.pets
  for select using (auth.uid() = user_id);
create policy pets_insert_own on public.pets
  for insert with check (auth.uid() = user_id);
create policy pets_update_own on public.pets
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy pets_delete_own on public.pets
  for delete using (auth.uid() = user_id);

-- PET_FOOD_PURCHASES
alter table public.pet_food_purchases enable row level security;
alter table public.pet_food_purchases force row level security;
drop policy if exists pet_food_purchases_select_own on public.pet_food_purchases;
drop policy if exists pet_food_purchases_insert_own on public.pet_food_purchases;
drop policy if exists pet_food_purchases_update_own on public.pet_food_purchases;
drop policy if exists pet_food_purchases_delete_own on public.pet_food_purchases;
create policy pet_food_purchases_select_own on public.pet_food_purchases
  for select using (auth.uid() = user_id);
create policy pet_food_purchases_insert_own on public.pet_food_purchases
  for insert with check (auth.uid() = user_id);
create policy pet_food_purchases_update_own on public.pet_food_purchases
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy pet_food_purchases_delete_own on public.pet_food_purchases
  for delete using (auth.uid() = user_id);

commit;
