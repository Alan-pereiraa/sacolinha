-- Dados de exemplo (supabase/seed.sql): a loja Boutique Rosé para desenvolver e testar localmente.
begin;
select plan(12);

select is((select count(*)::int from auth.users where email = 'demo@sacolinha.app'), 1, 'seed: usuária demo existe');
select is(
  (select count(*)::int from auth.identities i join auth.users u on u.id = i.user_id
    where u.email = 'demo@sacolinha.app' and i.provider = 'email'),
  1, 'seed: usuária demo tem identidade de e-mail (consegue entrar com senha)');
select ok(
  (select encrypted_password = extensions.crypt('sacolinha123', encrypted_password) from auth.users where email = 'demo@sacolinha.app'),
  'seed: senha da usuária demo é sacolinha123');

select is(
  (select s.name from public.stores s join auth.users u on u.id = s.owner_id where u.email = 'demo@sacolinha.app'),
  'Boutique Rosé', 'seed: a loja da usuária demo é a Boutique Rosé');
select is((select slug from public.stores where name = 'Boutique Rosé'), 'boutique-rose', 'seed: slug boutique-rose');

select is((select count(*)::int from public.suppliers s join public.stores l on l.id = s.store_id where l.slug = 'boutique-rose'), 2,
  'seed: 2 empresas');
select is((select count(*)::int from public.consignments c join public.stores l on l.id = c.store_id
  where l.slug = 'boutique-rose' and c.status = 'open'), 2, 'seed: 2 sacolas abertas');
select is((select count(*)::int from public.products p join public.stores l on l.id = p.store_id where l.slug = 'boutique-rose'), 8,
  'seed: 8 peças');
select ok((select count(*) from public.product_variants v join public.stores l on l.id = v.store_id
  where l.slug = 'boutique-rose' and v.barcode is not null) >= 20, 'seed: tamanhos com código de barras');
select is((select count(*)::int from public.sales s join public.stores l on l.id = s.store_id where l.slug = 'boutique-rose'), 7,
  'seed: 7 vendas');
select is(
  (select array_agg(payment_method order by payment_method)::text[] from (select distinct payment_method from public.sales) x),
  array['card','cash','pix','tab'], 'seed: vendas com todas as formas de pagamento');
select ok(
  (select count(*) from public.installments i join public.stores l on l.id = i.store_id
    where l.slug = 'boutique-rose' and i.paid_at is null and i.due_on < current_date) >= 1,
  'seed: caderninho com parcela atrasada (para testar a cobrança)');

select * from finish();
rollback;
