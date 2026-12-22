import type { ModelEffort, Register } from 'claude-code'
import { atom, read, update } from 'claude-code'

type Pick = { model: string; effort: ModelEffort; why: string }
type Level = { model: string; effort: ModelEffort }

// Keywords (Italian and English): null when no rule decides, so the small model answers.
const HARD = /\b(architettur|progetta|progettare|refactor|debug|bug|perch[eé] non|ottimizz|sicurezz|security|audit|migra|algoritm|dimostr|analizz|strategi|design|race condition|concorren|deadlock|flaky|memory leak|lock-free|token rotation|jwt|crittograf)/i
const MID = /\b(scriv|crea|creo|creiamo|modific|aggiung|corregg|fix|test|script|funzione|codice|write|create|implement|add|update)/i
const EASY = /^(ciao|grazie|ok|s[iì]|no|hi|thanks)\b|\b(traduci|riassumi|cos'?[eè]|che ore|definisci|elenca|ricordami|ripetimi|translate|summari[sz]e|what is|remind me)\b/i
// Small mechanical edits: cheapest model. shortcut: keyword list, extend as misses show up.
const TRIVIAL = /\b(typo|refuso|rinomin|rename|gitignore|fittizi|dummy)/i
const TAG = /\[(fable|opus|sonnet|haiku)(:(low|medium|high|xhigh|max))?\]/i

// Project threads wrap the person's words in a wake envelope: classify only what they wrote.
// shortcut: regex on the envelope tags, not a parser; if the envelope format changes it falls back to the full text.
export const userText = (text: string): string => {
  const own = [...text.matchAll(/<(?:message[^>]*trigger="true"[^>]*|cited[^>]*author="user"[^>]*)>([\s\S]*?)<\/(?:message|cited)>/g)].map(m => m[1]!.trim())
  return own.length ? own.join('\n') : text
}

// Bare replies ("ok", "sì grazie", "no"): they carry no task, so the assistant's previous message decides.
const ACK = /^(?:(?:ok|okay|va bene|s[iì]|no|certo|perfetto|d'accordo|approvo|procedi|vai|ciao|grazie(?: mille)?|yes|sure|go ahead|hi|thanks)(?![\p{L}\d])[\s,.!]*)+$/iu
const ACK_START = /^(?:ok|okay|va bene|s[iì]|no|ciao|yes|hi)(?![\p{L}\d])/iu
export const isAck = (text: string) => ACK.test(text.trim())
// Go-ahead verbs, only looked for in the assistant's message.
const GO = /\b(proced|approv|faccia|faccio|prepar|applic|proceed|go ahead)/i
// Sentences that report finished work ("ho aggiunto i test", "è tutto pronto"): not a proposal.
const REPORT = /\b(ho|abbiamo|stat[oaie]|finit[oaie]|completat[oaie]|conclus[oaie]|terminat[oaie]|tutto (?:pronto|fatto|a posto)|non (?:ci sono|c'è|resta|restano|rimane|rimangono)|i've|have|has|was|were|done|finished|nothing|nessun[ao]?)(?![\p{L}\d])/iu
// Level of the work proposed in the assistant's message, or null. Any question counts as a proposal, whatever its verb, even next to "I'm done".
export const proposed = (context: string): Pick | null => {
  const open = (context.match(/[^.!?\n]+[.!?]*/g) ?? []).filter(s => s.includes('?') || !REPORT.test(s))
  if (open.some(s => HARD.test(s) && (s.includes('?') || MID.test(s) || GO.test(s)))) return { model: 'opus', effort: 'high', why: 'complex' }
  if (open.some(s => s.includes('?') || MID.test(s) || GO.test(s))) return { model: 'sonnet', effort: 'medium', why: 'standard' }
  return null
}

export const classify = (text: string, context = ''): Pick | null => {
  const t = text.trim()
  const tag = t.match(TAG)
  if (tag) return { model: tag[1]!.toLowerCase(), effort: (tag[3]?.toLowerCase() ?? 'medium') as ModelEffort, why: 'manual' }
  if (HARD.test(t) || t.length > 1500) return { model: 'opus', effort: 'high', why: 'complex' }
  if (isAck(t)) return (/^no(?![\p{L}\d])/iu.test(t) ? null : proposed(context)) ?? { model: 'haiku', effort: 'low', why: 'simple' }
  if (TRIVIAL.test(t) && t.length < 120) return { model: 'haiku', effort: 'low', why: 'simple' }
  if (ACK_START.test(t) && MID.test(t)) return { model: 'sonnet', effort: 'medium', why: 'standard' }
  if (EASY.test(t) && t.length < 60) return { model: 'haiku', effort: 'low', why: 'simple' }
  if (MID.test(t)) return { model: 'sonnet', effort: 'medium', why: 'standard' }
  return null
}

const LEVELS: ModelEffort[] = ['low', 'medium', 'high', 'xhigh', 'max']
const MODELS = ['haiku', 'sonnet', 'opus', 'fable'] // shortcut: fable only by [fable] tag or Model ▲, rules never pick it (cost); needs an account that has it

// Fallback: the small model picks for cases the rules cannot decide.
// shortcut: one extra haiku call only for ambiguous prompts; on timeout or error it falls back to sonnet·medium.
export async function llmPick($: any, text: string, context = ''): Promise<Pick> {
  const dflt: Pick = { model: 'sonnet', effort: 'medium', why: 'standard' }
  try {
    const r = await $.model.complete({
      model: 'haiku',
      maxTokens: 60,
      timeoutMs: 15_000,
      prompt: `Pick the cheapest model that does the job well, and an effort. Reply with JSON only: {"model":"..","effort":"..","reason":"max 8 words"}.\nhaiku/low: lookups, short answers, translations, renames, typos, formatting, small talk, sample data.\nsonnet/medium: routine coding, tests, docs, scripts, edits in a few files, debugging a clear error.\nopus/high: design decisions, unclear bugs, performance, concurrency, security, wide refactors, risky reviews.\nEffort: low = quick; medium = default; high = correctness matters; xhigh|max only if asked.\nWhen torn between two, pick the higher.\n\nPrevious assistant reply (truncated; a short request may refer to it):\n${context || '(none)'}\n\nRequest:\n${text.slice(0, 2000)}`,
    })
    if (r.isAnswered === false) return dflt
    const o = JSON.parse(r.text.match(/\{[\s\S]*?\}/)![0])
    if (MODELS.slice(0, 3).includes(o.model) && LEVELS.includes(o.effort)) return { model: o.model, effort: o.effort as ModelEffort, why: String(o.reason ?? 'small model').slice(0, 60) }
  } catch {}
  return dflt
}

// Last assistant reply, so a short request ("do it", "the second one") is judged on what it refers to.
async function lastReply($: any): Promise<string> {
  try {
    const m: { role: string; text: string }[] = await $.session.messages()
    for (let i = m.length - 1; i >= 0; i--) if (m[i]!.role === 'assistant' && m[i]!.text.trim()) return m[i]!.text.trim().slice(-400) // the end: that is where the question is
  } catch {}
  return ''
}

const LAST = atom({ plugin: 'auto-model-effort', key: 'last' } as const, null as { text: string; pick: Pick } | null)
const VERSION = '0.4.2'
let prev: Level | undefined // last choice in use, baseline for stability
let seen: string | undefined // picker values last seen: a change means the user moved the picker
let held = false // user moved the picker: hands off until /mode or the Mode button
let choice: Pick | undefined // choice in use; a retry sets it directly, without going through prompt.submit
const USED = atom({ plugin: 'auto-model-effort', key: 'used' } as const, null as { model: string; effort?: string } | null)
const NEXT = atom({ plugin: 'auto-model-effort', key: 'next' } as const, null as Level | null)

// History: the user's corrections (retries with /retry, buttons, or picks in ask mode).
// shortcut: similarity by shared words (Jaccard), not by meaning; if it misfires, switch to the small model.
export type Fix = { words: string[]; model: string; effort: ModelEffort; text: string }
const words = (t: string) => [...new Set(t.toLowerCase().match(/[a-zàèéìòù]{4,}/g) ?? [])]
const sim = (a: string[], b: string[]) => {
  const i = a.filter(w => b.includes(w)).length
  return i / (a.length + b.length - i || 1)
}
// Needs at least 2 similar corrections; the most frequent level wins.
export const fromHistory = (hist: Fix[], text: string): Pick | null => {
  const w = words(text)
  const near = hist.filter(f => sim(w, f.words) >= 0.4)
  if (near.length < 2) return null
  const count = new Map<string, number>()
  for (const f of near) count.set(`${f.model}|${f.effort}`, (count.get(`${f.model}|${f.effort}`) ?? 0) + 1)
  const [best] = [...count.entries()].sort((a, b) => b[1] - a[1])
  const [model, effort] = best![0].split('|')
  return { model: model!, effort: effort as ModelEffort, why: 'history' }
}
const getHist = async ($: any): Promise<Fix[]> => ((await $.store.get('history')) as Fix[] | undefined) ?? []
async function learn($: any, raw: string, l: Level) {
  const text = userText(raw) // project threads: store the person's words, not the envelope
  const hist = await getHist($)
  await $.store.set('history', [...hist, { words: words(text), model: l.model, effort: l.effort, text: text.slice(0, 80) }].slice(-200))
}

// Stability (cache): within a session never move to a smaller model and ignore one-step effort changes.
const EXPLICIT = new Set(['manual', 'retry', 'your choice'])
export const stabilize = (prev: Level | undefined, pick: Pick): Pick => {
  if (!prev || EXPLICIT.has(pick.why)) return pick
  const dm = MODELS.indexOf(pick.model) - MODELS.indexOf(prev.model)
  if (dm > 0) return pick
  if (dm < 0) return { ...prev, why: `${pick.why}, staying on ${prev.model}` }
  const de = LEVELS.indexOf(pick.effort) - LEVELS.indexOf(prev.effort)
  return Math.abs(de) <= 1 ? { ...pick, effort: prev.effort } : pick
}

const up = (l: Level): Level | null => {
  const i = MODELS.indexOf(l.model)
  return i < MODELS.length - 1 ? { model: MODELS[i + 1]!, effort: l.effort } : null
}
const upEffort = (l: Level): ModelEffort | null => {
  const i = LEVELS.indexOf(l.effort)
  return i < LEVELS.length - 1 ? LEVELS[i + 1]! : null
}

export const register: Register = on => {
  let mode: 'auto' | 'ask' | 'off' = 'auto'

  on('prompt.submit', async ($, e, next) => {
    const forced = await read($, NEXT)
    if (!forced && (e.command || e.isMeta)) return next(e)
    if ((mode === 'off' || held) && !forced) {
      choice = undefined
      return next(e)
    }
    const raw = forced ? undefined : await decide($, userText(e.text))
    let pick: Pick = forced ? { ...forced, why: 'retry' } : stabilize(prev, raw!)
    if (mode === 'auto' && raw && prev && MODELS.indexOf(raw.model) < MODELS.indexOf(prev.model) && pick.model === prev.model) {
      pick = await downgrade($, raw, pick)
    }
    if (forced) await update($, NEXT, () => null)
    else if (mode === 'ask') {
      const asked = await confirm($, pick)
      if (asked.why === 'your choice') await learn($, e.text, asked)
      pick = asked
    }
    choice = pick
    prev = { model: pick.model, effort: pick.effort }
    await update($, LAST, () => ({ text: e.text, pick }))
    $.ui.status(`${pick.model}·${pick.effort} (${pick.why})`)
    return next(e)
  }).catch(($, e, next) => next(e)) // an error in the choice must never block the request

  on('session.start', async ($, e, next) => {
    declined = false
    held = false
    seen = undefined
    mode = ((await $.store.get('mode')) as typeof mode) ?? 'auto'
    await $.command.register({ name: 'mode', description: 'Model selection mode: /mode auto | ask | off' })
    await $.command.register({ name: 'history', description: 'Show learned corrections: /history [reset]' })
    await $.command.register({ name: 'retry', description: 'Rerun the last request one level up: /retry effort | model' })
    return next(e)
  })

  on('command.run', { command: 'mode' }, async ($, e) => {
    const m = e.args.trim().toLowerCase()
    if (m !== 'auto' && m !== 'ask' && m !== 'off') return { text: `Mode: ${mode}. Use /mode auto | ask | off.` }
    mode = m
    held = false
    await $.store.set('mode', m)
    return { text: `Mode: ${m}.` }
  })

  on('command.run', { command: 'history' }, async ($, e) => {
    if (e.args.trim() === 'reset') {
      await $.store.set('history', [])
      return { text: 'History cleared.' }
    }
    const h = await getHist($)
    if (!h.length) return { text: 'History is empty: no corrections recorded.' }
    return { text: h.slice(-10).map(f => `${f.model}·${f.effort}  ${f.text}`).join('\n') + `\n(${h.length} corrections; 2 similar ones are needed to influence a choice)` }
  })

  on('command.run', { command: 'retry' }, async ($, e) => {
    const last = await read($, LAST)
    if (!last) return { text: 'No request to retry.' }
    const { model, effort } = last.pick
    const what = e.args.trim().toLowerCase()
    const isEffort = what.startsWith('eff')
    const isModel = what.startsWith('mod')
    if (!isEffort && !isModel) return { text: `Last choice: ${model} · ${effort}. Use /retry effort or /retry model.` }
    const next = isEffort ? upEffort({ model, effort }) : up({ model, effort })
    const level: Level | null = next === null ? null : typeof next === 'string' ? { model, effort: next } : next
    if (!level) return { text: `Already at the maximum: ${model} · ${effort}.` }
    void rerun($, last.text, level)
    return { text: `Retrying with ${level.model} · ${level.effort}.` }
  })

  // Main loop only: subagents keep their own model.
  on('turn.step', async function* ($, e, next) {
    if (e.agentId === undefined) {
      const key = `${e.model}|${String(e.effort)}`
      if (seen !== undefined && seen !== key) {
        held = true
        choice = undefined
        prev = undefined
      }
      seen = key
    }
    const ok = choice && e.agentId === undefined
    const sent = ok ? { ...e, model: choice!.model, ...(e.effort !== undefined && { effort: choice!.effort }) } : e
    // Record what is actually sent: the row shows this, not the choice.
    if (e.agentId === undefined) await update($, USED, () => ({ model: sent.model, effort: typeof sent.effort === 'string' ? sent.effort : undefined }))
    return yield* next(sent)
  })

  // Row above the prompt (under the last answer on desktop): what was used, retry buttons, mode selector.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const last = await read($, LAST)
    const used = await read($, USED)
    if (!last || e.props.hasSurvey) return next(e)
    const { Box, Button, Text } = $.ui.resolve(e)
    const { model, effort } = last.pick
    const up1 = up({ model, effort })
    const eff = upEffort({ model, effort })
    const cycle = async () => {
      mode = mode === 'auto' ? 'ask' : mode === 'ask' ? 'off' : 'auto'
      held = false
      await $.store.set('mode', mode)
      await update($, LAST, l => (l ? { ...l } : l)) // a write redraws the row
    }
    return (
      <Box>
        <Text dimColor>◆ used: {used?.model ?? model} · {used ? (used.effort ?? 'no effort sent') : effort} — {last.pick.why} · v{VERSION}{held ? ' · picker manual: /mode auto to resume' : ''} </Text>
        {eff && <Button key="eff" label="Effort ▲" onPress={() => rerun($, last.text, { model, effort: eff })} />}
        {up1 && <Button key="mod" label="Model ▲" onPress={() => rerun($, last.text, up1)} />}
        <Button key="mode" label={`Mode: ${mode}`} onPress={cycle} />
      </Box>
    )
  })
}

// Order: manual tag > history (free) > rules > small model (paid).
async function decide($: any, text: string): Promise<Pick> {
  const ack = isAck(text)
  const c = classify(text, ack ? await lastReply($) : '')
  if (c && (ack || c.why === 'manual')) return c // a bare "ok" means something different each time: history does not apply
  return fromHistory(await getHist($), text) ?? c ?? (await llmPick($, text, await lastReply($)))
}

// Long chat + cheaper model wanted: summarize first, then switch, or stay (the cache is lost either way on a switch).
let declined = false // 'Stay' holds for the rest of the session
const LONG = 40 // % of the context window; shortcut: fixed threshold, tune with real use
export async function downgrade($: any, raw: Pick, kept: Pick): Promise<Pick> {
  try {
    const pct: number = (await $.session.usage()).context.percent ?? 0
    if (declined || pct < LONG) return kept
    const yes = `Summarize, then switch to ${raw.model}`
    const a: string = await $.ui.ask(`Chat is ${Math.round(pct)}% full. ${raw.model} would be enough, but switching reloads the whole chat uncached.`, { header: 'Downgrade', options: [yes, `Stay on ${kept.model}`] })
    if (a !== yes) {
      declined = true
      return kept
    }
    return 'skip' in (await $.session.compact()) ? kept : raw
  } catch {
    return kept
  }
}

// Reruns the last request at the level picked by a button or /retry.
async function rerun($: any, text: string, level: Level) {
  held = false
  choice = { ...level, why: 'retry' }
  prev = { model: level.model, effort: level.effort }
  await update($, NEXT, () => level)
  await update($, LAST, () => ({ text, pick: { ...level, why: 'retry' } }))
  await learn($, text, level)
  await $.prompt.submit({ text, asUser: true })
  // If prompt.submit did not run (plugin messages), the level must not leak to the next message.
  await update($, NEXT, () => null)
}

// Ask mode: confirm or change the choice; if the question is dismissed the proposal stays.
const OPTS: Record<string, Level> = { 'Haiku · low': { model: 'haiku', effort: 'low' }, 'Sonnet · medium': { model: 'sonnet', effort: 'medium' }, 'Opus · high': { model: 'opus', effort: 'high' } }
async function confirm($: any, pick: Pick): Promise<Pick> {
  try {
    const keep = `Use ${pick.model} · ${pick.effort}`
    const a: string = await $.ui.ask(`Model for this request (${pick.why})?`, { header: 'Model', options: [keep, ...Object.keys(OPTS)] })
    return OPTS[a] ? { ...OPTS[a]!, why: 'your choice' } : pick
  } catch {
    return pick
  }
}
