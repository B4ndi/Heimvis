-- Household home address: who may read and change it, and its length limits.
begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

insert into auth.users (id, email) values
  ('a0000000-0000-0000-0000-00000000000a', 'anne@test.no'),   -- admin, household A
  ('b0000000-0000-0000-0000-00000000000b', 'bjorn@test.no'),  -- member, household A
  ('c0000000-0000-0000-0000-00000000000c', 'cato@test.no');   -- admin, household B

create function pg_temp.as_user(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  select set_config('role', 'authenticated', true);
$$;
create function pg_temp.as_admin() returns void language sql as $$
  select set_config('role', 'postgres', true);
  select set_config('request.jwt.claims', '', true);
$$;
grant execute on function pg_temp.as_user(uuid), pg_temp.as_admin() to anon, authenticated;
create temp table ids (k text primary key, v uuid);
grant select, insert on ids to authenticated;
create temp table codeA (code text);
grant select, insert on codeA to authenticated;
create function pg_temp.id(key text) returns uuid language sql stable as $$ select v from ids where k = key $$;
grant execute on function pg_temp.id(text) to authenticated;

select pg_temp.as_user('a0000000-0000-0000-0000-00000000000a');
insert into ids values ('hhA', public.create_household('A'));
insert into codeA select code from public.create_invite(pg_temp.id('hhA'));
select pg_temp.as_user('b0000000-0000-0000-0000-00000000000b');
select public.join_household((select code from codeA));
select pg_temp.as_user('c0000000-0000-0000-0000-00000000000c');
insert into ids values ('hhB', public.create_household('B'));

-- ============================================================ the column ----
select pg_temp.as_user('a0000000-0000-0000-0000-00000000000a');
select is((select home_address from households where id = pg_temp.id('hhA')), null, 'no address by default');
update households set home_address = 'Thorvald Meyers gate 1, Oslo' where id = pg_temp.id('hhA');
select is((select home_address from households where id = pg_temp.id('hhA')), 'Thorvald Meyers gate 1, Oslo',
          'admin can set it');
select throws_ok($$ update households set home_address = repeat('x', 121) where id = pg_temp.id('hhA') $$,
                 '23514', null, 'over 120 characters rejected');
select throws_ok($$ update households set home_address = '   ' where id = pg_temp.id('hhA') $$,
                 '23514', null, 'blank address rejected (use null to clear)');

select pg_temp.as_user('b0000000-0000-0000-0000-00000000000b');
select is((select home_address from households where id = pg_temp.id('hhA')), 'Thorvald Meyers gate 1, Oslo',
          'member can read it');
update households set home_address = 'Elsewhere 2' where id = pg_temp.id('hhA');
select is((select home_address from households where id = pg_temp.id('hhA')), 'Thorvald Meyers gate 1, Oslo',
          'member cannot change it');

-- ================================================== other households ----
select pg_temp.as_user('c0000000-0000-0000-0000-00000000000c');
select is((select count(*)::int from households where id = pg_temp.id('hhA')), 0,
          'outsider cannot read the address');
update households set home_address = 'Hijacked 3' where id = pg_temp.id('hhA');
select pg_temp.as_admin();
select is((select home_address from households where id = pg_temp.id('hhA')), 'Thorvald Meyers gate 1, Oslo',
          'admin of another household cannot change it');
select ok(not has_column_privilege('anon', 'public.households', 'home_address', 'select'),
          'anon cannot read addresses');

select * from finish();
rollback;
