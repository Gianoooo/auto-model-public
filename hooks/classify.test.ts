import { expect, test } from 'claude-code/testing'
import { classify, downgrade, fromHistory, llmPick, stabilize, userText } from './register'
import { CASES } from './dataset'

test('dataset: regole deterministiche', () => {
  const decided = CASES.filter(c => classify(c.prompt) !== null)
  const ok = decided.filter(c => classify(c.prompt)!.model === c.model && classify(c.prompt)!.effort === c.effort)
  const pct = Math.round((ok.length / decided.length) * 100)
  expect(pct).toBeGreaterThanOrEqual(90)
})

test('classifica', () => {
  expect(classify('[opus:max] ciao')).toEqual({ model: 'opus', effort: 'max', why: 'manual' })
  expect(classify('x'.repeat(200) + ' qualcosa')).toBeNull()
})

test('regole: banale vs complesso', () => {
  expect(classify('Rinomina usr in user in tutto il progetto')!.model).toBe('haiku')
  expect(classify("Correggi il typo 'recieve' in messages.md")!.model).toBe('haiku')
  expect(classify('Perché il test flaky fallisce una volta su dieci?')!.model).toBe('opus')
})

test('stabilità', () => {
  const sonnet = { model: 'sonnet', effort: 'medium' as const }
  expect(stabilize(undefined, { model: 'haiku', effort: 'low', why: 'x' }).model).toBe('haiku')
  expect(stabilize(sonnet, { model: 'haiku', effort: 'low', why: 'simple' }).model).toBe('sonnet')
  expect(stabilize(sonnet, { model: 'sonnet', effort: 'high', why: 'x' }).effort).toBe('medium')
  expect(stabilize(sonnet, { model: 'sonnet', effort: 'max', why: 'x' }).effort).toBe('max')
  expect(stabilize(sonnet, { model: 'opus', effort: 'high', why: 'x' }).model).toBe('opus')
  expect(stabilize(sonnet, { model: 'haiku', effort: 'low', why: 'manual' }).model).toBe('haiku')
})

test('history', () => {
  const mk = (text: string, model: string, effort: any) => ({ words: [...new Set(text.toLowerCase().match(/[a-zàèéìòù]{4,}/g) ?? [])], model, effort, text })
  const h = [mk('analizza il report vendite mensile', 'opus', 'high'), mk('analizza il report vendite trimestre', 'opus', 'high')]
  expect(fromHistory(h, 'analizza il report vendite annuale')).toEqual({ model: 'opus', effort: 'high', why: 'history' })
  expect(fromHistory(h.slice(0, 1), 'analizza il report vendite annuale')).toBeNull()
  expect(fromHistory(h, 'ciao come stai')).toBeNull()
})

test('downgrade', async () => {
  const raw: any = { model: 'haiku', effort: 'low', why: 'simple' }
  const kept: any = { model: 'opus', effort: 'low', why: 'simple, staying on opus' }
  const yes = 'Summarize, then switch to haiku'
  const fake = (percent: number, answer: string, skip = false) => ({
    session: { usage: async () => ({ context: { percent } }), compact: async () => (skip ? { skip: 'no' } : { messages: [] }) },
    ui: { ask: async () => answer },
  })
  expect(await downgrade(fake(30, yes), raw, kept)).toBe(kept)
  expect(await downgrade(fake(50, yes), raw, kept)).toBe(raw)
  expect(await downgrade(fake(50, yes, true), raw, kept)).toBe(kept)
  expect(await downgrade(fake(50, 'Stay on opus'), raw, kept)).toBe(kept)
  expect(await downgrade(fake(50, yes), raw, kept)).toBe(kept) // 'Stay' holds
})

test('fallback: errore o timeout non blocca', async () => {
  const boom = { model: { complete: async () => { throw new Error('x') } } }
  const unanswered = { model: { complete: async () => ({ isAnswered: false, text: '' }) } }
  expect((await llmPick(boom, 'ciao')).model).toBe('sonnet')
  expect((await llmPick(unanswered, 'ciao')).model).toBe('sonnet')
  expect(classify('[fable:high] pensaci')!.model).toBe('fable')
})

test('thread di progetto: classifica solo il messaggio della persona, non la busta', () => {
  const env = `<wake reason="mention"><message trigger="true" from="human">SI GRAZIE</message></wake>\n${'architettura debug security '.repeat(80)}`
  expect(classify(userText(env))?.model).toBe('haiku')
  expect(userText('ciao')).toBe('ciao')
})

test('risposte brevi: decide il messaggio precedente di Claude', () => {
  const m = (reply: string, context = '') => classify(reply, context)?.model
  for (const c of ['Implemento il punto 1?', 'Ora aggiungo il campo email.', 'Correggo la riga 28?', 'Vuoi che scriva i test?', 'Ho finito. Vuoi che aggiunga i test?', 'Ho finito, vuoi che aggiunga i test?', 'Vuoi che proceda?', 'Approvi la correzione 2?', 'Vuoi che pubblichi il ramo?', 'Installo la dipendenza?', 'Ho finito. È tutto chiaro?'])
    for (const r of ['sì', 'si', 'ok', 'va bene', 'Sì, grazie', 'Ok procedi']) expect(m(r, c)).toBe('sonnet')
  expect(m('sì', 'Procedo con la revisione di sicurezza?')).toBe('opus')
  for (const c of ['Ho finito.', 'Non ci sono altri punti da implementare.', 'È tutto pronto.', 'Ho aggiunto i test e corretto il bug di sicurezza.', 'I test sono stati completati.', 'Nessuna modifica in sospeso.', ''])
    for (const r of ['ok', 'va bene', 'ciao', 'sì']) expect(m(r, c)).toBe('haiku')
  expect(m('no', 'Implemento il punto 1?')).toBe('haiku')
  expect(m('No, grazie', 'Procedo con la revisione di sicurezza?')).toBe('haiku')
  for (const r of ['No, implementa il punto 2', 'Ok, aggiungi i test', 'va bene, correggi la riga 28', 'ciao, scrivi una funzione', 'Sì, aggiungi il campo']) expect(m(r, 'Ho finito.')).toBe('sonnet')
})
