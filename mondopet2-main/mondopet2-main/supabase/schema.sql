-- MONDOPET 2.0 initial schema
-- Run only in the NEW mondopet2 Supabase project.
create extension if not exists pgcrypto;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  category text not null check (category in ('Thức Ăn','Ăn Vặt','Combo sản phẩm')),
  description text not null default '',
  species text[] not null default array['Chó','Mèo'],
  emoji text default '🐾',
  badge text,
  is_active boolean not null default true,
  sort_order integer not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  sku text unique,
  name text not null,
  weight_grams integer,
  price integer not null check (price >= 0),
  compare_at_price integer check (compare_at_price is null or compare_at_price >= price),
  stock integer not null default 0 check (stock >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  phone text unique not null,
  full_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text unique not null,
  customer_id uuid references public.customers(id),
  customer_name text not null,
  customer_phone text not null,
  shipping_address text not null,
  customer_note text,
  payment_method text not null check (payment_method in ('COD','BANK')),
  payment_status text not null default 'unpaid',
  order_status text not null default 'pending',
  subtotal integer not null check (subtotal >= 0),
  discount_total integer not null default 0,
  shipping_fee integer not null default 0,
  total integer not null check (total >= 0),
  tracking_code text,
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id),
  variant_id uuid references public.product_variants(id),
  product_name text not null,
  variant_name text not null,
  sku text,
  quantity integer not null check (quantity > 0),
  unit_price integer not null check (unit_price >= 0),
  line_total integer not null check (line_total >= 0)
);

create table if not exists public.admin_users (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Quản trị viên',
  role text not null default 'owner' check (role in ('owner','staff')),
  created_at timestamptz not null default now()
);

alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.admin_users enable row level security;

-- Public storefront can read active products and active variants only.
drop policy if exists "Public read active products" on public.products;
create policy "Public read active products" on public.products for select using (is_active = true);
drop policy if exists "Public read active variants" on public.product_variants;
create policy "Public read active variants" on public.product_variants for select using (is_active = true);

-- No public insert/update/delete policies are intentionally created for orders,
-- customers, stock, or admin tables. Production checkout must use a validated
-- server-side Edge Function/RPC with rate limits and atomic stock reservation.


-- Admin authorization helper. SECURITY DEFINER avoids recursive RLS checks
-- when policies read admin_users.
create or replace function public.is_mondo_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users
    where id = auth.uid()
  );
$$;

revoke all on function public.is_mondo_admin() from public;
grant execute on function public.is_mondo_admin() to authenticated;

-- An authenticated user can only read their own admin membership row.
drop policy if exists "Admin reads own membership" on public.admin_users;
create policy "Admin reads own membership"
on public.admin_users for select to authenticated
using (id = auth.uid());

-- Only an already-authorized admin can manage catalog records.
drop policy if exists "Admins manage products" on public.products;
create policy "Admins manage products"
on public.products for all to authenticated
using (public.is_mondo_admin())
with check (public.is_mondo_admin());

drop policy if exists "Admins manage variants" on public.product_variants;
create policy "Admins manage variants"
on public.product_variants for all to authenticated
using (public.is_mondo_admin())
with check (public.is_mondo_admin());

-- Admin-only read access to operational data. No public customer/order access.
drop policy if exists "Admins read customers" on public.customers;
create policy "Admins read customers"
on public.customers for select to authenticated
using (public.is_mondo_admin());

drop policy if exists "Admins read orders" on public.orders;
create policy "Admins read orders"
on public.orders for select to authenticated
using (public.is_mondo_admin());

drop policy if exists "Admins read order items" on public.order_items;
create policy "Admins read order items"
on public.order_items for select to authenticated
using (public.is_mondo_admin());

-- Admin order updates are intentionally not enabled yet. Order workflow will
-- be added with audited server-side actions in a later migration.

-- Initial product data is intentionally NOT seeded: add the shop's real SKUs,
-- variant weights, prices and stock through the admin after authorization.
