import { Params } from 'nestjs-pino';
import { Environment } from '../config/environment';

/** JSON lines in production, so the cloud can search them; readable text during development. */
export function loggerOptions(environment: Pick<Environment, 'NODE_ENV' | 'LOG_LEVEL'>): Params {
  return {
    pinoHttp: {
      level: environment.LOG_LEVEL,
      transport: environment.NODE_ENV === 'development' ? { target: 'pino-pretty' } : undefined,
      // Never write logins or sessions to the logs.
      redact: ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]'],
      // The load balancer asks every few seconds, which would drown everything else.
      autoLogging: { ignore: (request) => request.url?.startsWith('/health') ?? false },
    },
  };
}
