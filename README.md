# Urlix — API (mini-link-backend)

> Seus links menores, suas possibilidades maiores.

API do Urlix, plataforma SaaS de encurtamento, gerenciamento e monitoramento de URLs.
NestJS + PostgreSQL + TypeORM. O frontend fica em `mini-link-frontend`.

## Rodando localmente

Requisitos: Node 20+ (`.nvmrc` = 22) e Docker.

```bash
cp .env.example .env
docker compose up -d          # Postgres 16 em localhost:5434
npm install
npm run migration:run
npm run seed                  # admin@urlix.dev / admin123 · demo@urlix.dev / demo1234 (só dev)
npm run start:dev             # http://localhost:3003/api · Swagger em /api/docs
```

- Prefixo `/api` para toda a API (via `RouterModule`, ver `src/app.routes.ts`).
- O link curto público responde na raiz: `GET /:code` → 302 para a URL original.
- Autenticação: `Authorization: Bearer <token>`.
- E-mails em dev (`MAIL_TRANSPORT=console`) aparecem no log do servidor.

Testes: `npm test` · Lint: `npm run lint`.

## Deploy (Render)

O `render.yaml` cria o Postgres e a API num Blueprint (**New > Blueprint** no painel do Render, apontando para este repositório).

1. Na criação, preencha `SHORT_BASE_URL` com a URL que o Render der à API (ex.: `https://urlix-api.onrender.com`) e `FRONTEND_URL` com a URL do frontend na Vercel. `JWT_SECRET` e `CLICK_HASH_SALT` são gerados pelo Render.
2. As migrations rodam a cada start (`npm run migration:run:prod`); não há seed em produção.
3. Confira `GET /api/health`.

Antes de subir, a API confere as variáveis (`src/config/env.check.ts`): em produção ela recusa `JWT_SECRET` fraco ou de exemplo e `SHORT_BASE_URL`/`FRONTEND_URL` vazios ou em localhost, e avisa no log se o e-mail ainda está em `console`.

Pontos de atenção no plano free:

- **A API dorme após 15 min sem acesso.** O primeiro clique num link curto depois disso espera ~1 min. Para um encurtador, o plano Starter (sem hibernação) é o recomendado.
- **O Postgres free expira em 30 dias.** Para manter de graça, use um Postgres externo (ex.: Neon): remova o bloco `databases` do `render.yaml` e defina `DATABASE_URL` com `DATABASE_SSL=true`.
- **E-mail:** com `MAIL_TRANSPORT=console` o link de recuperação de senha só aparece no log. Para enviar de verdade, configure `MAIL_TRANSPORT=smtp` e `SMTP_*`.
- **Domínio curto:** enquanto não houver domínio próprio, os links saem como `urlix-api.onrender.com/<código>`. Com domínio, aponte-o para a API e troque `SHORT_BASE_URL`.
