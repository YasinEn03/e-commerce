import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { IsIn, IsInt, IsNotEmpty, IsString, IsUrl, Max, Min, validateSync } from 'class-validator';

/** Everything needed to reach the database. Enough for running migrations. */
export class DatabaseEnvironment {
  @IsString()
  @IsNotEmpty()
  DB_HOST!: string;

  @IsInt()
  @Min(1)
  @Max(65535)
  DB_PORT: number = 5432;

  @IsString()
  @IsNotEmpty()
  DB_USERNAME!: string;

  @IsString()
  @IsNotEmpty()
  DB_PASSWORD!: string;

  @IsString()
  @IsNotEmpty()
  DB_NAME!: string;

  // Kept as text: converting the string "false" to a boolean would give true.
  @IsIn(['true', 'false'])
  DB_SSL: string = 'false';
}

/** Settings of every program that keeps running. */
class ProcessEnvironment extends DatabaseEnvironment {
  @IsIn(['development', 'test', 'production'])
  NODE_ENV: string = 'development';

  @IsIn(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
  LOG_LEVEL: string = 'info';
}

/** All settings the API reads from environment variables. */
export class Environment extends ProcessEnvironment {
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 3000;

  /** Login provider that issues the tokens. Must match "iss" in the token exactly. */
  @IsUrl({ require_tld: false, require_protocol: true })
  OIDC_ISSUER!: string;

  /** Address of the provider's public keys. */
  @IsUrl({ require_tld: false, require_protocol: true })
  OIDC_JWKS_URI!: string;

  /** Name of this API at the login provider. */
  @IsString()
  @IsNotEmpty()
  OIDC_AUDIENCE!: string;
}

/** All settings of the worker that processes orders. */
export class WorkerEnvironment extends ProcessEnvironment {
  @IsUrl({ require_tld: false, require_protocol: true })
  ORDER_QUEUE_URL!: string;
}

/** Stops the application at startup if a setting is missing or invalid. */
export function validateEnvironment(variables: Record<string, unknown>): Environment {
  return validate(Environment, variables);
}

export function validateWorkerEnvironment(variables: Record<string, unknown>): WorkerEnvironment {
  return validate(WorkerEnvironment, variables);
}

export function validateDatabaseEnvironment(
  variables: Record<string, unknown>,
): DatabaseEnvironment {
  return validate(DatabaseEnvironment, variables);
}

function validate<T extends object>(type: new () => T, variables: Record<string, unknown>): T {
  const environment = plainToInstance(type, variables, {
    enableImplicitConversion: true,
    exposeDefaultValues: true,
  });
  const errors = validateSync(environment);

  if (errors.length > 0) {
    // Only names and rules, never values: the output ends up in the logs.
    const problems = errors.flatMap((error) => Object.values(error.constraints ?? {}));
    throw new Error(`Invalid environment variables: ${problems.join('; ')}`);
  }
  return environment;
}
