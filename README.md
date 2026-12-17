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
