# Hubfy Tasks

Sistema de gerenciamento de tarefas com autenticação e isolamento por usuário.

## Stack

- Next.js 16 (App Router)
- React 19
- TypeScript
- Tailwind CSS
- Prisma ORM + MySQL 8
- Autenticação com JWT em cookie HttpOnly
- Docker / Docker Compose

## Como rodar (Docker)

Subir app + banco:

```bash
docker-compose up --build
```

Acesse:

- `http://localhost:3000`

## Variáveis de ambiente

No `docker-compose.yml` o projeto usa:

- `DATABASE_URL=mysql://hubfy_user:hubfy_password@mysql:3306/hubfy_tasks`
- `JWT_SECRET=...`
- `JWT_EXPIRES_IN=7d`

Observação:

- O login grava o token em `Set-Cookie: token=...` (HttpOnly). O frontend faz `fetch(..., { credentials: 'include' })`.

## Fluxo de autenticação

- **Register**: cria usuário.
- **Login**: retorna JSON e define cookie HttpOnly `token`.
- **Middleware**: protege páginas, verificando **presença** do cookie/Authorization header.
- **API /tasks**: valida JWT (cookie ou Bearer).
- **Logout**: remove cookie via `/api/auth/logout`.

## Prisma + MySQL

- Schema Prisma em `prisma/schema.prisma`.
- O MySQL inicializa via `database/schema.sql`.
- O enum de status do MySQL é minúsculo (`pending`, `in_progress`, `completed`) e o Prisma faz `@map(...)` para `PENDING`, `IN_PROGRESS`, `COMPLETED`.

## Estrutura do projeto

- `src/app/api/*`: rotas da API
- `src/app/*`: páginas (login/register/dashboard)
- `src/lib/*`: Prisma/JWT/bcrypt
- `prisma/*`: schema Prisma
- `database/*`: init SQL do MySQL

## Testes

```bash
npm test
npm run test:coverage
```

## Documentação da API

Veja `API.md`.

