# Diretório Saúde Familiar

Site simples, protegido por senha, com um índice de links para as fichas no Notion e os arquivos no Google Drive. Nenhum dado de saúde fica neste repositório.

- `public/` — a página de índice e o estilo.
- `src/index.js` — pede a senha antes de mostrar qualquer página.
- A senha **não** está no código. Ela fica no Cloudflare como Secret com o nome `SENHA`.

Hospedagem: Cloudflare Workers, ligado a este repositório (cada mudança enviada ao GitHub publica o site sozinho).

## Padrão dos links

- Links para o Google Drive apontam sempre para **pastas** (pasta principal ou `anexos`), nunca para um arquivo. Cada atualização de ficha cria um arquivo novo no Drive, e um link de arquivo quebraria.
- Links para o Notion apontam para as páginas, que não mudam.
