-- =============================================================================
-- Heimvis: household home address (starting point for transit routes)
--
-- Events with a location can show a public transport route. The trip starts
-- at the household's home address, set by an admin and visible to the
-- household's members (who live there anyway). The address is free text:
-- it is geocoded on demand by the transit-route Edge Function and no
-- coordinates are stored.
-- =============================================================================

alter table public.households
  add column home_address text
  check (home_address is null or char_length(btrim(home_address)) between 1 and 120);

-- Admins change it (households_update policy is admin-only).
grant update (home_address) on public.households to authenticated;
