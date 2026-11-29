type Fields = Record<string, string | number | boolean | null>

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
}
