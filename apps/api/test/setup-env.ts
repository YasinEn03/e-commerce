// Defaults for a local test database. CI and your shell can override them.
process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL ??= 'silent';
process.env.DB_HOST ??= 'localhost';
process.env.DB_USERNAME ??= 'ecommerce';
process.env.DB_PASSWORD ??= 'ecommerce';
process.env.DB_NAME ??= 'ecommerce_test';
