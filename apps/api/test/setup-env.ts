// Defaults for a local test database. CI and your shell can override them.
process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL ??= 'silent';
process.env.DB_HOST ??= 'localhost';
process.env.DB_USERNAME ??= 'ecommerce';
process.env.DB_PASSWORD ??= 'ecommerce';
process.env.DB_NAME ??= 'ecommerce_test';
// Replaced by the tests that need a login.
process.env.OIDC_ISSUER ??= 'https://login.test';
process.env.OIDC_JWKS_URI ??= 'https://login.test/certs';
process.env.OIDC_AUDIENCE ??= 'shop-api';
process.env.ORDER_QUEUE_URL ??= 'http://queue.test/orders';
process.env.AWS_REGION ??= 'eu-central-1';
