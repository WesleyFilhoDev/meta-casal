# Metas do Casal 2027

Aplicação web para um casal definir as metas de 2027, acompanhar uma meta financeira por aportes e deixar tudo com a própria cara (nome, cores e fotos).

**Stack:** Next.js 16 (App Router), TypeScript, Tailwind CSS 4, Prisma 7, PostgreSQL (NeonDB), Auth.js v5, Zod 4, UploadThing.

## Rodar localmente

Requer Node 22.12+ e um PostgreSQL (local ou uma branch do Neon).

```bash
cp .env.example .env   # preencha DATABASE_URL, DIRECT_URL e AUTH_SECRET
npm install
npm run db:deploy      # aplica as migrações
npm run dev
```

No **GitHub Codespaces** funciona da mesma forma, na porta 3000. Para o login com Google ali, cadastre também `https://NOME-DO-CODESPACE-3000.app.github.dev/api/auth/callback/google` como URI de redirecionamento.

## Variáveis de ambiente

| Variável | Obrigatória | Para quê |
|---|---|---|
| `DATABASE_URL` | sim | Conexão **com pool** do Neon (host com `-pooler`), usada pelo app |
| `DIRECT_URL` | sim | Conexão **direta** do Neon, usada pelas migrações |
| `AUTH_SECRET` | sim | Assina as sessões. Gere com `openssl rand -base64 32` |
| `AUTH_TRUST_HOST` | fora da Vercel | `true` ao usar `npm start` |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | não | Login com Google. Sem elas, o botão não aparece |
| `UPLOADTHING_TOKEN` | não | Envio de fotos. Sem ele, o botão não aparece |

## Publicar na Vercel

1. **Neon:** crie o projeto e copie as duas URLs de conexão.
2. **Migrações:** com `DIRECT_URL` de produção no ambiente, rode `npm run db:deploy`. Repita a cada nova migração, antes de publicar.
3. **Google:** no Google Cloud Console, crie um cliente OAuth do tipo "Aplicativo da Web" com o URI de redirecionamento `https://SEU-DOMINIO/api/auth/callback/google` (e `http://localhost:3000/api/auth/callback/google` para desenvolvimento).
4. **UploadThing:** crie um app e copie o token (formato da v7).
5. **Vercel:** importe o repositório, cadastre as variáveis e publique.

### Conferir depois de publicar

Estes pontos dependem de contas externas e não são cobertos pelos testes automatizados:

- [ ] Entrar com o Google cria a conta e o espaço.
- [ ] Entrar com o Google usando um e-mail já cadastrado com senha mostra o aviso para usar a senha.
- [ ] Enviar uma foto: ela aparece na galeria e pode virar capa.
- [ ] Excluir a foto também remove o arquivo no painel do UploadThing.

## Testes

```bash
npm run lint
npm run typecheck
npm test                              # unitários
npm run build && npm run test:e2e     # ponta a ponta, só com banco local
```

Os testes ponta a ponta criam contas no banco de `DATABASE_URL` e se recusam a rodar fora de `localhost`. Na primeira vez, instale o navegador com `npx playwright install chromium`.

## Decisões do projeto

- **Dinheiro em centavos inteiros**, sem arredondamento de ponto flutuante. Limite de R$ 20 milhões por valor.
- **Datas de calendário** gravadas sem hora, para não mudarem de dia por fuso.
- **Autorização em `requireSpace()`** (`src/lib/space.ts`): toda página e action passa por ela, e toda consulta filtra pelo espaço do casal. O `src/proxy.ts` (antigo middleware) só redireciona.
- **Google e senha não são vinculados automaticamente**: o e-mail do cadastro com senha não é verificado.
- **Convite** vale 7 dias, uma única vez, para no máximo duas pessoas. Quem já tem metas ou fotos precisa excluí-las antes de entrar em outro espaço.
- **Overrides no `package.json`**: `effect` e `mysql2` são dependências indiretas fixadas em versões com correções de segurança.

Ainda não há recuperação de senha, verificação de e-mail nem limite de tentativas de login.
