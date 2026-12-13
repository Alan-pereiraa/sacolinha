# Código compartilhado

O que qualquer módulo pode usar.

```
src/shared/
  db/             clientes do Supabase (servidor, navegador, proxy, público) e database.types.ts
  ui/             componentes de tela genéricos
  integrations/   serviços de fora (Evolution API do WhatsApp)
  utils/          funções pequenas (formatar dinheiro, datas, slug)
```

`db/database.types.ts` é gerado a partir do banco local: rode `npm run db:types` depois de criar uma migração.
