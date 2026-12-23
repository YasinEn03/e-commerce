# E-Commerce

[![CI](https://github.com/YasinEn03/e-commerce/actions/workflows/ci.yml/badge.svg)](https://github.com/YasinEn03/e-commerce/actions/workflows/ci.yml)

Backend for an online shop, built to be run in the cloud: NestJS, TypeScript, PostgreSQL and Docker.

## Start

You need Docker.

```bash
docker compose up --build
```

This starts PostgreSQL, Keycloak and a local queue, creates the tables and starts the API and the
worker that processes orders:

- API documentation (Swagger): http://localhost:3000/api
- Health: http://localhost:3000/health/ready
- Keycloak (login): http://localhost:8080, `admin` / `admin`

`docker compose down` stops everything. Add `--volumes` to delete the data as well.

## What works today

| Endpoint | Purpose | Who |
|---|---|---|
| `GET /products?page=1&limit=20` | List products | Everybody |
| `GET /products/:id` | Read one product | Everybody |
| `POST /products` | Create a product | `admin` |
| `PATCH /products/:id` | Change a product | `admin` |
| `DELETE /products/:id` | Delete a product | `admin` |
| `POST /orders` | Place an order | Logged in |
| `GET /orders`, `GET /orders/:id` | Read orders | Own orders, `admin` all |
| `GET /health/live` | Is the process running? | Everybody |
| `GET /health/ready` | Can it handle requests, including the database? | Everybody |

## How an order is processed

```mermaid
sequenceDiagram
  actor Customer
  Customer->>API: POST /orders
  API->>Database: Reserve stock, save order and message (one transaction)
  API-->>Customer: Order "pending"
  Worker->>Database: Fetch message
  Worker->>Queue: Send message
  Queue->>Worker: Deliver message
  Worker->>Database: Take payment (simulated), order "paid" or "cancelled"
```

- **No order gets lost:** order and message are saved together. If the queue is down, the message waits
  in the database.
- **No double payment:** the queue may deliver a message twice, but an order is only processed while it
  is `pending`.
- **Broken messages** move to a separate queue after five attempts and don't block the others.
- **Declined payments** return the reserved stock. The simulation declines totals above 10,000 €.

## AWS

The AWS setup and the automatic deployment are described in [infra/README.md](infra/README.md).

## Login

The API accepts access tokens from an OpenID Connect provider: Keycloak on your computer, and AWS
Cognito is supported for the cloud. New endpoints need a login unless they are marked `@Public()`.

The local Keycloak has two example users, `admin` and `customer`. Their password is their name. To
get a token:

```bash
curl http://localhost:8080/realms/e-commerce/protocol/openid-connect/token \
  -d "grant_type=password&client_id=e-commerce-dev&username=admin&password=admin"
```

Copy `access_token` from the answer into "Authorize" in Swagger. It is valid for five minutes.

## Development

You need Node.js 24, PostgreSQL, Keycloak and the queue: `docker compose up postgres keycloak sqs`.

```bash
cd apps/api
cp .env.example .env     # DB_NAME, DB_PASSWORD, ...
npm ci
npm run migration:run
npm run start:dev        # API
npm run start:worker     # worker, in a second terminal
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
