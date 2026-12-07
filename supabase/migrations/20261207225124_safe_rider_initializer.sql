create table if not exists public.riders (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  lat double precision not null,
  lng double precision not null,
  available boolean not null default false
);

create table if not exists public.rides (
  id uuid primary key default gen_random_uuid(),
  passenger_name text not null,
  from_place text not null,
  to_place text not null,
  price numeric(10,2) not null default 0,
  status text not null default 'requested'
);

insert into public.riders (name, phone, lat, lng, available)
select 'Kamau', null, -1.148, 36.961, true
where not exists (
  select 1 from public.riders
  where name = 'Kamau' and lat = -1.148 and lng = 36.961
);

insert into public.riders (name, phone, lat, lng, available)
select 'Otis', null, -1.105, 37.014, true
where not exists (
  select 1 from public.riders
  where name = 'Otis' and lat = -1.105 and lng = 37.014
);

