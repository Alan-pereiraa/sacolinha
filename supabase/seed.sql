-- Dados de exemplo para o ambiente local: a loja Boutique Rosé.
-- Roda depois das migrações em `supabase start` e `supabase db reset`.
-- Entrar no app local com demo@sacolinha.app / sacolinha123.
-- As datas são relativas a hoje, para a tela sempre ter vencimentos próximos e atrasados.

-- Usuária demo (sem store_slug nos metadados, então o gatilho de cadastro não cria loja: ela vem abaixo)
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, email_change, email_change_token_new, recovery_token
) values (
  '00000000-0000-0000-0000-000000000000', '0d3a1c2e-5ac0-4000-8000-000000000001', 'authenticated', 'authenticated',
  'demo@sacolinha.app', extensions.crypt('sacolinha123', extensions.gen_salt('bf')), now(),
  '{"provider": "email", "providers": ["email"]}', '{"full_name": "Marina"}', now(), now(),
  '', '', '', ''
);

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (
  '0d3a1c2e-5ac0-4000-8000-000000000001', '0d3a1c2e-5ac0-4000-8000-000000000001', '0d3a1c2e-5ac0-4000-8000-000000000001',
  jsonb_build_object('sub', '0d3a1c2e-5ac0-4000-8000-000000000001', 'email', 'demo@sacolinha.app', 'email_verified', true),
  'email', now(), now(), now()
);

insert into public.stores (
  id, owner_id, name, slug, city, whatsapp, theme, font, photo_shape,
  reminders_enabled, reminder_days_before, reminder_repeat_days, reminder_max_overdue, pix_key,
  about_text, instagram, created_at
) values (
  '0d3a1c2e-5ac0-4000-8000-000000000002', '0d3a1c2e-5ac0-4000-8000-000000000001', 'Boutique Rosé', 'boutique-rose', 'Guarapuava, PR', '5542999990000', 'rose', 'elegant', 'arch',
  true, 1, 3, 3, 'boutiquerose@email.com',
  'Revendo lingerie há 3 anos aqui em Guarapuava. Atendo pelo WhatsApp, separo as peças e entrego em casa.',
  'boutiquerose', now() - interval '20 days'
);

insert into public.suppliers (id, store_id, name, profit_percent, term_days, created_at) values
  ('0d3a1c2e-5ac0-4000-8000-000000000005', '0d3a1c2e-5ac0-4000-8000-000000000002', 'Lingerie Bella', 30, 60, now() - interval '20 days'),
  ('0d3a1c2e-5ac0-4000-8000-000000000006', '0d3a1c2e-5ac0-4000-8000-000000000002', 'Flor de Renda', 35, 45, now() - interval '8 days');

insert into public.consignments (id, store_id, supplier_id, name, received_on, return_by, profit_percent, status, created_at) values
  ('0d3a1c2e-5ac0-4000-8000-000000000003', '0d3a1c2e-5ac0-4000-8000-000000000002', '0d3a1c2e-5ac0-4000-8000-000000000005', 'Sacola de Novembro', current_date - 14, current_date + 46, 30, 'open', now() - interval '14 days'),
  ('0d3a1c2e-5ac0-4000-8000-000000000004', '0d3a1c2e-5ac0-4000-8000-000000000002', '0d3a1c2e-5ac0-4000-8000-000000000006', 'Sacola de Novembro', current_date - 8, current_date + 37, 35, 'open', now() - interval '8 days');

insert into public.products (id, store_id, consignment_id, name, category, price, description, color, visible, announced_at, created_at) values
  ('0d3a1c2e-5ac0-4000-8000-000000000010', '0d3a1c2e-5ac0-4000-8000-000000000002', '0d3a1c2e-5ac0-4000-8000-000000000003', 'Conjunto Renda Rosé', 'sets', 89.9, 'Renda macia, bojo leve sem aro e calcinha com cós em renda.', 'Rosé', true, now() - interval '5 days', now() - interval '14 days'),
  ('0d3a1c2e-5ac0-4000-8000-000000000011', '0d3a1c2e-5ac0-4000-8000-000000000002', '0d3a1c2e-5ac0-4000-8000-000000000003', 'Sutiã Push-up Delicate', 'bras', 59.9, 'Bojo com efeito push-up e alças reguláveis.', 'Rosé', true, now() - interval '5 days', now() - interval '13 days'),
  ('0d3a1c2e-5ac0-4000-8000-000000000012', '0d3a1c2e-5ac0-4000-8000-000000000002', '0d3a1c2e-5ac0-4000-8000-000000000003', 'Calcinha Fio Renda', 'panties', 24.9, 'Renda delicada e elástico que não marca.', 'Rosé', true, now() - interval '5 days', now() - interval '12 days'),
  ('0d3a1c2e-5ac0-4000-8000-000000000013', '0d3a1c2e-5ac0-4000-8000-000000000002', '0d3a1c2e-5ac0-4000-8000-000000000003', 'Body Rendado Noite', 'bodysuits', 99.9, 'Body todo em renda com fechamento em colchetes.', 'Rosé', true, null, now() - interval '11 days'),
  ('0d3a1c2e-5ac0-4000-8000-000000000014', '0d3a1c2e-5ac0-4000-8000-000000000002', '0d3a1c2e-5ac0-4000-8000-000000000003', 'Camisola Cetim Blush', 'nightgowns', 79.9, 'Cetim leve com alças finas e acabamento em renda.', 'Rosé', true, null, now() - interval '10 days'),
  ('0d3a1c2e-5ac0-4000-8000-000000000015', '0d3a1c2e-5ac0-4000-8000-000000000002', '0d3a1c2e-5ac0-4000-8000-000000000003', 'Calcinha Cintura Alta', 'panties', 29.9, 'Microfibra com cintura alta e toque gelado.', 'Rosé', true, null, now() - interval '9 days'),
  ('0d3a1c2e-5ac0-4000-8000-000000000016', '0d3a1c2e-5ac0-4000-8000-000000000002', '0d3a1c2e-5ac0-4000-8000-000000000004', 'Conjunto Tule Bordado', 'sets', 109.9, 'Tule transparente com bordado floral.', 'Rosé', true, null, now() - interval '8 days'),
  ('0d3a1c2e-5ac0-4000-8000-000000000017', '0d3a1c2e-5ac0-4000-8000-000000000002', '0d3a1c2e-5ac0-4000-8000-000000000004', 'Body Cavado Liso', 'bodysuits', 84.9, 'Liso, cavado e confortável para o dia a dia.', 'Rosé', true, null, now() - interval '7 days');

insert into public.product_variants (id, product_id, store_id, size, barcode, stock, sold) values
  ('0d3a1c2e-5ac0-4000-8000-000000000100', '0d3a1c2e-5ac0-4000-8000-000000000010', '0d3a1c2e-5ac0-4000-8000-000000000002', '40', '7891230001003', 1, 1),
  ('0d3a1c2e-5ac0-4000-8000-000000000101', '0d3a1c2e-5ac0-4000-8000-000000000010', '0d3a1c2e-5ac0-4000-8000-000000000002', '42', '7891230001010', 1, 2),
  ('0d3a1c2e-5ac0-4000-8000-000000000102', '0d3a1c2e-5ac0-4000-8000-000000000010', '0d3a1c2e-5ac0-4000-8000-000000000002', '44', '7891230001027', 0, 1),
  ('0d3a1c2e-5ac0-4000-8000-000000000103', '0d3a1c2e-5ac0-4000-8000-000000000010', '0d3a1c2e-5ac0-4000-8000-000000000002', '46', '7891230001034', 2, 0),
  ('0d3a1c2e-5ac0-4000-8000-000000000104', '0d3a1c2e-5ac0-4000-8000-000000000011', '0d3a1c2e-5ac0-4000-8000-000000000002', '40', '7891230001041', 2, 0),
  ('0d3a1c2e-5ac0-4000-8000-000000000105', '0d3a1c2e-5ac0-4000-8000-000000000011', '0d3a1c2e-5ac0-4000-8000-000000000002', '42', '7891230001058', 1, 1),
  ('0d3a1c2e-5ac0-4000-8000-000000000106', '0d3a1c2e-5ac0-4000-8000-000000000011', '0d3a1c2e-5ac0-4000-8000-000000000002', '44', '7891230001065', 1, 1),
  ('0d3a1c2e-5ac0-4000-8000-000000000107', '0d3a1c2e-5ac0-4000-8000-000000000012', '0d3a1c2e-5ac0-4000-8000-000000000002', 'P', '7891230001072', 3, 2),
  ('0d3a1c2e-5ac0-4000-8000-000000000108', '0d3a1c2e-5ac0-4000-8000-000000000012', '0d3a1c2e-5ac0-4000-8000-000000000002', 'M', '7891230001089', 2, 4),
  ('0d3a1c2e-5ac0-4000-8000-000000000109', '0d3a1c2e-5ac0-4000-8000-000000000012', '0d3a1c2e-5ac0-4000-8000-000000000002', 'G', '7891230001096', 2, 2),
  ('0d3a1c2e-5ac0-4000-8000-000000000110', '0d3a1c2e-5ac0-4000-8000-000000000012', '0d3a1c2e-5ac0-4000-8000-000000000002', 'GG', '7891230001102', 0, 1),
  ('0d3a1c2e-5ac0-4000-8000-000000000111', '0d3a1c2e-5ac0-4000-8000-000000000013', '0d3a1c2e-5ac0-4000-8000-000000000002', 'P', '7891230001119', 1, 0),
  ('0d3a1c2e-5ac0-4000-8000-000000000112', '0d3a1c2e-5ac0-4000-8000-000000000013', '0d3a1c2e-5ac0-4000-8000-000000000002', 'M', '7891230001126', 0, 1),
  ('0d3a1c2e-5ac0-4000-8000-000000000113', '0d3a1c2e-5ac0-4000-8000-000000000014', '0d3a1c2e-5ac0-4000-8000-000000000002', 'M', '7891230001133', 1, 1),
  ('0d3a1c2e-5ac0-4000-8000-000000000114', '0d3a1c2e-5ac0-4000-8000-000000000014', '0d3a1c2e-5ac0-4000-8000-000000000002', 'G', '7891230001140', 1, 0),
  ('0d3a1c2e-5ac0-4000-8000-000000000115', '0d3a1c2e-5ac0-4000-8000-000000000015', '0d3a1c2e-5ac0-4000-8000-000000000002', 'M', '7891230001157', 2, 1),
  ('0d3a1c2e-5ac0-4000-8000-000000000116', '0d3a1c2e-5ac0-4000-8000-000000000015', '0d3a1c2e-5ac0-4000-8000-000000000002', 'G', '7891230001164', 2, 0),
  ('0d3a1c2e-5ac0-4000-8000-000000000117', '0d3a1c2e-5ac0-4000-8000-000000000015', '0d3a1c2e-5ac0-4000-8000-000000000002', 'GG', '7891230001171', 1, 1),
  ('0d3a1c2e-5ac0-4000-8000-000000000118', '0d3a1c2e-5ac0-4000-8000-000000000016', '0d3a1c2e-5ac0-4000-8000-000000000002', '42', '7891230001188', 1, 0),
  ('0d3a1c2e-5ac0-4000-8000-000000000119', '0d3a1c2e-5ac0-4000-8000-000000000016', '0d3a1c2e-5ac0-4000-8000-000000000002', '44', '7891230001195', 1, 1),
  ('0d3a1c2e-5ac0-4000-8000-000000000120', '0d3a1c2e-5ac0-4000-8000-000000000017', '0d3a1c2e-5ac0-4000-8000-000000000002', 'P', '7891230001201', 1, 0),
  ('0d3a1c2e-5ac0-4000-8000-000000000121', '0d3a1c2e-5ac0-4000-8000-000000000017', '0d3a1c2e-5ac0-4000-8000-000000000002', 'M', '7891230001218', 1, 0),
  ('0d3a1c2e-5ac0-4000-8000-000000000122', '0d3a1c2e-5ac0-4000-8000-000000000017', '0d3a1c2e-5ac0-4000-8000-000000000002', 'G', '7891230001225', 1, 0);

insert into public.sales (id, store_id, consignment_id, total, profit, payment_method, installments, customer_name, customer_whatsapp, auto_reminders, paid, created_at) values
  ('0d3a1c2e-5ac0-4000-8000-000000000301', '0d3a1c2e-5ac0-4000-8000-000000000002', '0d3a1c2e-5ac0-4000-8000-000000000003', 89.9, 26.97, 'pix', 1, null, null, false, true, now() - interval '0 days'),
  ('0d3a1c2e-5ac0-4000-8000-000000000302', '0d3a1c2e-5ac0-4000-8000-000000000002', '0d3a1c2e-5ac0-4000-8000-000000000003', 74.7, 22.41, 'card', 1, null, null, false, true, now() - interval '1 days'),
  ('0d3a1c2e-5ac0-4000-8000-000000000303', '0d3a1c2e-5ac0-4000-8000-000000000002', '0d3a1c2e-5ac0-4000-8000-000000000003', 99.9, 29.97, 'tab', 3, 'Juliana Costa', '5542999991111', true, false, now() - interval '2 days'),
  ('0d3a1c2e-5ac0-4000-8000-000000000304', '0d3a1c2e-5ac0-4000-8000-000000000002', '0d3a1c2e-5ac0-4000-8000-000000000003', 79.9, 23.97, 'cash', 1, null, null, false, true, now() - interval '3 days'),
  ('0d3a1c2e-5ac0-4000-8000-000000000305', '0d3a1c2e-5ac0-4000-8000-000000000002', '0d3a1c2e-5ac0-4000-8000-000000000003', 59.9, 17.97, 'tab', 1, 'Patrícia do salão', '5542999992222', true, false, now() - interval '4 days'),
  ('0d3a1c2e-5ac0-4000-8000-000000000306', '0d3a1c2e-5ac0-4000-8000-000000000002', '0d3a1c2e-5ac0-4000-8000-000000000003', 119.6, 35.88, 'pix', 1, null, null, false, true, now() - interval '6 days'),
  ('0d3a1c2e-5ac0-4000-8000-000000000307', '0d3a1c2e-5ac0-4000-8000-000000000002', '0d3a1c2e-5ac0-4000-8000-000000000003', 109.9, 32.97, 'tab', 2, 'Larissa Ramos', null, false, false, now() - interval '9 days');

insert into public.sale_items (id, sale_id, variant_id, product_name, size, price, quantity, consignment_id, profit) values
  ('0d3a1c2e-5ac0-4000-8000-000000000410', '0d3a1c2e-5ac0-4000-8000-000000000301', null, 'Conjunto Renda Rosé', '42', 89.9, 1, '0d3a1c2e-5ac0-4000-8000-000000000003', 26.97),
  ('0d3a1c2e-5ac0-4000-8000-000000000420', '0d3a1c2e-5ac0-4000-8000-000000000302', null, 'Calcinha Fio Renda', 'M', 24.9, 1, '0d3a1c2e-5ac0-4000-8000-000000000003', 7.47),
  ('0d3a1c2e-5ac0-4000-8000-000000000421', '0d3a1c2e-5ac0-4000-8000-000000000302', null, 'Calcinha Fio Renda', 'M', 24.9, 1, '0d3a1c2e-5ac0-4000-8000-000000000003', 7.47),
  ('0d3a1c2e-5ac0-4000-8000-000000000422', '0d3a1c2e-5ac0-4000-8000-000000000302', null, 'Calcinha Fio Renda', 'P', 24.9, 1, '0d3a1c2e-5ac0-4000-8000-000000000003', 7.47),
  ('0d3a1c2e-5ac0-4000-8000-000000000430', '0d3a1c2e-5ac0-4000-8000-000000000303', null, 'Body Rendado Noite', 'M', 99.9, 1, '0d3a1c2e-5ac0-4000-8000-000000000003', 29.97),
  ('0d3a1c2e-5ac0-4000-8000-000000000440', '0d3a1c2e-5ac0-4000-8000-000000000304', null, 'Camisola Cetim Blush', 'M', 79.9, 1, '0d3a1c2e-5ac0-4000-8000-000000000003', 23.97),
  ('0d3a1c2e-5ac0-4000-8000-000000000450', '0d3a1c2e-5ac0-4000-8000-000000000305', null, 'Sutiã Push-up Delicate', '44', 59.9, 1, '0d3a1c2e-5ac0-4000-8000-000000000003', 17.97),
  ('0d3a1c2e-5ac0-4000-8000-000000000460', '0d3a1c2e-5ac0-4000-8000-000000000306', null, 'Calcinha Cintura Alta', 'M', 39.87, 1, '0d3a1c2e-5ac0-4000-8000-000000000003', 11.96),
  ('0d3a1c2e-5ac0-4000-8000-000000000461', '0d3a1c2e-5ac0-4000-8000-000000000306', null, 'Calcinha Fio Renda', 'G', 39.87, 1, '0d3a1c2e-5ac0-4000-8000-000000000003', 11.96),
  ('0d3a1c2e-5ac0-4000-8000-000000000462', '0d3a1c2e-5ac0-4000-8000-000000000306', null, 'Sutiã Push-up Delicate', '42', 39.87, 1, '0d3a1c2e-5ac0-4000-8000-000000000003', 11.96),
  ('0d3a1c2e-5ac0-4000-8000-000000000470', '0d3a1c2e-5ac0-4000-8000-000000000307', null, 'Conjunto Tule Bordado', '44', 109.9, 1, '0d3a1c2e-5ac0-4000-8000-000000000003', 32.97);

-- Caderninho: Juliana tem uma parcela atrasada, Patrícia vence amanhã e Larissa ainda está longe
insert into public.installments (id, store_id, sale_id, number, total_installments, amount, due_on, paid_at, reminders_sent, overdue_reminders_sent, last_reminder_on, created_at) values
  ('0d3a1c2e-5ac0-4000-8000-000000000630', '0d3a1c2e-5ac0-4000-8000-000000000002', '0d3a1c2e-5ac0-4000-8000-000000000303', 1, 3, 33.3, current_date - 3, null, 1, 1, current_date - 3, now() - interval '2 days'),
  ('0d3a1c2e-5ac0-4000-8000-000000000631', '0d3a1c2e-5ac0-4000-8000-000000000002', '0d3a1c2e-5ac0-4000-8000-000000000303', 2, 3, 33.3, current_date + 28, null, 0, 0, null, now() - interval '2 days'),
  ('0d3a1c2e-5ac0-4000-8000-000000000632', '0d3a1c2e-5ac0-4000-8000-000000000002', '0d3a1c2e-5ac0-4000-8000-000000000303', 3, 3, 33.3, current_date + 58, null, 0, 0, null, now() - interval '2 days'),
  ('0d3a1c2e-5ac0-4000-8000-000000000650', '0d3a1c2e-5ac0-4000-8000-000000000002', '0d3a1c2e-5ac0-4000-8000-000000000305', 1, 1, 59.9, current_date + 1, null, 0, 0, null, now() - interval '4 days'),
  ('0d3a1c2e-5ac0-4000-8000-000000000670', '0d3a1c2e-5ac0-4000-8000-000000000002', '0d3a1c2e-5ac0-4000-8000-000000000307', 1, 2, 54.95, current_date + 12, null, 0, 0, null, now() - interval '9 days'),
  ('0d3a1c2e-5ac0-4000-8000-000000000671', '0d3a1c2e-5ac0-4000-8000-000000000002', '0d3a1c2e-5ac0-4000-8000-000000000307', 2, 2, 54.95, current_date + 46, null, 0, 0, null, now() - interval '9 days');
