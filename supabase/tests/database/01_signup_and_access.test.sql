-- Signup trigger and row level security between stores.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(22);

create function pg_temp.new_user(p_email text, p_meta jsonb) returns uuid
language sql as $$
  insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
  values (gen_random_uuid(), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
          p_email, p_meta, now(), now())
  returning id
$$;

create temp table ids as
select pg_temp.new_user('ana@example.com', jsonb_build_object(
         'store_name', 'Boutique Rosé', 'store_slug', 'Boutique-Rose', 'city', 'Ponta Grossa',
         'whatsapp', '(42) 99999-0000', 'theme', 'rose', 'supplier_name', 'Lingerie Bella',
         'consignment_received_on', '2026-12-01', 'consignment_days', '45', 'profit_percent', '35')) as ana,
       pg_temp.new_user('bia@example.com', jsonb_build_object('store_name', 'Loja B', 'store_slug', 'loja-b')) as bia,
       pg_temp.new_user('someone@example.com', '{}'::jsonb) as no_store;
grant select on ids to authenticated, anon;

-- signup creates store, supplier and the first consignment
select is((select slug from stores where owner_id = (select ana from ids)), 'boutique-rose', 'slug is lower-cased');
select is((select whatsapp from stores where owner_id = (select ana from ids)), '42999990000', 'whatsapp keeps only digits');
select is((select theme from stores where owner_id = (select ana from ids)), 'rose', 'theme comes from signup');
select is((select count(*)::int from stores where owner_id = (select no_store from ids)), 0, 'no store without store_slug');

select results_eq(
  $$ select s.name, s.profit_percent, s.term_days from suppliers s join stores st on st.id = s.store_id
      where st.owner_id = (select ana from ids) $$,
  $$ values ('Lingerie Bella'::text, 35.00::numeric(5,2), 45) $$,
  'supplier is created with the signup profit and term');

select results_eq(
  $$ select c.name, c.status, c.received_on, c.return_by, c.profit_percent, c.supplier_id is not null
       from consignments c join stores st on st.id = c.store_id where st.owner_id = (select ana from ids) $$,
  $$ values ('Sacola de Dezembro'::text, 'open'::text, '2026-12-01'::date, '2027-01-15'::date, 35.00::numeric(5,2), true) $$,
  'first consignment is open and tied to the supplier');

select is((select theme from stores where owner_id = (select bia from ids)), 'rose', 'theme defaults to rose');

-- check constraints use English codes
select throws_ok($$ update stores set theme = 'rosa' $$, '23514', null, 'old theme code is rejected');
select throws_ok($$ update consignments set status = 'aberta' $$, '23514', null, 'old status code is rejected');
select lives_ok($$ update stores set font = 'romantic', photo_shape = 'soft' where slug = 'loja-b' $$, 'English font and shape codes');

-- slug availability
select is(is_slug_available('boutique-rose'), false, 'taken slug');
select is(is_slug_available('nova-loja'), true, 'free slug');

-- a product for Bia, to check that Ana cannot see it
insert into products (store_id, name, price, visible)
select id, 'Peça escondida', 10, false from stores where slug = 'loja-b';
insert into products (store_id, name, price, visible)
select id, 'Peça da vitrine', 10, true from stores where slug = 'loja-b';

-- as Ana
set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', (select ana from ids), 'role', 'authenticated')::text, true);

select is(my_store_id(), (select id from stores where slug = 'boutique-rose'), 'my_store_id is Ana''s store');
select is((select count(*)::int from consignments), 1, 'Ana sees only her consignment');
select is((select count(*)::int from suppliers), 1, 'Ana sees only her supplier');
select is((select count(*)::int from products where name = 'Peça escondida'), 0, 'hidden product of another store is invisible');
select is((select count(*)::int from sales), 0, 'Ana sees no sales of other stores');
select throws_ok(
  $$ insert into products (store_id, name, price) select id, 'Invasão', 1 from stores where slug = 'loja-b' $$,
  '42501', null, 'Ana cannot add products to another store');
update stores set name = 'Hackeada' where slug = 'loja-b';
reset role;
select is((select name from stores where slug = 'loja-b'), 'Loja B', 'Ana cannot rename another store');

-- as an anonymous visitor (the public storefront)
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select name from stores where slug = 'boutique-rose'), 'Boutique Rosé', 'visitor reads the store name');
select throws_ok($$ select wa_instance from stores $$, '42501', null, 'visitor cannot read WhatsApp integration columns');
select is((select count(*)::int from products where store_id = (select id from stores where slug = 'loja-b')), 1,
  'visitor sees only visible products');
reset role;

select * from finish();
rollback;
