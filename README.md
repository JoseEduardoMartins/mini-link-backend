# mini-link — API (mini-link-backend)

> Seus links menores, suas possibilidades maiores.

API do mini-link, plataforma SaaS de encurtamento, gerenciamento e monitoramento de URLs.
NestJS + MySQL 8 / TiDB + TypeORM. O frontend fica em `mini-link-frontend`.

## Rodando localmente

Requisitos: Node 20+ (`.nvmrc` = 22) e Docker.

```bash
cp .env.example .env
docker compose up -d          # MySQL 8.4 em localhost:3311 (UTC, utf8mb4)
npm install
npm run migration:run
npm run seed                  # admin@mini-link.dev / admin123 · demo@mini-link.dev / demo1234 (só dev)
npm run start:dev             # http://localhost:3003/api · Swagger em /api/docs
```

- Prefixo `/api` para toda a API (via `RouterModule`, ver `src/app.routes.ts`).
- O link curto público responde na raiz: `GET /:code` → 302 para a URL original.
- Autenticação: `Authorization: Bearer <token>`.
- E-mails em dev (`MAIL_TRANSPORT=console`) aparecem no log do servidor.

Testes: `npm test` · Lint: `npm run lint`.

## Deploy (Render + TiDB Cloud)

A API roda no Render e o banco é o TiDB Cloud (compatível com MySQL). O `render.yaml` descreve o serviço (**New > Blueprint** no painel do Render, apontando para este repositório).

1. No TiDB, crie o banco uma vez (o nome tem hífen, então vai entre crases):

   ```sql
   CREATE DATABASE `mini-link-database`;
   ```

   As tabelas e o catálogo de planos são criados pelas migrations, que rodam a cada start (`npm run migration:run:prod`). Não há seed em produção.
2. No Render, preencha `DATABASE_HOST` e `DATABASE_USERNAME` (o usuário do TiDB vem com prefixo, ex.: `xxxx.root`) e `DATABASE_PASSWORD` com os dados da tela *Connect* do TiDB. `DATABASE_PORT=4000`, `DATABASE_NAME=mini-link-database` e `DATABASE_SSL=true` já vêm no blueprint. O TiDB exige TLS e usa certificado público, então a verificação do certificado fica ligada. Não defina `DATABASE_URL`: ela tem prioridade sobre os campos.
3. Preencha `SHORT_BASE_URL` com a URL que o Render der à API (ex.: `https://mini-link-backend-az1e.onrender.com`) e `FRONTEND_URL` com a URL do frontend na Vercel. `JWT_SECRET` e `CLICK_HASH_SALT` são gerados pelo Render.
4. Confira `GET /api/health`.
5. Para ter um administrador, crie a conta pelo site e promova-a no SQL Editor do TiDB: ``UPDATE users SET role = 'admin' WHERE email = '...';``

Antes de subir, a API confere as variáveis (`src/config/env.check.ts`): em produção ela recusa `JWT_SECRET` fraco ou de exemplo e `SHORT_BASE_URL`/`FRONTEND_URL` vazios ou em localhost, e avisa no log se o e-mail ainda está em `console`.

Sobre o banco:

- **Datas em UTC.** As colunas são `datetime(3)` gravadas em UTC (`timezone: 'Z'` na conexão; o servidor também deve estar em UTC, como o TiDB Cloud e o `docker-compose.yml`). O fuso do usuário só entra no analytics: o início de cada dia local é calculado na aplicação e o agrupamento por dia usa `CONVERT_TZ` com o nome do fuso (com deslocamento fixo de reserva se o banco não tiver as tabelas de fuso).
- **Maiúsculas.** As tabelas usam `utf8mb4_unicode_ci` (busca sem diferenciar maiúsculas e acentos); o código do link curto usa `utf8mb4_bin`, então `abc` e `ABC` são links diferentes.

Pontos de atenção no plano free:

- **A API dorme após 15 min sem acesso.** O primeiro clique num link curto depois disso espera ~1 min. Para um encurtador, o plano Starter (sem hibernação) é o recomendado.
- **Distância até o banco:** a API fica em Oregon; escolha para o TiDB a região mais próxima disponível. O redirect usa cache em memória, mas o primeiro acesso de cada link paga a distância.
- **E-mail:** com `MAIL_TRANSPORT=console` o link de recuperação de senha só aparece no log. Para enviar de verdade, configure `MAIL_TRANSPORT=smtp` e `SMTP_*`.
- **IP do visitante:** no Render o último proxy do `X-Forwarded-For` não é o visitante, então em produção o IP vem do header `CF-Connecting-IP` da Cloudflare (rate limit e visitantes únicos dependem dele). Se a API sair de trás da Cloudflare, ajuste `CLIENT_IP_HEADER` (ou `none`), senão o header pode ser forjado.
- **Domínio curto:** enquanto não houver domínio próprio, os links saem como `mini-link-backend-az1e.onrender.com/<código>`. Com domínio, aponte-o para a API e troque `SHORT_BASE_URL`.
