-- Dar Al-Nakheel — full Supabase schema (idempotent).
-- Run the WHOLE file in the Supabase SQL Editor. Safe to re-run.
-- It creates the tables the app expects, enables RLS, and locks down the
-- two things the client must never control: profile roles and order totals.
-- To make someone an admin, run once in the SQL Editor (never from the app):
--   update public.profiles set role = 'admin' where email = 'you@example.com';


-- ---------------------------------------------------------------- profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null default '',
  full_name text not null default '',
  phone text not null default '',
  city text not null default '',
  address text not null default '',
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- products
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 200),
  title_en text not null default '',
  category text not null default '',
  script text not null default '',
  year text not null default '',
  base_price numeric(12, 2) not null check (base_price >= 0),
  dimensions text not null default '',
  paper text not null default '',
  ink text not null default '',
  edition text not null default '',
  excerpt text not null default '',
  font_class text not null default 'font-amiri',
  description text not null default '',
  description_en text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------ orders
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid references auth.users (id) on delete set null,
  customer_name text not null default '',
  customer_email text not null default '',
  customer_phone text not null default '',
  shipping_city text not null default '',
  shipping_address text not null default '',
  payment_method text not null default '',
  items jsonb not null default '[]'::jsonb
    check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 100),
  subtotal numeric(12, 2) not null check (subtotal >= 0),
  discount_amount numeric(12, 2) not null default 0
    check (discount_amount >= 0 and discount_amount <= subtotal),
  shipping_fee numeric(12, 2) not null default 0 check (shipping_fee >= 0),
  vat_amount numeric(12, 2) not null default 0 check (vat_amount >= 0),
  total_amount numeric(12, 2) not null check (total_amount >= 0),
  status text not null default 'pending_review'
    check (status in ('pending_review', 'in_production', 'shipped', 'completed', 'cancelled')),
  tracking_number text not null default '',
  admin_notes text not null default '',
  created_at timestamptz not null default now(),
  -- Totals must add up: total = subtotal - discount + shipping + VAT.
  check (abs(total_amount - (subtotal - discount_amount + shipping_fee + vat_amount)) < 0.02),
  -- VAT is 15% of the taxable amount (after discount, incl. shipping).
  check (abs(vat_amount - round((subtotal - discount_amount + shipping_fee) * 0.15, 2)) < 0.02),
  -- Discounts are capped at 20% no matter what code the client claims.
  check (discount_amount <= round(subtotal * 0.20, 2) + 0.01)
);

-- ------------------------------------------------------- commission requests
create table if not exists public.commission_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  customer_name text not null check (char_length(customer_name) between 1 and 120),
  customer_email text not null check (char_length(customer_email) between 3 and 200),
  customer_phone text not null default '' check (char_length(customer_phone) <= 40),
  project_type text not null default '' check (char_length(project_type) <= 120),
  preferred_font text not null default '' check (char_length(preferred_font) <= 120),
  suggested_paper text not null default '' check (char_length(suggested_paper) <= 120),
  artwork_size text not null default '' check (char_length(artwork_size) <= 120),
  deadline text not null default '' check (char_length(deadline) <= 60),
  custom_text text not null default '' check (char_length(custom_text) <= 4000),
  notes text not null default '' check (char_length(notes) <= 4000),
  status text not null default 'new' check (status in ('new', 'reviewed', 'quoted', 'closed')),
  created_at timestamptz not null default now()
);

-- --------------------------------------------------------- saved specimens
create table if not exists public.saved_specimens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null default '' check (char_length(title) <= 200),
  font_id text not null default '',
  font_name text not null default '',
  text_content text not null default '' check (char_length(text_content) <= 4000),
  font_size integer not null default 44 check (font_size between 10 and 200),
  tahmir_enabled boolean not null default true,
  dark_paper boolean not null default false,
  alignment text not null default 'center',
  line_height numeric(4, 2) not null default 1.85,
  letter_spacing numeric(5, 2) not null default 0,
  ink_color text not null default '',
  created_at timestamptz not null default now()
);

-- Columns added after first release (safe on existing databases).
alter table public.products add column if not exists title_en text not null default '';
alter table public.products add column if not exists year text not null default '';
alter table public.products add column if not exists dimensions text not null default '';
alter table public.products add column if not exists paper text not null default '';
alter table public.products add column if not exists ink text not null default '';
alter table public.products add column if not exists description_en text not null default '';
alter table public.saved_specimens add column if not exists alignment text not null default 'center';
alter table public.saved_specimens add column if not exists line_height numeric(4, 2) not null default 1.85;
alter table public.saved_specimens add column if not exists letter_spacing numeric(5, 2) not null default 0;
alter table public.saved_specimens add column if not exists ink_color text not null default '';

-- ------------------------------------------------------------- admin helper
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where profiles.id = auth.uid() and profiles.role = 'admin'
  );
$$;

-- Role and email can never be changed by the account owner through the API.
-- Only a direct SQL session (service role / SQL Editor) may promote admins.
create or replace function public.guard_profile_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.role <> 'customer' and auth.uid() is not null then
      new.role := 'customer';
    end if;
    return new;
  end if;
  if auth.uid() is not null and not public.is_admin() then
    new.role := old.role;
    new.email := old.email;
    new.id := old.id;
  end if;
  return new;
end;
$$;

drop trigger if exists guard_profile_role on public.profiles;
create trigger guard_profile_role
  before insert or update on public.profiles
  for each row execute function public.guard_profile_role();

-- New orders always start as pending_review, whatever the client sends.
create or replace function public.guard_new_order()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.status := 'pending_review';
    new.tracking_number := '';
    new.admin_notes := '';
    new.created_at := now();
    new.customer_email := coalesce(auth.jwt() ->> 'email', new.customer_email);
  end if;
  return new;
end;
$$;

drop trigger if exists guard_new_order on public.orders;
create trigger guard_new_order
  before insert on public.orders
  for each row execute function public.guard_new_order();

-- --------------------------------------------------------------------- RLS
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.commission_requests enable row level security;
alter table public.saved_specimens enable row level security;

drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile" on public.profiles
  for select to authenticated using (auth.uid() = id or public.is_admin());

drop policy if exists "Users insert own profile" on public.profiles;
create policy "Users insert own profile" on public.profiles
  for insert to authenticated
  with check (auth.uid() = id and role = 'customer');

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles
  for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Public read active products" on public.products;
create policy "Public read active products" on public.products
  for select to anon, authenticated
  using (is_active = true or public.is_admin());

drop policy if exists "Admins manage products" on public.products;
create policy "Admins manage products" on public.products
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Customers insert own orders" on public.orders;
create policy "Customers insert own orders" on public.orders
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Customers read own orders" on public.orders;
create policy "Customers read own orders" on public.orders
  for select to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Admins update orders" on public.orders;
create policy "Admins update orders" on public.orders
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Commission submissions" on public.commission_requests;
create policy "Commission submissions" on public.commission_requests
  for insert to anon, authenticated
  with check (user_id is null or auth.uid() = user_id);

drop policy if exists "Admins read commissions" on public.commission_requests;
create policy "Admins read commissions" on public.commission_requests
  for select to authenticated using (public.is_admin());

drop policy if exists "Admins update commissions" on public.commission_requests;
create policy "Admins update commissions" on public.commission_requests
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Users manage own specimens" on public.saved_specimens;
create policy "Users manage own specimens" on public.saved_specimens
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ------------------------------------------------- profile update / delete
-- Updates the caller's profile. Historical orders are intentionally NOT
-- rewritten: an issued order keeps the name/address it was placed with.
create or replace function public.update_own_profile_and_orders(
  p_full_name text,
  p_phone text,
  p_city text,
  p_address text
)
returns setof public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  account_id uuid := auth.uid();
  saved_profile public.profiles%rowtype;
begin
  if account_id is null then
    raise exception 'Authentication required';
  end if;

  update public.profiles
  set full_name = p_full_name, phone = p_phone, city = p_city, address = p_address
  where id = account_id
  returning * into saved_profile;

  if not found then
    insert into public.profiles (id, email, full_name, phone, city, address, role)
    values (
      account_id,
      coalesce(auth.jwt() ->> 'email', ''),
      p_full_name, p_phone, p_city, p_address,
      'customer'
    )
    returning * into saved_profile;
  end if;

  return next saved_profile;
end;
$$;

revoke all on function public.update_own_profile_and_orders(text, text, text, text)
  from public, anon;
grant execute on function public.update_own_profile_and_orders(text, text, text, text)
  to authenticated;

-- Deletes the account and personal data. Orders are anonymised, not erased,
-- so sales/tax records survive without the customer's identity.
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  account_id uuid := auth.uid();
begin
  if account_id is null then
    raise exception 'Authentication required';
  end if;

  update public.orders
  set customer_name = '', customer_email = '', customer_phone = '',
      shipping_address = ''
  where user_id = account_id;

  delete from public.saved_specimens where user_id = account_id;
  delete from public.commission_requests where user_id = account_id;
  delete from public.profiles where id = account_id;
  delete from auth.users where id = account_id;

  if not found then
    raise exception 'Account not found';
  end if;
end;
$$;

revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;

notify pgrst, 'reload schema';
