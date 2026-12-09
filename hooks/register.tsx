import type { ModelEffort, Register } from 'claude-code'
import { atom, read, update } from 'claude-code'

type Pick = { model: string; effort: ModelEffort; why: string }
type Level = { model: string; effort: ModelEffort }

// Parole chiave: null se nessuna regola decide, così il modello piccolo risponde.
const HARD = /\b(architettur|progett|refactor|debug|bug|perch[eé] non|ottimizz|sicurezz|security|audit|migra|algoritm|dimostr|analizz|strategi|design|race condition|concorren)/i
const MID = /\b(scriv|crea|implementa|modifica|aggiungi|correggi|fix|test|script|funzione|codice|write|create|implement|add|update)/i
const EASY = /^(ciao|grazie|ok|s[iì]|no|hi|thanks)\b|\b(traduci|riassumi|cos'?[eè]|che ore|definisci|elenca|ricordami|ripetimi|translate|summari[sz]e|what is|remind me)\b/i
const TAG = /\[(opus|sonnet|haiku)(:(low|medium|high|xhigh|max))?\]/i

export const classify = (text: string): Pick | null => {
  const t = text.trim()
  const tag = t.match(TAG)
  if (tag) return { model: tag[1]!.toLowerCase(), effort: (tag[3]?.toLowerCase() ?? 'medium') as ModelEffort, why: 'manuale' }
  if (HARD.test(t) || t.length > 1500) return { model: 'opus', effort: 'high', why: 'complessa' }
  if (EASY.test(t) && t.length < 60) return { model: 'haiku', effort: 'low', why: 'semplice' }
  if (MID.test(t)) return { model: 'sonnet', effort: 'medium', why: 'standard' }
  return null
}

const LEVELS: ModelEffort[] = ['low', 'medium', 'high', 'xhigh', 'max']
const MODELS = ['haiku', 'sonnet', 'opus']

// Fallback: il modello piccolo sceglie per i casi che le regole non decidono.
// shortcut: una chiamata haiku in più solo per i prompt ambigui, nessun fallback su errore (usa sonnet·medium).
export async function llmPick($: any, text: string): Promise<Pick> {
  const r = await $.model.complete({
    model: 'haiku',
    maxTokens: 60,
    prompt: `Scegli modello (haiku|sonnet|opus) ed effort (low|medium|high|xhigh|max) per questa richiesta. Rispondi solo JSON {"model":"..","effort":"..","reason":"max 8 parole"}.\n\nRichiesta:\n${text.slice(0, 2000)}`,
  })
  try {
    const o = JSON.parse(r.text.match(/\{[\s\S]*\}/)![0])
    if (MODELS.includes(o.model) && LEVELS.includes(o.effort)) return { model: o.model, effort: o.effort as ModelEffort, why: String(o.reason ?? 'modello').slice(0, 60) }
  } catch {}
  return { model: 'sonnet', effort: 'medium', why: 'standard' }
}

const LAST = atom({ plugin: 'auto-model', key: 'last' } as const, null as { text: string; pick: Pick } | null)
const VERSION = '0.1.6'
let prev: Level | undefined // ultima scelta in uso, base della stabilità
let choice: Pick | undefined // scelta in uso: la imposta anche il rilancio, senza passare da prompt.submit
let seen = 0 // diagnostica: rilanci che sono passati da prompt.submit
let presses = 0 // diagnostica: clic ricevuti dai pulsanti
const USED = atom({ plugin: 'auto-model', key: 'used' } as const, null as { model: string; effort?: string } | null)
const NEXT = atom({ plugin: 'auto-model', key: 'next' } as const, null as Level | null)

// Storico: correzioni dell'utente (rifatte con /riprova, pulsanti o scelte in ask).
// shortcut: somiglianza a parole in comune (Jaccard), non per significato; se sbaglia, passare al modello piccolo.
export type Fix = { words: string[]; model: string; effort: ModelEffort; text: string }
const words = (t: string) => [...new Set(t.toLowerCase().match(/[a-zàèéìòù]{4,}/g) ?? [])]
const sim = (a: string[], b: string[]) => {
  const i = a.filter(w => b.includes(w)).length
  return i / (a.length + b.length - i || 1)
}
// Servono almeno 2 correzioni simili; vince il livello più frequente.
export const fromHistory = (hist: Fix[], text: string): Pick | null => {
  const w = words(text)
  const near = hist.filter(f => sim(w, f.words) >= 0.4)
  if (near.length < 2) return null
  const count = new Map<string, number>()
  for (const f of near) count.set(`${f.model}|${f.effort}`, (count.get(`${f.model}|${f.effort}`) ?? 0) + 1)
  const [best] = [...count.entries()].sort((a, b) => b[1] - a[1])
  const [model, effort] = best![0].split('|')
  return { model: model!, effort: effort as ModelEffort, why: 'storico' }
}
const getHist = async ($: any): Promise<Fix[]> => ((await $.store.get('history')) as Fix[] | undefined) ?? []
async function learn($: any, text: string, l: Level) {
  const hist = await getHist($)
  await $.store.set('history', [...hist, { words: words(text), model: l.model, effort: l.effort, text: text.slice(0, 80) }].slice(-200))
}

// Stabilità (cache): in una sessione non si scende di modello e non si cambia effort per un solo gradino.
const EXPLICIT = new Set(['manuale', 'rifatta', 'scelta tua'])
export const stabilize = (prev: Level | undefined, pick: Pick): Pick => {
  if (!prev || EXPLICIT.has(pick.why)) return pick
  const dm = MODELS.indexOf(pick.model) - MODELS.indexOf(prev.model)
  if (dm > 0) return pick
  if (dm < 0) return { ...prev, why: `${pick.why}, resto su ${prev.model}` }
  const de = LEVELS.indexOf(pick.effort) - LEVELS.indexOf(prev.effort)
  return Math.abs(de) <= 1 ? { ...pick, effort: prev.effort } : pick
}

const up = (l: Level): Level | null => {
  const i = MODELS.indexOf(l.model)
  return i < 2 ? { model: MODELS[i + 1]!, effort: l.effort } : null
}
const upEffort = (l: Level): ModelEffort | null => {
  const i = LEVELS.indexOf(l.effort)
  return i < LEVELS.length - 1 ? LEVELS[i + 1]! : null
}

export const register: Register = on => {
  let mode: 'auto' | 'ask' | 'off' = 'auto'

  on('prompt.submit', async ($, e, next) => {
    const forced = await read($, NEXT)
    if (forced) seen += 1
    if (!forced && (e.command || e.isMeta)) return next(e)
    if (mode === 'off' && !forced) {
      choice = undefined
      return next(e)
    }
    let pick: Pick = forced
      ? { ...forced, why: 'rifatta' }
      : stabilize(prev, await decide($, e.text))
    if (forced) await update($, NEXT, () => null)
    else if (mode === 'ask') {
      const asked = await confirm($, pick)
      if (asked.why === 'scelta tua') await learn($, e.text, asked)
      pick = asked
    }
    choice = pick
    prev = { model: pick.model, effort: pick.effort }
    await update($, LAST, () => ({ text: e.text, pick }))
    $.ui.status(`${pick.model}·${pick.effort} (${pick.why})`)
    return next(e)
  })

  on('session.start', async ($, e, next) => {
    mode = ((await $.store.get('mode')) as typeof mode) ?? 'auto'
    await $.command.register({ name: 'modalita', description: 'Modalità scelta modello: /modalita auto | ask | off' })
    await $.command.register({ name: 'storico', description: 'Mostra le correzioni imparate: /storico [reset]' })
    await $.command.register({ name: 'riprova', description: 'Rifai l\'ultima richiesta con un livello superiore: /riprova effort | modello' })
    return next(e)
  })

  on('command.run', { command: 'modalita' }, async ($, e) => {
    const m = e.args.trim().toLowerCase()
    if (m !== 'auto' && m !== 'ask' && m !== 'off') return { text: `Modalità: ${mode}. Usa /modalita auto | ask | off.` }
    mode = m
    await $.store.set('mode', m)
    return { text: `Modalità: ${m}.` }
  })

  on('command.run', { command: 'storico' }, async ($, e) => {
    if (e.args.trim() === 'reset') {
      await $.store.set('history', [])
      return { text: 'Storico cancellato.' }
    }
    const h = await getHist($)
    if (!h.length) return { text: 'Storico vuoto: nessuna correzione registrata.' }
    return { text: h.slice(-10).map(f => `${f.model}·${f.effort}  ${f.text}`).join('\n') + `\n(${h.length} correzioni; servono 2 simili per influenzare la scelta)` }
  })

  on('command.run', { command: 'riprova' }, async ($, e) => {
    const last = await read($, LAST)
    if (!last) return { text: 'Nessuna richiesta da rifare.' }
    const { model, effort } = last.pick
    const what = e.args.trim().toLowerCase()
    const level: Level | null = what.startsWith('eff') ? (upEffort({ model, effort }) ? { model, effort: upEffort({ model, effort })! } : null) : what.startsWith('mod') ? up({ model, effort }) : null
    if (!what.startsWith('eff') && !what.startsWith('mod')) return { text: `Ultima scelta: ${model} · ${effort}. Usa /riprova effort oppure /riprova modello.` }
    if (!level) return { text: `Già al massimo: ${model} · ${effort}.` }
    void rerun($, last.text, level)
    return { text: `Rifaccio con ${level.model} · ${level.effort}.` }
  })

  // Solo il loop principale: i subagent tengono il loro modello.
  on('turn.step', async function* ($, e, next) {
    const ok = choice && e.agentId === undefined
    const sent = ok ? { ...e, model: choice!.model, ...(e.effort !== undefined && { effort: choice!.effort }) } : e
    // Registra cosa parte davvero: la riga mostra questo, non la scelta.
    if (e.agentId === undefined) await update($, USED, () => ({ model: sent.model, effort: typeof sent.effort === 'string' ? sent.effort : undefined }))
    return yield* next(sent)
  })

  // Riga sopra il prompt: scelta dell'ultima richiesta e pulsanti per rifarla più in alto.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const last = await read($, LAST)
    const used = await read($, USED)
    if (!last || e.props.hasSurvey) return next(e)
    const { Box, Button, Text } = $.ui.resolve(e)
    const { model, effort } = last.pick
    const up1 = up({ model, effort })
    const eff = upEffort({ model, effort })
    return (
      <Box>
        <Text dimColor>◆ usato: {used?.model ?? model}{(used?.effort ?? effort) ? ` · ${used?.effort ?? effort}` : ''} — {last.pick.why} · v{VERSION} · clic {presses} · hook {seen} </Text>
        {eff && <Button key="eff" label="Effort ▲" onPress={() => rerun($, last.text, { model, effort: eff })} />}
        {up1 && <Button key="mod" label="Modello ▲" onPress={() => rerun($, last.text, up1)} />}
      </Box>
    )
  })
}

// Ordine: tag manuale > storico (gratis) > regole > modello piccolo (a pagamento).
async function decide($: any, text: string): Promise<Pick> {
  const c = classify(text)
  if (c?.why === 'manuale') return c
  return fromHistory(await getHist($), text) ?? c ?? (await llmPick($, text))
}

// Rilancia l'ultima richiesta con il livello scelto dal pulsante.
async function rerun($: any, text: string, level: Level) {
  presses += 1
  choice = { ...level, why: 'rifatta' }
  prev = { model: level.model, effort: level.effort }
  await update($, NEXT, () => level)
  await update($, LAST, () => ({ text, pick: { ...level, why: 'rifatta' } }))
  await learn($, text, level)
  await $.prompt.submit({ text, asUser: true })
  // Se prompt.submit non è passato (messaggi di plugin), il livello non va lasciato al messaggio successivo.
  await update($, NEXT, () => null)
}

// Modalità ask: conferma o cambia la scelta; se chiudi la domanda resta quella proposta.
const OPTS: Record<string, Level> = { 'Haiku · low': { model: 'haiku', effort: 'low' }, 'Sonnet · medium': { model: 'sonnet', effort: 'medium' }, 'Opus · high': { model: 'opus', effort: 'high' } }
async function confirm($: any, pick: Pick): Promise<Pick> {
  try {
    const keep = `Usa ${pick.model} · ${pick.effort}`
    const a: string = await $.ui.ask(`Modello per questa richiesta (${pick.why})?`, { header: 'Modello', options: [keep, ...Object.keys(OPTS)] })
    return OPTS[a] ? { ...OPTS[a]!, why: 'scelta tua' } : pick
  } catch {
    return pick
  }
}
