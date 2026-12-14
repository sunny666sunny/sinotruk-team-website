type DatabaseEnvironment = {
  DATABASE_URL?: string
  DIRECT_URL?: string
}

export function requirePostgresUrl(value: string | undefined): string {
  if (!value) throw new Error('DATABASE_URL must be configured')
  if (!/^postgres(?:ql)?:\/\//.test(value)) {
    throw new Error('DATABASE_URL must be a PostgreSQL connection string')
  }
  return value
}

export function resolveMigrationUrl(environment: DatabaseEnvironment): string {
  return requirePostgresUrl(environment.DIRECT_URL || environment.DATABASE_URL)
}
