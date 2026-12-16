const CHUNK_SIZE = 450

export async function toEnglish(text: string, previous?: { source: string; english: string }, max = 255): Promise<string> {
  const source = text.trim()
  if (!source) return ""
  if (previous && previous.source === source && previous.english.trim()) return previous.english
  const translated = await translate(source)
  return (translated || source).slice(0, max)
}

async function translate(source: string): Promise<string> {
  const chunks: string[] = []
  for (let index = 0; index < source.length; index += CHUNK_SIZE) chunks.push(source.slice(index, index + CHUNK_SIZE))
  const parts: string[] = []
  for (const chunk of chunks) {
    const part = await requestTranslation(chunk)
    if (!part) return ""
    parts.push(part)
  }
  return parts.join("")
}

async function requestTranslation(source: string): Promise<string> {
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(source)}&langpair=fr|en`
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) })
    if (!response.ok) return ""
    const data = (await response.json()) as { responseData?: { translatedText?: string } }
    const translated = decodeHtml(String(data.responseData?.translatedText ?? "")).trim()
    if (!translated || /MYMEMORY WARNING/i.test(translated) || translated === "QUERY LENGTH LIMIT EXCEEDED") return ""
    return translated
  } catch {
    return ""
  }
}

function decodeHtml(value: string) {
  return value
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
}
