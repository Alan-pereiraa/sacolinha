-- Sacolinha: o banco passa a usar nomes em inglês (tabelas, colunas, funções e códigos).
-- Os textos que aparecem nas telas continuam em português.
--
-- A migração só renomeia e converte; nenhum dado é apagado.
--   lojas → stores          fornecedoras → suppliers     sacolas → consignments
--   produtos → products     variantes → product_variants
--   vendas → sales          venda_itens → sale_items     parcelas → installments
--   privado → private
-- O bucket de fotos continua se chamando "fotos": trocar o nome exigiria mover os arquivos.

-- ─────────────────────────────────────────── 1. tabelas e colunas

alter table public.lojas rename to stores;
alter table public.stores rename column dono_id to owner_id;
alter table public.stores rename column nome to name;
alter table public.stores rename column cidade to city;
alter table public.stores rename column tema to theme;
alter table public.stores rename column fonte to font;
alter table public.stores rename column formato to photo_shape;
alter table public.stores rename column capa_url to cover_url;
alter table public.stores rename column wa_instancia to wa_instance;
alter table public.stores rename column wa_grupo_id to wa_group_id;
alter table public.stores rename column wa_grupo_nome to wa_group_name;
alter table public.stores rename column criado_em to created_at;
alter table public.stores rename column cobranca_ativa to reminders_enabled;
alter table public.stores rename column cobranca_dias_antes to reminder_days_before;
alter table public.stores rename column cobranca_repetir_dias to reminder_repeat_days;
alter table public.stores rename column cobranca_max_atraso to reminder_max_overdue;
alter table public.stores rename column cobranca_mensagem to reminder_message;
alter table public.stores rename column chave_pix to pix_key;
alter table public.stores rename column cor_personalizada to custom_color;
alter table public.stores rename column aviso_topo to top_notice;
alter table public.stores rename column destaque_etiqueta to highlight_label;
alter table public.stores rename column destaque_titulo to highlight_title;
alter table public.stores rename column destaque_texto to highlight_text;
alter table public.stores rename column destaque_botao to highlight_button;
alter table public.stores rename column novidades_titulo to new_arrivals_title;
alter table public.stores rename column sobre_titulo to about_title;
alter table public.stores rename column sobre_texto to about_text;
alter table public.stores rename column contato_texto to contact_text;
alter table public.stores rename column vantagens to benefits;
alter table public.stores rename column secoes to sections;

alter table public.fornecedoras rename to suppliers;
alter table public.suppliers rename column loja_id to store_id;
alter table public.suppliers rename column nome to name;
alter table public.suppliers rename column percentual_lucro to profit_percent;
alter table public.suppliers rename column prazo_dias to term_days;
alter table public.suppliers rename column criado_em to created_at;

alter table public.sacolas rename to consignments;
alter table public.consignments rename column loja_id to store_id;
alter table public.consignments rename column fornecedora_id to supplier_id;
alter table public.consignments rename column nome to name;
alter table public.consignments rename column recebida_em to received_on;
alter table public.consignments rename column devolver_ate to return_by;
alter table public.consignments rename column percentual_lucro to profit_percent;
alter table public.consignments rename column fechada_em to closed_at;
alter table public.consignments rename column criado_em to created_at;

alter table public.produtos rename to products;
alter table public.products rename column loja_id to store_id;
alter table public.products rename column sacola_id to consignment_id;
alter table public.products rename column nome to name;
alter table public.products rename column categoria to category;
alter table public.products rename column descricao to description;
alter table public.products rename column cor to color;
alter table public.products rename column preco to price;
alter table public.products rename column fotos to photos;
alter table public.products rename column visivel to visible;
alter table public.products rename column novidade_enviada_em to announced_at;
alter table public.products rename column criado_em to created_at;

alter table public.variantes rename to product_variants;
alter table public.product_variants rename column produto_id to product_id;
alter table public.product_variants rename column loja_id to store_id;
alter table public.product_variants rename column tamanho to size;
alter table public.product_variants rename column codigo_barras to barcode;
alter table public.product_variants rename column estoque to stock;
alter table public.product_variants rename column vendidos to sold;

alter table public.vendas rename to sales;
alter table public.sales rename column loja_id to store_id;
alter table public.sales rename column sacola_id to consignment_id;
alter table public.sales rename column lucro to profit;
alter table public.sales rename column forma_pagamento to payment_method;
alter table public.sales rename column parcelas to installments;
alter table public.sales rename column pago to paid;
alter table public.sales rename column cliente_nome to customer_name;
alter table public.sales rename column cliente_whatsapp to customer_whatsapp;
alter table public.sales rename column cobranca_automatica to auto_reminders;
alter table public.sales rename column criado_em to created_at;
-- "pagador" ficou sem uso desde o Caderninho (o nome de quem paga está em customer_name)
update public.sales set customer_name = pagador where customer_name is null and pagador is not null;
alter table public.sales drop column pagador;

alter table public.venda_itens rename to sale_items;
alter table public.sale_items rename column venda_id to sale_id;
alter table public.sale_items rename column variante_id to variant_id;
alter table public.sale_items rename column produto_nome to product_name;
alter table public.sale_items rename column tamanho to size;
alter table public.sale_items rename column preco to price;
alter table public.sale_items rename column quantidade to quantity;
alter table public.sale_items rename column sacola_id to consignment_id;
alter table public.sale_items rename column lucro to profit;

alter table public.parcelas rename to installments;
alter table public.installments rename column loja_id to store_id;
alter table public.installments rename column venda_id to sale_id;
alter table public.installments rename column numero to number;
alter table public.installments rename column total_parcelas to total_installments;
alter table public.installments rename column valor to amount;
alter table public.installments rename column vence_em to due_on;
alter table public.installments rename column pago_em to paid_at;
alter table public.installments rename column lembretes to reminders_sent;
alter table public.installments rename column lembretes_atraso to overdue_reminders_sent;
alter table public.installments rename column ultimo_lembrete_em to last_reminder_on;
alter table public.installments rename column criado_em to created_at;

alter schema privado rename to private;
alter table private.config rename column chave to key;
alter table private.config rename column valor to value;

-- ─────────────────────────────────────────── 2. códigos guardados nas colunas
-- As regras (check) antigas citam os códigos em português: saem antes da conversão e voltam em inglês.

do $$
declare r record;
begin
  for r in
    select c.conrelid::regclass as tbl, c.conname
      from pg_constraint c
     where c.contype = 'c'
       and c.conrelid in ('public.stores'::regclass, 'public.suppliers'::regclass, 'public.consignments'::regclass,
                          'public.products'::regclass, 'public.product_variants'::regclass, 'public.sales'::regclass,
                          'public.sale_items'::regclass, 'public.installments'::regclass)
  loop
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
  end loop;
end $$;

alter table public.stores alter column theme set default 'rose';
alter table public.stores alter column font set default 'elegant';
alter table public.stores alter column photo_shape set default 'arch';
alter table public.stores alter column sections set default
  '[{"id":"highlight","visible":true},{"id":"benefits","visible":true},{"id":"new_arrivals","visible":true},{"id":"about","visible":false},{"id":"contact","visible":true}]'::jsonb;
alter table public.consignments alter column status set default 'open';
alter table public.products alter column category set default 'other';

update public.stores set
  theme = case theme when 'rosa' then 'rose' when 'lilas' then 'lilac' when 'pessego' then 'peach'
                     when 'salvia' then 'sage' else theme end,
  font = case font when 'elegante' then 'elegant' when 'romantica' then 'romantic' when 'moderna' then 'modern'
                   else font end,
  photo_shape = case photo_shape when 'arco' then 'arch' when 'suave' then 'soft' when 'reto' then 'square'
                                 else photo_shape end,
  sections = (
    select coalesce(jsonb_agg(jsonb_build_object(
             'id', case e->>'id' when 'destaque' then 'highlight' when 'vantagens' then 'benefits'
                                 when 'novidades' then 'new_arrivals' when 'sobre' then 'about'
                                 when 'contato' then 'contact' else e->>'id' end,
             'visible', coalesce((e->>'visivel')::boolean, (e->>'visible')::boolean, true))
           order by o), '[]'::jsonb)
      from jsonb_array_elements(sections) with ordinality as x(e, o)),
  benefits = case when benefits is null then null else (
    select coalesce(jsonb_agg(jsonb_build_object(
             'title', coalesce(e->>'titulo', e->>'title', ''),
             'text', coalesce(e->>'texto', e->>'text', ''))
           order by o), '[]'::jsonb)
      from jsonb_array_elements(benefits) with ordinality as x(e, o)) end;

update public.consignments set status = case status when 'aberta' then 'open' when 'fechada' then 'closed' else status end;

update public.products set category = case category
  when 'conjuntos' then 'sets' when 'sutias' then 'bras' when 'calcinhas' then 'panties'
  when 'bodies' then 'bodysuits' when 'camisolas' then 'nightgowns' when 'outros' then 'other' else category end;

update public.sales set payment_method = case payment_method
  when 'cartao' then 'card' when 'dinheiro' then 'cash' when 'fiado' then 'tab' else payment_method end;

alter table public.stores
  add constraint stores_name_check check (char_length(name) between 2 and 60),
  add constraint stores_slug_check check (
    slug ~ '^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$'
    and slug not in ('painel','login','cadastro','auth','api','sair','p','admin','www','esqueci')),
  add constraint stores_theme_check check (theme in ('rose','lilac','peach','sage')),
  add constraint stores_font_check check (font in ('elegant','romantic','modern')),
  add constraint stores_photo_shape_check check (photo_shape in ('arch','soft','square')),
  add constraint stores_reminder_days_before_check check (reminder_days_before between 0 and 15),
  add constraint stores_reminder_repeat_days_check check (reminder_repeat_days between 1 and 30),
  add constraint stores_reminder_max_overdue_check check (reminder_max_overdue between 0 and 10),
  add constraint stores_reminder_message_check check (char_length(reminder_message) <= 700),
  add constraint stores_pix_key_check check (char_length(pix_key) <= 120),
  add constraint stores_custom_color_check check (custom_color ~ '^#[0-9a-fA-F]{6}$'),
  add constraint stores_top_notice_check check (char_length(top_notice) <= 140),
  add constraint stores_highlight_label_check check (char_length(highlight_label) <= 40),
  add constraint stores_highlight_title_check check (char_length(highlight_title) <= 90),
  add constraint stores_highlight_text_check check (char_length(highlight_text) <= 240),
  add constraint stores_highlight_button_check check (char_length(highlight_button) <= 30),
  add constraint stores_new_arrivals_title_check check (char_length(new_arrivals_title) <= 60),
  add constraint stores_about_title_check check (char_length(about_title) <= 60),
  add constraint stores_about_text_check check (char_length(about_text) <= 1200),
  add constraint stores_contact_text_check check (char_length(contact_text) <= 160),
  add constraint stores_benefits_check check (
    benefits is null or (jsonb_typeof(benefits) = 'array' and jsonb_array_length(benefits) <= 4)),
  add constraint stores_sections_check check (jsonb_typeof(sections) = 'array' and jsonb_array_length(sections) <= 10),
  add constraint stores_instagram_check check (instagram ~ '^[A-Za-z0-9._]{1,30}$'),
  add constraint stores_tiktok_check check (tiktok ~ '^[A-Za-z0-9._]{1,30}$');

alter table public.suppliers
  add constraint suppliers_name_check check (char_length(trim(name)) between 2 and 60),
  add constraint suppliers_profit_percent_check check (profit_percent between 0 and 100),
  add constraint suppliers_term_days_check check (term_days between 7 and 180);

alter table public.consignments
  add constraint consignments_profit_percent_check check (profit_percent between 0 and 100),
  add constraint consignments_status_check check (status in ('open','closed'));

alter table public.products
  add constraint products_name_check check (char_length(name) between 2 and 80),
  add constraint products_category_check check (category in ('sets','bras','panties','bodysuits','nightgowns','other')),
  add constraint products_price_check check (price >= 0);

alter table public.product_variants
  add constraint product_variants_stock_check check (stock >= 0),
  add constraint product_variants_sold_check check (sold >= 0);

alter table public.sales
  add constraint sales_payment_method_check check (payment_method in ('pix','card','cash','tab')),
  add constraint sales_installments_check check (installments between 1 and 12);

alter table public.sale_items
  add constraint sale_items_quantity_check check (quantity > 0);

alter table public.installments
  add constraint installments_number_check check (number >= 1),
  add constraint installments_total_installments_check check (total_installments >= 1),
  add constraint installments_amount_check check (amount >= 0);

-- ─────────────────────────────────────────── 3. nomes de índices e chaves

alter index public.sacolas_uma_aberta_por_empresa rename to consignments_one_open_per_supplier;
alter index public.produtos_loja_idx rename to products_store_idx;
alter index public.variantes_produto_idx rename to product_variants_product_idx;
alter index public.vendas_loja_idx rename to sales_store_idx;
alter index public.venda_itens_venda_idx rename to sale_items_sale_idx;
alter index public.venda_itens_sacola_idx rename to sale_items_consignment_idx;
alter index public.parcelas_loja_aberto_idx rename to installments_store_open_idx;
alter index public.parcelas_venda_idx rename to installments_sale_idx;
alter index public.fornecedoras_loja_idx rename to suppliers_store_idx;

-- chaves primárias, estrangeiras e únicas: <tabela>_<colunas>_<pkey|fkey|key>
do $$
declare
  r record;
  v_new text;
begin
  for r in
    select c.oid, c.conname, c.contype, c.conrelid, cl.relname,
           (select string_agg(a.attname, '_' order by k.ord)
              from unnest(c.conkey) with ordinality as k(attnum, ord)
              join pg_attribute a on a.attrelid = c.conrelid and a.attnum = k.attnum) as cols
      from pg_constraint c
      join pg_class cl on cl.oid = c.conrelid
     where c.contype in ('p','f','u')
       and c.conrelid in ('public.stores'::regclass, 'public.suppliers'::regclass, 'public.consignments'::regclass,
                          'public.products'::regclass, 'public.product_variants'::regclass, 'public.sales'::regclass,
                          'public.sale_items'::regclass, 'public.installments'::regclass)
  loop
    v_new := case r.contype
               when 'p' then r.relname || '_pkey'
               when 'f' then r.relname || '_' || r.cols || '_fkey'
               else r.relname || '_' || r.cols || '_key' end;
    if v_new <> r.conname then
      execute format('alter table public.%I rename constraint %I to %I', r.relname, r.conname, v_new);
    end if;
  end loop;
end $$;

-- ─────────────────────────────────────────── 4. funções auxiliares

create or replace function public.my_store_id()
returns uuid
language sql stable security definer
set search_path = ''
as $$
  select id from public.stores where owner_id = auth.uid()
$$;

create or replace function public.is_slug_available(p_slug text)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select not exists (select 1 from public.stores where slug = lower(p_slug))
$$;
grant execute on function public.is_slug_available(text) to anon, authenticated;

-- data de hoje no fuso de Brasília
create or replace function public.today_brazil()
returns date
language sql stable
set search_path = ''
as $$ select (now() at time zone 'America/Sao_Paulo')::date $$;

create or replace function private.secret_ok(p_secret text)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select coalesce(p_secret, '') <> ''
     and exists (
       select 1 from private.config
        where key = 'cron_hash'
          and value = encode(extensions.digest(p_secret, 'sha256'), 'hex')
     )
$$;
revoke execute on function private.secret_ok(text) from public, anon, authenticated;

-- ─────────────────────────────────────────── 5. regras de acesso (RLS)

drop policy "lojas: leitura pública" on public.stores;
drop policy "lojas: dona atualiza" on public.stores;
drop policy "fornecedoras: dona" on public.suppliers;
drop policy "sacolas: dona" on public.consignments;
drop policy "produtos: vitrine" on public.products;
drop policy "produtos: dona" on public.products;
drop policy "variantes: vitrine" on public.product_variants;
drop policy "variantes: dona" on public.product_variants;
drop policy "vendas: dona" on public.sales;
drop policy "venda_itens: dona" on public.sale_items;
drop policy "parcelas: dona" on public.installments;
drop policy "fotos: dona envia" on storage.objects;
drop policy "fotos: dona altera" on storage.objects;
drop policy "fotos: dona apaga" on storage.objects;

create policy "stores: public read" on public.stores for select using (true);
create policy "stores: owner updates" on public.stores for update
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy "suppliers: owner" on public.suppliers for all
  using (store_id = public.my_store_id()) with check (store_id = public.my_store_id());

create policy "consignments: owner" on public.consignments for all
  using (store_id = public.my_store_id()) with check (store_id = public.my_store_id());

create policy "products: storefront" on public.products for select using (visible);
create policy "products: owner" on public.products for all
  using (store_id = public.my_store_id()) with check (store_id = public.my_store_id());

create policy "product_variants: storefront" on public.product_variants for select using (true);
create policy "product_variants: owner" on public.product_variants for all
  using (store_id = public.my_store_id()) with check (store_id = public.my_store_id());

create policy "sales: owner" on public.sales for all
  using (store_id = public.my_store_id()) with check (store_id = public.my_store_id());
create policy "sale_items: owner" on public.sale_items for all
  using (exists (select 1 from public.sales s where s.id = sale_id and s.store_id = public.my_store_id()))
  with check (exists (select 1 from public.sales s where s.id = sale_id and s.store_id = public.my_store_id()));

create policy "installments: owner" on public.installments for all
  using (store_id = public.my_store_id()) with check (store_id = public.my_store_id());

-- fotos: <store_id>/produtos/<arquivo> ou <store_id>/marca/<arquivo>
create policy "photos: owner uploads" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = public.my_store_id()::text);
create policy "photos: owner updates" on storage.objects for update to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = public.my_store_id()::text);
create policy "photos: owner deletes" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = public.my_store_id()::text);

-- ─────────────────────────────────────────── 6. gatilhos

drop trigger on_auth_user_created on auth.users;
drop trigger parcelas_sincroniza_venda on public.installments;
drop trigger sacolas_mesma_loja on public.consignments;
drop trigger produtos_mesma_loja on public.products;

-- cadastro: cria loja, empresa e primeira sacola a partir dos dados da tela de cadastro
create or replace function public.create_store_on_signup()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_store uuid;
  v_supplier uuid;
  v_received date := coalesce(nullif(m->>'consignment_received_on','')::date, current_date);
  v_days int := coalesce(nullif(m->>'consignment_days','')::int, 60);
  v_pct numeric := coalesce(nullif(m->>'profit_percent','')::numeric, 30);
begin
  -- só cria loja quando o cadastro veio da tela da Sacolinha
  if m ? 'store_slug' then
    insert into public.stores (owner_id, name, slug, city, whatsapp, theme)
    values (
      new.id,
      coalesce(nullif(m->>'store_name',''), 'Minha loja'),
      lower(m->>'store_slug'),
      nullif(m->>'city',''),
      nullif(regexp_replace(coalesce(m->>'whatsapp',''), '\D', '', 'g'), ''),
      coalesce(nullif(m->>'theme',''), 'rose')
    )
    returning id into v_store;

    insert into public.suppliers (store_id, name, profit_percent, term_days)
    values (v_store, coalesce(nullif(trim(m->>'supplier_name'),''), 'Minha revendedora'), v_pct,
            greatest(7, least(v_days, 180)))
    returning id into v_supplier;

    insert into public.consignments (store_id, supplier_id, name, received_on, return_by, profit_percent)
    values (
      v_store, v_supplier,
      'Sacola de ' || (array['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho',
                             'Agosto','Setembro','Outubro','Novembro','Dezembro'])[extract(month from v_received)::int],
      v_received,
      v_received + v_days,
      v_pct
    );
  end if;
  return new;
end;
$$;
revoke execute on function public.create_store_on_signup() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.create_store_on_signup();

-- sales.paid acompanha as parcelas (paga quando não sobra nenhuma em aberto)
create or replace function public.sync_sale_paid()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  update public.sales s
     set paid = not exists (select 1 from public.installments i where i.sale_id = s.id and i.paid_at is null)
   where s.id = coalesce(new.sale_id, old.sale_id);
  return null;
end;
$$;
revoke execute on function public.sync_sale_paid() from public, anon, authenticated;

create trigger installments_sync_sale_paid
  after insert or update of paid_at or delete on public.installments
  for each row execute function public.sync_sale_paid();

-- sacola, empresa e peça precisam ser da mesma loja
create or replace function public.check_consignment_store()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.supplier_id is not null
     and not exists (select 1 from public.suppliers s where s.id = new.supplier_id and s.store_id = new.store_id) then
    raise exception 'Empresa de outra loja' using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace function public.check_product_store()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.consignment_id is not null
     and not exists (select 1 from public.consignments c where c.id = new.consignment_id and c.store_id = new.store_id) then
    raise exception 'Sacola de outra loja' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger consignments_same_store before insert or update of supplier_id, store_id on public.consignments
  for each row execute function public.check_consignment_store();
create trigger products_same_store before insert or update of consignment_id, store_id on public.products
  for each row execute function public.check_product_store();

-- ─────────────────────────────────────────── 7. venda (atômica)
-- p_items: [{"variant_id": "...", "quantity": 1}, ...]
-- p_method: pix | card | cash | tab (tab = Caderninho, venda a prazo em parcelas)

create or replace function public.finalize_sale(
  p_items                jsonb,
  p_method               text,
  p_installments         int     default 1,
  p_customer_name        text    default null,
  p_customer_whatsapp    text    default null,
  p_first_due_on         date    default null,
  p_due_by_consignment   boolean default false,
  p_auto_reminders       boolean default true
)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_store         uuid := public.my_store_id();
  v_today         date := public.today_brazil();
  v_sale          uuid;
  v_total         numeric(10,2) := 0;
  v_profit        numeric(10,2) := 0;
  v_n             int := greatest(1, least(coalesce(p_installments, 1), 12));
  v_whats         text := nullif(regexp_replace(coalesce(p_customer_whatsapp, ''), '\D', '', 'g'), '');
  v_name          text := nullif(trim(coalesce(p_customer_name, '')), '');
  v_base          numeric(10,2);
  v_due           date;
  v_end           date;
  v_days          int;
  v_consignments  uuid[] := '{}';
  v_item_profit   numeric(10,2);
  it              jsonb;
  v_var           record;
  v_qty           int;
  i               int;
begin
  if v_store is null then
    raise exception 'Sem loja para este usuário' using errcode = '42501';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Nenhuma peça na venda';
  end if;
  if p_method is null or p_method not in ('pix','card','cash','tab') then
    raise exception 'Forma de pagamento inválida';
  end if;
  if p_method = 'tab' and v_name is null then
    raise exception 'Caderninho: informe o nome de quem vai pagar';
  end if;
  -- WhatsApp brasileiro sem DDI: acrescenta 55
  if v_whats is not null and char_length(v_whats) between 10 and 11 then
    v_whats := '55' || v_whats;
  end if;
  if v_whats is not null and char_length(v_whats) not between 12 and 13 then
    raise exception 'WhatsApp da cliente inválido: use DDD + número';
  end if;

  insert into public.sales (store_id, consignment_id, total, profit, payment_method, installments,
                            customer_name, customer_whatsapp, auto_reminders, paid)
  values (v_store, null, 0, 0, p_method,
          case when p_method = 'tab' then v_n else 1 end,
          v_name,
          case when p_method = 'tab' then v_whats end,
          p_method = 'tab' and v_whats is not null and coalesce(p_auto_reminders, true),
          p_method <> 'tab')
  returning id into v_sale;

  for it in select * from jsonb_array_elements(p_items) loop
    v_qty := greatest(1, coalesce((it->>'quantity')::int, 1));

    select v.id, v.size, v.stock, p.name, p.price, p.consignment_id, coalesce(c.profit_percent, 0) as pct
      into v_var
      from public.product_variants v
      join public.products p on p.id = v.product_id
      left join public.consignments c on c.id = p.consignment_id
     where v.id = (it->>'variant_id')::uuid
       and v.store_id = v_store
     for update of v;

    if not found then
      raise exception 'Peça não encontrada';
    end if;
    if v_var.stock < v_qty then
      raise exception 'Sem estoque: % (%)', v_var.name, v_var.size;
    end if;

    update public.product_variants
       set stock = stock - v_qty, sold = sold + v_qty
     where id = v_var.id;

    v_item_profit := round(v_var.price * v_qty * v_var.pct / 100, 2);
    insert into public.sale_items (sale_id, variant_id, product_name, size, price, quantity, consignment_id, profit)
    values (v_sale, v_var.id, v_var.name, v_var.size, v_var.price, v_qty, v_var.consignment_id, v_item_profit);

    v_total := v_total + v_var.price * v_qty;
    v_profit := v_profit + v_item_profit;
    if v_var.consignment_id is not null and not (v_var.consignment_id = any (v_consignments)) then
      v_consignments := v_consignments || v_var.consignment_id;
    end if;
  end loop;

  update public.sales
     set total = v_total,
         profit = v_profit,
         consignment_id = case when cardinality(v_consignments) = 1 then v_consignments[1] end
   where id = v_sale;

  if p_method = 'tab' then
    -- "até o fechamento da sacola": o prazo mais curto entre as sacolas das peças vendidas
    -- (sem sacola nas peças: o da sacola aberta que vence primeiro)
    select min(return_by) into v_end from public.consignments
     where store_id = v_store and status = 'open'
       and (cardinality(v_consignments) = 0 or id = any (v_consignments));

    v_base := trunc(v_total / v_n, 2);
    for i in 1..v_n loop
      if coalesce(p_due_by_consignment, false) and v_end is not null then
        v_days := greatest(0, v_end - v_today);
        v_due := v_today + ceil(v_days::numeric * i / v_n)::int;
      else
        -- uma por mês a partir da primeira data (padrão: daqui a 30 dias)
        v_due := (coalesce(p_first_due_on, v_today + 30) + make_interval(months => i - 1))::date;
      end if;
      insert into public.installments (store_id, sale_id, number, total_installments, amount, due_on)
      values (v_store, v_sale, i, v_n,
              case when i = v_n then v_total - v_base * (v_n - 1) else v_base end,
              v_due);
    end loop;
  end if;

  return v_sale;
end;
$$;
revoke execute on function public.finalize_sale(jsonb, text, int, text, text, date, boolean, boolean) from public, anon;
grant execute on function public.finalize_sale(jsonb, text, int, text, text, date, boolean, boolean) to authenticated;

-- ─────────────────────────────────────────── 8. lembretes do Caderninho (agendador)
-- O agendador não tem login: chama estas funções com o segredo CRON_SECRET.
-- O banco guarda só o hash SHA-256 dele em private.config (key = 'cron_hash').

create or replace function public.reminders_due_today(p_secret text)
returns table (
  installment_id uuid, kind text, store_name text, store_slug text, wa_instance text,
  message_template text, pix_key text, customer_name text, customer_whatsapp text,
  number int, total_installments int, amount numeric, due_on date
)
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_today date := public.today_brazil();
begin
  if not private.secret_ok(p_secret) then
    raise exception 'não autorizado' using errcode = '42501';
  end if;
  return query
  select i.id,
         case when i.due_on > v_today then 'before'
              when i.due_on = v_today then 'due'
              else 'overdue' end,
         st.name, st.slug, st.wa_instance, st.reminder_message, st.pix_key,
         s.customer_name, s.customer_whatsapp, i.number, i.total_installments, i.amount, i.due_on
    from public.installments i
    join public.sales s on s.id = i.sale_id
    join public.stores st on st.id = i.store_id
   where i.paid_at is null
     and s.auto_reminders
     and s.customer_whatsapp is not null
     and st.reminders_enabled
     and st.wa_instance is not null
     and (i.last_reminder_on is null or i.last_reminder_on < v_today)
     and (
           -- X dias antes do vencimento
           (st.reminder_days_before > 0 and i.due_on - st.reminder_days_before = v_today)
           -- no dia do vencimento
        or i.due_on = v_today
           -- depois de vencida: repete a cada N dias, até o limite
        or (i.due_on < v_today
            and i.overdue_reminders_sent < st.reminder_max_overdue
            and v_today - greatest(i.due_on, coalesce(i.last_reminder_on, i.due_on)) >= st.reminder_repeat_days)
         )
   order by st.id, i.due_on
   limit 200;
end;
$$;
revoke execute on function public.reminders_due_today(text) from public, authenticated;
grant execute on function public.reminders_due_today(text) to anon;

create or replace function public.record_reminder(p_secret text, p_installment uuid, p_kind text)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if not private.secret_ok(p_secret) then
    raise exception 'não autorizado' using errcode = '42501';
  end if;
  update public.installments
     set last_reminder_on = public.today_brazil(),
         reminders_sent = reminders_sent + 1,
         overdue_reminders_sent = overdue_reminders_sent + case when p_kind = 'overdue' then 1 else 0 end
   where id = p_installment and paid_at is null;
end;
$$;
revoke execute on function public.record_reminder(text, uuid, text) from public, authenticated;
grant execute on function public.record_reminder(text, uuid, text) to anon;

-- ─────────────────────────────────────────── 9. funções antigas

drop function public.finalizar_venda(jsonb, text, int, text);
drop function public.finalizar_venda(jsonb, text, int, text, text, date, boolean, boolean);
drop function public.cobrancas_do_dia(text);
drop function public.registrar_cobranca(text, uuid, text);
drop function public.criar_loja_no_cadastro();
drop function public.sincronizar_venda_paga();
drop function public.validar_sacola_da_loja();
drop function public.validar_produto_da_loja();
drop function public.slug_disponivel(text);
drop function public.hoje_brasil();
drop function private.segredo_ok(text);
drop function public.minha_loja_id();
