-- Run this in your Supabase SQL editor to set up the database

-- Properties table
create table if not exists properties (
  id uuid primary key default gen_random_uuid(),
  address text not null,
  unit text,
  created_at timestamptz default now()
);

-- Tenants table (linked to Supabase auth users)
create table if not exists tenants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  property_id uuid references properties(id) on delete cascade,
  name text not null,
  email text not null,
  phone text,
  rent_amount numeric(10,2) not null,
  due_day int not null default 1,
  lease_start date,
  lease_end date,
  created_at timestamptz default now()
);

-- Payments table
create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references tenants(id) on delete cascade,
  amount numeric(10,2) not null,
  month int not null,          -- 1-12
  year int not null,
  paid_date date,
  stripe_payment_intent_id text,
  status text not null default 'pending',  -- pending, paid, failed
  notes text,
  created_at timestamptz default now(),
  unique(tenant_id, month, year)
);

-- Documents table (lease PDFs, etc.)
create table if not exists documents (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references tenants(id) on delete cascade,
  name text not null,
  storage_path text not null,
  uploaded_at timestamptz default now()
);

-- Row Level Security
alter table properties enable row level security;
alter table tenants enable row level security;
alter table payments enable row level security;
alter table documents enable row level security;

-- Owner can see everything (owner = authenticated user with role 'owner' in metadata)
create policy "Owner full access to properties" on properties
  for all using (
    (select raw_user_meta_data->>'role' from auth.users where id = auth.uid()) = 'owner'
  );

create policy "Owner full access to tenants" on tenants
  for all using (
    (select raw_user_meta_data->>'role' from auth.users where id = auth.uid()) = 'owner'
  );

create policy "Owner full access to payments" on payments
  for all using (
    (select raw_user_meta_data->>'role' from auth.users where id = auth.uid()) = 'owner'
  );

create policy "Owner full access to documents" on documents
  for all using (
    (select raw_user_meta_data->>'role' from auth.users where id = auth.uid()) = 'owner'
  );

-- Tenants can only see their own data
create policy "Tenant sees own record" on tenants
  for select using (user_id = auth.uid());

create policy "Tenant sees own payments" on payments
  for select using (
    tenant_id in (select id from tenants where user_id = auth.uid())
  );

create policy "Tenant sees own documents" on documents
  for select using (
    tenant_id in (select id from tenants where user_id = auth.uid())
  );

-- Seed your 6 properties (update addresses to match reality)
insert into properties (address) values
  ('Property 1 - Wilson NC'),
  ('Property 2 - Wilson NC'),
  ('Property 3 - Wilson NC'),
  ('Property 4 - Wilson NC'),
  ('Property 5 - Wilson NC'),
  ('Property 6 - Wilson NC')
on conflict do nothing;
