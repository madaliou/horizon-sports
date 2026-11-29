type Fields = Record<string, string | number | boolean | null>

const SECRET_ENV = [
  "DATABASE_URL",
  "DIRECT_DATABASE_URL",
  "JWT_ACCESS_SECRET",
  "JWT_REFRESH_SECRET",
  "ADMIN_PASSWORD",
  "CRON_SECRET",
  "BLOB_READ_WRITE_TOKEN",
]

const PATTERNS: [RegExp, string][] = [
  [/\b([a-z][a-z0-9+.-]*:\/\/)[^\s:@/]+:[^\s@/]+@/gi, "$1[redacted]@"],
  [/\beyJ[\w-]+\.[\w-]+\.[\w-]+/g, "[jwt]"],
  [/\$argon2(?:id|i|d)\$[^\s"'`]+/g, "[hash]"],
  [/\$2[aby]?\$\d{2}\$[./A-Za-z0-9]{53}/g, "[hash]"],
  [/[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}\b/gi, "[email]"],
  [/((?:password|passwordHash|token|secret)\w*["']?\s*[:=]\s*)("[^"]*"|'[^']*'|[^\s,}]+)/gi, "$1[redacted]"],
]

const STACK_LINES = 15

function secretValues(): string[] {
  const values: string[] = []
  for (const name of SECRET_ENV) {
    const value = process.env[name]
    if (!value || value.length < 8) continue
    values.push(value)
    try {
      const password = decodeURIComponent(new URL(value).password)
      if (password.length >= 4) values.push(password)
    } catch {}
  }
  return values
}

function redact(text: string): string {
  let result = text
  for (const value of secretValues()) result = result.split(value).join("[secret]")
  for (const [pattern, replacement] of PATTERNS) result = result.replace(pattern, replacement)
  return result
}

function describe(error: unknown): Fields {
  if (!(error instanceof Error)) {
    return { errorName: "unknown", errorMessage: redact(String(error)) }
  }
  const code = (error as { code?: unknown }).code
  const cause = error.cause instanceof Error ? `${error.cause.name}: ${error.cause.message}` : null
  return {
    errorName: error.name,
    errorMessage: redact(error.message),
    errorCode: typeof code === "string" || typeof code === "number" ? code : null,
    errorCause: cause ? redact(cause) : null,
    stack: error.stack ? redact(error.stack.split("\n").slice(0, STACK_LINES).join("\n")) : null,
  }
}

function write(level: "info" | "error", message: string, fields?: Fields) {
  const line = JSON.stringify({ level, message, ...fields, at: new Date().toISOString() })
  if (level === "error") console.error(line)
  else console.log(line)
}

export const logger = {
  info(message: string, fields?: Fields) {
    write("info", message, fields)
  },
  error(message: string, fields?: Fields) {
    write("error", message, fields)
  },
  exception(message: string, error: unknown, fields?: Fields) {
    write("error", message, { ...fields, ...describe(error) })
  },
}
