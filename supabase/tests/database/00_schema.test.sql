-- Schema in English: tables, columns and functions (TDD: written before the rename migration).
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(30);

-- tables
select has_table('public', 'stores', 'stores table exists');
select has_table('public', 'suppliers', 'suppliers table exists');
select has_table('public', 'consignments', 'consignments table exists');
select has_table('public', 'products', 'products table exists');
select has_table('public', 'product_variants', 'product_variants table exists');
select has_table('public', 'sales', 'sales table exists');
select has_table('public', 'sale_items', 'sale_items table exists');
select has_table('public', 'installments', 'installments table exists');
select has_table('private', 'config', 'private.config table exists');

-- the Portuguese names are gone
select hasnt_table('public', 'lojas', 'lojas was renamed');
select hasnt_table('public', 'sacolas', 'sacolas was renamed');
select hasnt_table('public', 'vendas', 'vendas was renamed');
select hasnt_table('public', 'parcelas', 'parcelas was renamed');
select hasnt_schema('privado', 'privado schema was renamed');

-- columns
select columns_are('public', 'stores', array[
  'id', 'owner_id', 'name', 'slug', 'city', 'whatsapp', 'theme', 'font', 'photo_shape', 'logo_url', 'cover_url',
  'wa_instance', 'wa_group_id', 'wa_group_name', 'created_at',
  'reminders_enabled', 'reminder_days_before', 'reminder_repeat_days', 'reminder_max_overdue', 'reminder_message', 'pix_key',
  'custom_color', 'top_notice', 'highlight_label', 'highlight_title', 'highlight_text', 'highlight_button',
  'new_arrivals_title', 'about_title', 'about_text', 'contact_text', 'benefits', 'sections', 'instagram', 'tiktok'
]);
select columns_are('public', 'suppliers', array['id', 'store_id', 'name', 'profit_percent', 'term_days', 'created_at']);
select columns_are('public', 'consignments', array[
  'id', 'store_id', 'supplier_id', 'name', 'received_on', 'return_by', 'profit_percent', 'status', 'closed_at', 'created_at'
]);
select columns_are('public', 'products', array[
  'id', 'store_id', 'consignment_id', 'name', 'category', 'description', 'color', 'price', 'photos', 'visible',
  'announced_at', 'created_at'
]);
select columns_are('public', 'product_variants', array['id', 'product_id', 'store_id', 'size', 'barcode', 'stock', 'sold']);
select columns_are('public', 'sales', array[
  'id', 'store_id', 'consignment_id', 'total', 'profit', 'payment_method', 'installments', 'paid',
  'customer_name', 'customer_whatsapp', 'auto_reminders', 'created_at'
]);
select columns_are('public', 'sale_items', array[
  'id', 'sale_id', 'variant_id', 'product_name', 'size', 'price', 'quantity', 'consignment_id', 'profit'
]);
select columns_are('public', 'installments', array[
  'id', 'store_id', 'sale_id', 'number', 'total_installments', 'amount', 'due_on', 'paid_at',
  'reminders_sent', 'overdue_reminders_sent', 'last_reminder_on', 'created_at'
]);
select columns_are('private', 'config', array['key', 'value']);

-- functions
select has_function('public', 'my_store_id', 'my_store_id() exists');
select has_function('public', 'is_slug_available', array['text'], 'is_slug_available(text) exists');
select has_function('public', 'finalize_sale',
  array['jsonb', 'text', 'integer', 'text', 'text', 'date', 'boolean', 'boolean'], 'finalize_sale(...) exists');
select has_function('public', 'reminders_due_today', array['text'], 'reminders_due_today(text) exists');
select has_function('public', 'record_reminder', array['text', 'uuid', 'text'], 'record_reminder(...) exists');
select hasnt_function('public', 'finalizar_venda', 'old finalizar_venda is gone');
select hasnt_function('public', 'minha_loja_id', 'old minha_loja_id is gone');

select * from finish();
rollback;
