-- finalize_sale: stock, totals, profit per item and installments of the tab (caderninho).
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(18);

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
values ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
        'ana@example.com', '{"store_name":"Boutique Rosé","store_slug":"boutique-rose","profit_percent":"35"}', now(), now());

create temp table f as
with st as (select id from stores where slug = 'boutique-rose'),
     c as (select id from consignments where store_id = (select id from st)),
     p1 as (insert into products (store_id, consignment_id, name, price)
            select (select id from st), (select id from c), 'Conjunto Renda', 100 returning id),
     p2 as (insert into products (store_id, consignment_id, name, price)
            select (select id from st), (select id from c), 'Calcinha Cetim', 50 returning id),
     p3 as (insert into products (store_id, consignment_id, name, price)
            select (select id from st), (select id from c), 'Camisola Seda', 100 returning id),
     v1 as (insert into product_variants (product_id, store_id, size, barcode, stock)
            select (select id from p1), (select id from st), 'M', '789001', 2 returning id),
     v2 as (insert into product_variants (product_id, store_id, size, barcode, stock)
            select (select id from p2), (select id from st), 'G', '789002', 1 returning id),
     v3 as (insert into product_variants (product_id, store_id, size, barcode, stock)
            select (select id from p3), (select id from st), 'P', '789003', 5 returning id)
select (select id from st) as store, (select id from c) as consignment,
       (select id from v1) as v1, (select id from v2) as v2, (select id from v3) as v3;
grant select on f to authenticated;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

-- a pix sale with two pieces of one size and one of another
create temp table s1 as
select finalize_sale(jsonb_build_array(
         jsonb_build_object('variant_id', (select v1 from f), 'quantity', 2),
         jsonb_build_object('variant_id', (select v2 from f))), 'pix') as id;

select results_eq(
  $$ select total, profit, payment_method, paid, installments, consignment_id from sales where id = (select id from s1) $$,
  $$ select 250.00::numeric(10,2), 87.50::numeric(10,2), 'pix'::text, true, 1, (select consignment from f) $$,
  'pix sale: total, profit (35%), paid and consignment');
select results_eq(
  $$ select product_name, size, quantity, profit from sale_items where sale_id = (select id from s1) order by profit desc $$,
  $$ values ('Conjunto Renda'::text, 'M'::text, 2, 70.00::numeric(10,2)), ('Calcinha Cetim', 'G', 1, 17.50) $$,
  'sale items keep name, size, quantity and profit');
select results_eq(
  $$ select stock, sold from product_variants where id = (select v1 from f) $$,
  $$ values (0, 2) $$,
  'stock goes down and sold goes up');

-- errors
select throws_like(
  format($$ select finalize_sale('[{"variant_id":"%s"}]', 'pix') $$, (select v2 from f)),
  'Sem estoque%', 'cannot sell a piece out of stock');
select throws_like($$ select finalize_sale('[]', 'pix') $$, 'Nenhuma peça%', 'cannot finalize an empty sale');
select throws_like(
  format($$ select finalize_sale('[{"variant_id":"%s"}]', 'fiado') $$, (select v3 from f)),
  'Forma de pagamento inválida%', 'old payment code is rejected');
select throws_like(
  format($$ select finalize_sale('[{"variant_id":"%s"}]', 'tab') $$, (select v3 from f)),
  'Caderninho: informe o nome%', 'tab needs the customer name');
select throws_like(
  format($$ select finalize_sale('[{"variant_id":"%s"}]', 'tab', 1, 'Juliana', '123') $$, (select v3 from f)),
  'WhatsApp da cliente inválido%', 'tab rejects an invalid WhatsApp');
select lives_ok(
  format($$ select finalize_sale('[{"variant_id":"%s"}]', 'card') $$, (select v3 from f)), 'card is accepted');
select lives_ok(
  format($$ select finalize_sale('[{"variant_id":"%s"}]', 'cash') $$, (select v3 from f)), 'cash is accepted');

-- a tab sale in 3 installments, first due date chosen
create temp table s2 as
select finalize_sale(
  jsonb_build_array(jsonb_build_object('variant_id', (select v3 from f))),
  'tab', 3, '  Juliana Costa ', '(42) 99999-1111', '2027-01-10', false, true) as id;

select results_eq(
  $$ select payment_method, paid, installments, customer_name, customer_whatsapp, auto_reminders
       from sales where id = (select id from s2) $$,
  $$ values ('tab'::text, false, 3, 'Juliana Costa'::text, '5542999991111'::text, true) $$,
  'tab sale is unpaid and keeps the customer');
select results_eq(
  $$ select number, total_installments, amount, due_on from installments where sale_id = (select id from s2) order by number $$,
  $$ values (1, 3, 33.33::numeric(10,2), '2027-01-10'::date), (2, 3, 33.33, '2027-02-10'), (3, 3, 33.34, '2027-03-10') $$,
  'installments split the total and are due monthly');

-- due dates spread until the consignment return date
create temp table s3 as
select finalize_sale(
  jsonb_build_array(jsonb_build_object('variant_id', (select v3 from f))),
  'tab', 2, 'Larissa', null, null, true, true) as id;
select is(
  (select max(due_on) from installments where sale_id = (select id from s3)),
  (select return_by from consignments where id = (select consignment from f)),
  'by consignment: the last installment is due on the return date');
select is((select auto_reminders from sales where id = (select id from s3)), false,
  'no automatic reminders without WhatsApp');

-- paying every installment marks the sale as paid
update installments set paid_at = now() where sale_id = (select id from s2) and number < 3;
select is((select paid from sales where id = (select id from s2)), false, 'still unpaid with one installment open');
update installments set paid_at = now() where sale_id = (select id from s2);
select is((select paid from sales where id = (select id from s2)), true, 'paid when every installment is paid');
update installments set paid_at = null where sale_id = (select id from s2) and number = 1;
select is((select paid from sales where id = (select id from s2)), false, 'undoing a payment reopens the sale');

reset role;
select is((select stock from product_variants where id = (select v3 from f)), 1, 'four of the five pieces were sold');

select * from finish();
rollback;
