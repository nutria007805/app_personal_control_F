-- Mi Finanzas - 0001_init_schema.sql
-- Ejecutar en Supabase SQL Editor (proyecto NUEVO e independiente).
-- Crea tablas, constraints, índices y triggers para sincronización offline-first.
-- IMPORTANTE: ejecutar antes de 0002_rls_policies.sql.

begin;

create extension if not exists pgcrypto;

-- =========================
-- Utilidades
-- =========================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  if new.version is null or new.version <= old.version then
    new.version = old.version + 1;
  end if;
  return new;
end;
$$;

-- =========================
-- Perfiles (1 por usuario)
-- =========================
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text,
  theme text not null default 'dark' check (theme in ('dark', 'light')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version integer not null default 1 check (version >= 1)
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- =========================
-- Cuentas
-- =========================
create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  type text not null default 'cash' check (type in ('cash', 'bank', 'other')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version integer not null default 1 check (version >= 1),
  deleted_at timestamptz
);

create index if not exists idx_accounts_user_updated_at on public.accounts (user_id, updated_at);
create index if not exists idx_accounts_user_active on public.accounts (user_id, is_active) where deleted_at is null;

drop trigger if exists trg_accounts_updated_at on public.accounts;
create trigger trg_accounts_updated_at
before update on public.accounts
for each row execute function public.set_updated_at();

-- =========================
-- Categorías
-- =========================
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  kind text not null default 'expense' check (kind in ('expense', 'income', 'both')),
  color text,
  icon text,
  is_system boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version integer not null default 1 check (version >= 1),
  deleted_at timestamptz
);

create index if not exists idx_categories_user_updated_at on public.categories (user_id, updated_at);
create index if not exists idx_categories_user_kind on public.categories (user_id, kind) where deleted_at is null;

drop trigger if exists trg_categories_updated_at on public.categories;
create trigger trg_categories_updated_at
before update on public.categories
for each row execute function public.set_updated_at();

-- =========================
-- Ingresos
-- =========================
create table if not exists public.incomes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  account_id uuid references public.accounts(id) on delete set null,
  category_id uuid references public.categories(id) on delete set null,
  expected_amount integer not null default 0 check (expected_amount >= 0),
  actual_amount integer check (actual_amount is null or actual_amount >= 0),
  date date not null,
  status text not null default 'expected' check (status in ('expected', 'confirmed', 'cancelled')),
  source text not null default 'other' check (source in ('salary', 'other')),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version integer not null default 1 check (version >= 1),
  deleted_at timestamptz
);

create index if not exists idx_incomes_user_updated_at on public.incomes (user_id, updated_at);
create index if not exists idx_incomes_user_date on public.incomes (user_id, date);
create index if not exists idx_incomes_user_status on public.incomes (user_id, status) where deleted_at is null;

drop trigger if exists trg_incomes_updated_at on public.incomes;
create trigger trg_incomes_updated_at
before update on public.incomes
for each row execute function public.set_updated_at();

-- =========================
-- Reservas (obligaciones apartadas; NO son gasto pagado)
-- =========================
create table if not exists public.reserves (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  category_id uuid references public.categories(id) on delete set null,
  target_amount integer not null default 0 check (target_amount >= 0),
  funded_amount integer not null default 0 check (funded_amount >= 0),
  due_date date,
  status text not null default 'active' check (status in ('active', 'funded', 'paid', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version integer not null default 1 check (version >= 1),
  deleted_at timestamptz
);

create index if not exists idx_reserves_user_updated_at on public.reserves (user_id, updated_at);
create index if not exists idx_reserves_user_status on public.reserves (user_id, status) where deleted_at is null;

drop trigger if exists trg_reserves_updated_at on public.reserves;
create trigger trg_reserves_updated_at
before update on public.reserves
for each row execute function public.set_updated_at();

-- =========================
-- Movimientos de reserva (aportes/liberaciones)
-- =========================
create table if not exists public.reserve_movements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  reserve_id uuid not null references public.reserves(id) on delete cascade,
  type text not null check (type in ('fund', 'release')),
  amount integer not null check (amount > 0),
  date date not null,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version integer not null default 1 check (version >= 1),
  deleted_at timestamptz
);

create index if not exists idx_reserve_movements_user_updated_at on public.reserve_movements (user_id, updated_at);
create index if not exists idx_reserve_movements_user_date on public.reserve_movements (user_id, date);
create index if not exists idx_reserve_movements_reserve on public.reserve_movements (reserve_id) where deleted_at is null;

drop trigger if exists trg_reserve_movements_updated_at on public.reserve_movements;
create trigger trg_reserve_movements_updated_at
before update on public.reserve_movements
for each row execute function public.set_updated_at();

-- =========================
-- Gastos
-- =========================
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  account_id uuid references public.accounts(id) on delete set null,
  category_id uuid references public.categories(id) on delete set null,
  reserve_id uuid references public.reserves(id) on delete set null,
  amount integer not null check (amount > 0),
  date date not null,
  description text not null default '',
  note text,
  is_reserve_payment boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version integer not null default 1 check (version >= 1),
  deleted_at timestamptz
);

create index if not exists idx_expenses_user_updated_at on public.expenses (user_id, updated_at);
create index if not exists idx_expenses_user_date on public.expenses (user_id, date);
create index if not exists idx_expenses_user_category on public.expenses (user_id, category_id) where deleted_at is null;

drop trigger if exists trg_expenses_updated_at on public.expenses;
create trigger trg_expenses_updated_at
before update on public.expenses
for each row execute function public.set_updated_at();

-- =========================
-- Presupuestos mensuales
-- =========================
create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  month text not null check (month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  limit_amount integer not null check (limit_amount >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version integer not null default 1 check (version >= 1),
  deleted_at timestamptz
);

create unique index if not exists uq_budgets_user_category_month
  on public.budgets (user_id, category_id, month)
  where deleted_at is null;
create index if not exists idx_budgets_user_updated_at on public.budgets (user_id, updated_at);
create index if not exists idx_budgets_user_month on public.budgets (user_id, month) where deleted_at is null;

drop trigger if exists trg_budgets_updated_at on public.budgets;
create trigger trg_budgets_updated_at
before update on public.budgets
for each row execute function public.set_updated_at();

-- =========================
-- Objetivos de ahorro
-- =========================
create table if not exists public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  target_amount integer not null check (target_amount >= 0),
  current_amount integer not null default 0 check (current_amount >= 0),
  start_date date not null default current_date,
  target_date date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version integer not null default 1 check (version >= 1),
  deleted_at timestamptz
);

create index if not exists idx_savings_goals_user_updated_at on public.savings_goals (user_id, updated_at);
create index if not exists idx_savings_goals_user_active on public.savings_goals (user_id, is_active) where deleted_at is null;

drop trigger if exists trg_savings_goals_updated_at on public.savings_goals;
create trigger trg_savings_goals_updated_at
before update on public.savings_goals
for each row execute function public.set_updated_at();

-- =========================
-- Movimientos de ahorro
-- =========================
create table if not exists public.savings_movements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid not null references public.savings_goals(id) on delete cascade,
  account_id uuid references public.accounts(id) on delete set null,
  type text not null check (type in ('deposit', 'withdrawal')),
  amount integer not null check (amount > 0),
  date date not null,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version integer not null default 1 check (version >= 1),
  deleted_at timestamptz
);

create index if not exists idx_savings_movements_user_updated_at on public.savings_movements (user_id, updated_at);
create index if not exists idx_savings_movements_user_date on public.savings_movements (user_id, date);
create index if not exists idx_savings_movements_goal on public.savings_movements (goal_id) where deleted_at is null;

drop trigger if exists trg_savings_movements_updated_at on public.savings_movements;
create trigger trg_savings_movements_updated_at
before update on public.savings_movements
for each row execute function public.set_updated_at();

-- =========================
-- Mascotas
-- =========================
create table if not exists public.pets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  monthly_reference integer not null default 0 check (monthly_reference >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version integer not null default 1 check (version >= 1),
  deleted_at timestamptz
);

create index if not exists idx_pets_user_updated_at on public.pets (user_id, updated_at);

drop trigger if exists trg_pets_updated_at on public.pets;
create trigger trg_pets_updated_at
before update on public.pets
for each row execute function public.set_updated_at();

-- =========================
-- Compras de alimento de mascotas
-- =========================
create table if not exists public.pet_food_purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  pet_id uuid not null references public.pets(id) on delete cascade,
  amount integer not null check (amount >= 0),
  quantity_label text,
  purchase_date date not null,
  duration_months integer not null default 1 check (duration_months > 0),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version integer not null default 1 check (version >= 1),
  deleted_at timestamptz
);

create index if not exists idx_pet_food_purchases_user_updated_at on public.pet_food_purchases (user_id, updated_at);
create index if not exists idx_pet_food_purchases_user_date on public.pet_food_purchases (user_id, purchase_date);
create index if not exists idx_pet_food_purchases_pet on public.pet_food_purchases (pet_id) where deleted_at is null;

drop trigger if exists trg_pet_food_purchases_updated_at on public.pet_food_purchases;
create trigger trg_pet_food_purchases_updated_at
before update on public.pet_food_purchases
for each row execute function public.set_updated_at();

commit;
