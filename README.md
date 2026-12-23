# E-Commerce

[![CI](https://github.com/YasinEn03/e-commerce/actions/workflows/ci.yml/badge.svg)](https://github.com/YasinEn03/e-commerce/actions/workflows/ci.yml)

Backend for an online shop, built to be run in the cloud: NestJS, TypeScript, PostgreSQL and Docker.

## Start

You need Docker.

```bash
docker compose up --build
```

This starts PostgreSQL, creates the tables and starts the API:

- API documentation (Swagger): http://localhost:3000/api
- Health: http://localhost:3000/health/ready

`docker compose down` stops everything. Add `--volumes` to delete the data as well.

## What works today

| Endpoint | Purpose |
|---|---|
| `GET /products?page=1&limit=20` | List products |
| `GET /products/:id` | Read one product |
| `POST /products` | Create a product |
| `PATCH /products/:id` | Change a product |
| `DELETE /products/:id` | Delete a product |
| `GET /health/live` | Is the process running? |
| `GET /health/ready` | Can it handle requests, including the database? |

There is no login yet, so the API must not be reachable from the internet
([#5](https://github.com/YasinEn03/e-commerce/issues/5)). Orders, the AWS infrastructure and the
automatic deployment are planned in the [issues](https://github.com/YasinEn03/e-commerce/issues).

## Development

You need Node.js 24 and a PostgreSQL database, for example `docker compose up postgres`.

```bash
cd apps/api
cp .env.example .env     # DB_NAME, DB_PASSWORD, ...
npm ci
npm run migration:run
npm run start:dev
```

| Command | Purpose |
|---|---|
| `npm test` | Unit tests |
| `npm run test:e2e` | End-to-end tests. **Empties the database**, so its name must end with `_test` |
| `npm run lint:check`, `npm run typecheck` | Static checks |
| `npm run migration:generate -- src/database/migrations/Name` | Create a migration after changing an entity |
| `npm run migration:run`, `npm run migration:revert` | Apply all migrations, undo the latest |

The end-to-end tests use the database `ecommerce_test`. Create it once:

```bash
docker compose exec postgres createdb -U ecommerce ecommerce_test
```

Every pull request runs these checks, applies and undoes the migrations on an empty database, and
starts the Docker stack.
