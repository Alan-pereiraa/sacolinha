# Módulos

Cada pasta aqui é uma parte do negócio da Sacolinha. O código é em inglês e os textos da tela em português.

```
src/modules/<módulo>/
  actions.ts      Server Actions chamadas pelas telas (validam a entrada e chamam o service)
  service.ts      regras do negócio, sem saber de banco nem de tela
  repository.ts   consultas ao Supabase
  schemas.ts      validação com zod
  components/     componentes de tela só deste módulo
  *.test.ts       testes do service com Vitest (escritos antes da funcionalidade)
```

Módulos previstos: `stores`, `catalog`, `consignments`, `sales`, `tab` (caderninho), `customers`,
`storefront` (vitrine), `marketing` (divulgar), `messaging` (WhatsApp) e `reports`.

Um módulo não importa os arquivos internos de outro: só o que o outro exporta no `index.ts`.
O código que ainda está em `src/lib` e `src/app/painel` vem para cá aos poucos, um módulo por vez,
sempre com os testes primeiro.
