alter table public.riders add column if not exists plate text;
update public.riders set plate = 'KMD 123X' where name = 'Kamau' and plate is null;

alter table public.rides add column if not exists rider_id uuid references public.riders(id);
create index if not exists rides_rider_id_idx on public.rides (rider_id);

alter table public.riders enable row level security;
alter table public.rides enable row level security;

drop policy if exists "Guests can view available rider cards" on public.riders;
create policy "Guests can view available rider cards"
on public.riders for select to anon, authenticated
using (available is true);

drop policy if exists "Guests can request rides" on public.rides;
create policy "Guests can request rides"
on public.rides for insert to anon, authenticated
with check (
  status = 'requested'
  and rider_id is not null
  and price > 0
  and price <= 100000
  and length(btrim(passenger_name)) between 1 and 80
  and length(btrim(from_place)) between 1 and 180
  and length(btrim(to_place)) between 1 and 180
);

revoke all on public.riders from anon, authenticated;
grant select (id, name, lat, lng, available, plate) on public.riders to anon, authenticated;

revoke all on public.rides from anon, authenticated;
grant insert (passenger_name, from_place, to_place, price, status, rider_id) on public.rides to anon, authenticated;

