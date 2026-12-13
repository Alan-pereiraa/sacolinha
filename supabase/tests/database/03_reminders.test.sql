-- Daily reminders of the tab (cron): secret check, what is due today and recording a reminder.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(9);

insert into private.config (key, value)
values ('cron_hash', encode(extensions.digest('s3cret', 'sha256'), 'hex'))
on conflict (key) do update set value = excluded.value;

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
values ('22222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
        'ana@example.com', '{"store_name":"Boutique Rosé","store_slug":"boutique-rose"}', now(), now());
update stores set wa_instance = 'inst-rose', reminder_days_before = 2, reminder_repeat_days = 3,
                  reminder_max_overdue = 2, pix_key = 'ana@pix'
 where slug = 'boutique-rose';

create temp table t as
with st as (select id from stores where slug = 'boutique-rose'),
     s as (insert into sales (store_id, total, profit, payment_method, installments, paid,
                              customer_name, customer_whatsapp, auto_reminders)
           select id, 300, 0, 'tab', 4, false, 'Juliana', '5542999991111', true from st returning id)
select (select id from st) as store, (select id from s) as sale;

insert into installments (store_id, sale_id, number, total_installments, amount, due_on)
select store, sale, n, 4, 75, d from t,
  (values (1, today_brazil() - 3), (2, today_brazil()), (3, today_brazil() + 2), (4, today_brazil() + 10)) as x(n, d);
create temp table first_installment as
select id from installments where number = 1 and sale_id = (select sale from t);
grant select on t, first_installment to anon;

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select throws_ok($$ select * from reminders_due_today('wrong') $$, '42501', null, 'wrong secret is refused');
select throws_ok($$ select record_reminder('', gen_random_uuid(), 'due') $$, '42501', null, 'empty secret is refused');

select results_eq(
  $$ select number, kind, store_slug, wa_instance, pix_key, customer_whatsapp, amount
       from reminders_due_today('s3cret') order by number $$,
  $$ values (1, 'overdue'::text, 'boutique-rose'::text, 'inst-rose'::text, 'ana@pix'::text, '5542999991111'::text, 75.00::numeric),
            (2, 'due', 'boutique-rose', 'inst-rose', 'ana@pix', '5542999991111', 75.00),
            (3, 'before', 'boutique-rose', 'inst-rose', 'ana@pix', '5542999991111', 75.00) $$,
  'overdue, due today and 2 days before; not the one due in 10 days');

select lives_ok(
  format($$ select record_reminder('s3cret', '%s', 'overdue') $$, (select id from first_installment)),
  'recording a reminder works with the secret');
reset role;

select results_eq(
  $$ select reminders_sent, overdue_reminders_sent, last_reminder_on from installments
      where id = (select id from first_installment) $$,
  $$ select 1, 1, today_brazil() $$,
  'counters and the last reminder date are updated');

set local role anon;
select is(
  (select count(*)::int from reminders_due_today('s3cret') where number = 1), 0,
  'at most one reminder per installment per day');
reset role;

update installments set paid_at = now() where number = 2 and sale_id = (select sale from t);
set local role anon;
select is(
  (select count(*)::int from reminders_due_today('s3cret') where number = 2), 0, 'paid installments get no reminder');
reset role;

update stores set reminders_enabled = false where slug = 'boutique-rose';
set local role anon;
select is((select count(*)::int from reminders_due_today('s3cret')), 0, 'no reminders when the store turned them off');
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select throws_ok($$ select * from reminders_due_today('s3cret') $$, '42501', null, 'logged-in users cannot call the cron function');
reset role;

select * from finish();
rollback;
