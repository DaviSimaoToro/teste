# Kutz Prime Beef

React 19, TypeScript e Vite. Use Node.js 24 e npm.

1. Configure `VITE_SUPABASE_ANON_KEY` em `.env.local` a partir de `.env.example`.
   Use apenas a chave pública `anon`: o Vite inclui esse valor no navegador.
2. Execute `npm ci` e `npm run dev`.
3. Abra http://127.0.0.1:5173/.

`npm test` executa os testes de regras de negócio sem acessar a loja. `npm run build`
verifica os tipos e gera `dist/`. `npm run preview` serve o build na porta 4174.

## Integrações

O navegador consulta `v_catalogo`, `v_catalogo_faixas` e `v_catalogo_kit` diretamente
no Supabase. Os WebPs tratados são associados ao nome do arquivo da foto original.
Produtos novos usam a URL retornada pela consulta. Não há cópia local de preços ou estoque.

O Live Server pode servir `dist/` para visualizar o catálogo, mas não executa o
middleware de pedidos. Em desenvolvimento e preview, **Confirmar pedido** envia
um pedido real para a Kutz. Para publicar `dist/`, disponibilize a rota
`POST /api/catalogo/pedido` na mesma origem. O WhatsApp só abre por ação do cliente.

A sacola usa `localStorage` da origem atual. A conversão dos IDs antigos para UUIDs
funciona na mesma origem; a troca de porta não transfere dados entre navegadores ou sites.
