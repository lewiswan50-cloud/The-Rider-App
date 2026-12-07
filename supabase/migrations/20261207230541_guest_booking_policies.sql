-- Add only the nullable fields needed by guest booking.
alter table public.riders
  add column if not exists plate text;

alter table public.rides
  add column if not exists rider_id uuid references public.riders(id);

create index if not exists rides_rider_id_idx
  on public.rides (rider_id);

-- Fill Kamau's plate only if it is still empty.
update public.riders
set plate = 'KMD 123X'
where name = 'Kamau'
  and lat = -1.148
  and lng = 36.961
  and plate is null;

-- Create each policy only if it does not already exist.
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'riders'
      and policyname = 'Guests can view available rider cards'
  ) then
    create policy "Guests can view available rider cards"
      on public.riders for select
      to anon, authenticated
      using (available is true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'rides'
      and policyname = 'Guests can request rides'
  ) then
    create policy "Guests can request rides"
      on public.rides for insert
      to anon, authenticated
      with check (
        status = 'requested'
        and rider_id is not null
        and price > 0
        and price <= 100000
        and length(btrim(passenger_name)) between 1 and 80
        and length(btrim(from_place)) between 1 and 180
        and length(btrim(to_place)) between 1 and 180
      );
  end if;
end
$$;

-- Remove broad table permissions, then grant only the guest actions needed.
revoke all privileges on table public.riders, public.rides
  from anon, authenticated;

grant select (id, name, lat, lng, available, plate)
  on public.riders to anon, authenticated;

grant insert (passenger_name, from_place, to_place, price, status, rider_id)
  on public.rides to anon, authenticated;

