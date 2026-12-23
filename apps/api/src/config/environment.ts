import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { IsIn, IsInt, IsNotEmpty, IsString, IsUrl, Max, Min, validateSync } from 'class-validator';

/** All settings the API reads from environment variables. */
export class Environment {
  @IsIn(['development', 'test', 'production'])
  NODE_ENV: string = 'development';

  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 3000;

  @IsIn(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
  LOG_LEVEL: string = 'info';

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

/** Stops the application at startup if a setting is missing or invalid. */
export function validateEnvironment(variables: Record<string, unknown>): Environment {
  const environment = plainToInstance(Environment, variables, {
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
