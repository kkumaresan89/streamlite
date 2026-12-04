export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'silent';

const LEVELS: Record<LogLevel, number> = { debug: 10, info: 20, warn: 30, error: 40, silent: 100 };

export type LogFields = Record<string, unknown>;

export interface Logger {
  debug(msg: string, fields?: LogFields): void;
  info(msg: string, fields?: LogFields): void;
  warn(msg: string, fields?: LogFields): void;
  error(msg: string, fields?: LogFields): void;
  child(fields: LogFields): Logger;
}

export interface LoggerOptions {
  level?: LogLevel;
  write?: (line: string) => void;
}

function resolveLevel(value: string | undefined): LogLevel {
  if (value && value in LEVELS) return value as LogLevel;
  return 'info';
}

export function createLogger(service: string, options: LoggerOptions = {}, base: LogFields = {}): Logger {
  const level = options.level ?? resolveLevel(process.env.LOG_LEVEL);
  const write = options.write ?? ((line: string) => process.stdout.write(line + '\n'));
  const threshold = LEVELS[level];

  function emit(lvl: Exclude<LogLevel, 'silent'>, msg: string, fields?: LogFields): void {
    if (LEVELS[lvl] < threshold) return;
    const entry = { ts: new Date().toISOString(), level: lvl, service, msg, ...base, ...fields };
    write(JSON.stringify(entry));
  }

  return {
    debug: (msg, fields) => emit('debug', msg, fields),
    info: (msg, fields) => emit('info', msg, fields),
    warn: (msg, fields) => emit('warn', msg, fields),
    error: (msg, fields) => emit('error', msg, fields),
    child: (fields) => createLogger(service, { level, write }, { ...base, ...fields }),
  };
}
