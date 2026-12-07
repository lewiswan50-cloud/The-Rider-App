create table public.riders (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  lat double precision not null,
  lng double precision not null,
  available boolean not null default false
);

create table public.rides (
  id uuid primary key default gen_random_uuid(),
  passenger_name text not null,
  from_place text not null,
  to_place text not null,
  price numeric(10,2) not null default 0,
  status text not null default 'requested'
);

alter table public.riders enable row level security;
alter table public.rides enable row level security;

