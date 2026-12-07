insert into public.riders (name, phone, lat, lng, available)
select seed.name, null, seed.lat, seed.lng, true
from (values
  ('Kamau', -1.148::double precision, 36.961::double precision),
  ('Otis', -1.105::double precision, 37.014::double precision)
) as seed(name, lat, lng)
where not exists (
  select 1
  from public.riders as existing
  where existing.name = seed.name
    and existing.lat = seed.lat
    and existing.lng = seed.lng
);

