-- Coordinates for event addresses, geocoded server-side when events are saved.
-- Public reads keep using the existing "public can read published events"
-- policy and table-level select grant from 0012_security_hardening.sql.
alter table public.events
add column if not exists lat double precision,
add column if not exists lng double precision;
