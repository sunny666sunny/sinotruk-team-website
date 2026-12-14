import type { FactPacket } from './types'

export type CrossEntry = {
  label: string
  url?: string
  facts: string[]
}

export type ValidatedSet = {
  topic: string
  corroborated: { text: string; sources: string[] }[]
  single: { text: string; sources: string[] }[]
}

/** Extract plain-text facts from raw source body (used for uploaded text files). */
export function factsFromText(label: string, raw: string): { label: string; facts: string[] } {
  const lines = raw
    .replace(/\r/g, '')
    .split(/\n{2,}/)
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter((s) => s.length > 12)
  return { label, facts: lines }
}

/** Build a synthetic fact packet from a standalone topic with no source body. */
export function packetFromTopic(topic: string): FactPacket {
  return { sourceUrl: '', sourceTitle: topic, facts: [], quotedEntities: [], productHints: [] }
}

/**
 * Cross-validate facts from multiple sources. A fact is "corroborated" when it
 * appears in two or more distinct sources; otherwise it is flagged as "single"
 * so the editor sees how much support each statement has.
 */
export function crossValidate(entries: CrossEntry[]): ValidatedSet {
  const cleaned = entries.map((entry) => ({ ...entry, facts: entry.facts.map((f) => f.replace(/\s+/g, ' ').trim()).filter(Boolean) }))
  const support: Map<string, { text: string; sources: string[] }> = new Map()

  for (const entry of cleaned) {
    const seen = new Set<string>()
    for (const fact of entry.facts) {
      if (seen.has(fact)) continue
      seen.add(fact)
      const existing = support.get(fact)
      if (existing) { if (!existing.sources.includes(entry.label)) existing.sources.push(entry.label) }
      else support.set(fact, { text: fact, sources: [entry.label] })
    }
  }

  const corroborated: { text: string; sources: string[] }[] = []
  const single: { text: string; sources: string[] }[] = []
  for (const item of support.values()) {
    if (item.sources.length >= 2) corroborated.push(item)
    else single.push(item)
  }

  return { topic: cleaned[0]?.label || '', corroborated, single }
}

/** Build an English editorial prompt grounded in the validated fact set. */
export function buildCrossPrompt(validated: ValidatedSet, topic: string): string {
  const corroborated = validated.corroborated.map((f) => `${f.text}  [来源: ${f.sources.join('、')}]`)
  const single = validated.single.map((f) => `${f.text}  [来源: ${f.sources.join('、')}]`)

  return `Write an original English commercial-truck procurement article about "${topic}". Use ONLY the cross-validated facts below.
Serve one clear buyer search intent and choose a structure that fits this topic instead of a generic five-paragraph template. Add practical information gain through a checklist, comparison method, verification boundary, or RFQ fields supported by the facts.
Prefer facts marked corroborated (confirmed by 2+ sources). Treat single-source facts with care and only reuse them when consistent; never present them as industry-wide claims.
Do not copy long phrases. Do not add numbers, model names, quotations, prices, rankings, authorization, warranty, financing, availability, delivery promises, or product claims that are absent from the facts. Do not state that SINOTRUK TEAM is the manufacturer.
Return strict JSON matching the GeneratedArticle contract for human review; never imply the draft is approved for automatic publication.

CORROBORATED FACTS (confirmed across sources):
${corroborated.length ? corroborated.join('\n') : '(none)'}

SINGLE-SOURCE FACTS (treat cautiously):
${single.length ? single.join('\n') : '(none)'}`
}