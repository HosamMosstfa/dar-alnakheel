-- Run this in the Supabase SQL Editor for Dar Al-Nakheel.
-- This configures row-level security and the authenticated account deletion RPC.

alter table public.orders enable row level security;
alter table public.saved_specimens enable row level security;
alter table public.commission_requests enable row level security;
alter table public.products enable row level security;
alter table public.profiles enable row level security;

drop policy if exists "Customers insert own orders" on public.orders;
create policy "Customers insert own orders"
on public.orders for insert to authenticated
with check (auth.uid() = user_id);

drop policy if exists "Customers read own orders" on public.orders;
create policy "Customers read own orders"
on public.orders for select to authenticated
using (
  auth.uid() = user_id
  or exists (
    select 1 from public.profiles
    where profiles.id = auth.uid() and profiles.role = 'admin'
  )
);

drop policy if exists "Admins update orders" on public.orders;
create policy "Admins update orders"
on public.orders for update to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid() and profiles.role = 'admin'
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid() and profiles.role = 'admin'
  )
);

drop policy if exists "Users manage own specimens" on public.saved_specimens;
create policy "Users manage own specimens"
on public.saved_specimens for all to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Commission submissions" on public.commission_requests;
create policy "Commission submissions"
on public.commission_requests for insert
to anon, authenticated
with check (user_id is null or auth.uid() = user_id);

drop policy if exists "Public read active products" on public.products;
create policy "Public read active products"
on public.products for select
to anon, authenticated
using (is_active = true);

drop policy if exists "Admins manage products" on public.products;
create policy "Admins manage products"
on public.products for all to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid() and profiles.role = 'admin'
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid() and profiles.role = 'admin'
  )
);

drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile"
on public.profiles for select to authenticated
using (auth.uid() = id);

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile"
on public.profiles for update to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

drop policy if exists "Users insert own profile" on public.profiles;
create policy "Users insert own profile"
on public.profiles for insert to authenticated
with check (auth.uid() = id);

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
  set
    full_name = p_full_name,
    phone = p_phone,
    city = p_city,
    address = p_address
  where id = account_id
  returning * into saved_profile;

  if not found then
    insert into public.profiles (
      id, email, full_name, phone, city, address, role
    )
    values (
      account_id,
      coalesce(auth.jwt() ->> 'email', ''),
      p_full_name,
      p_phone,
      p_city,
      p_address,
      'customer'
    )
    returning * into saved_profile;
  end if;

  update public.orders
  set
    customer_name = p_full_name,
    customer_email = coalesce(auth.jwt() ->> 'email', saved_profile.email),
    customer_phone = p_phone,
    shipping_city = p_city,
    shipping_address = p_address
  where user_id = account_id;

  return next saved_profile;
end;
$$;

revoke all on function public.update_own_profile_and_orders(text, text, text, text)
  from public, anon;
grant execute on function public.update_own_profile_and_orders(text, text, text, text)
  to authenticated;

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

  delete from public.orders where user_id = account_id;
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
