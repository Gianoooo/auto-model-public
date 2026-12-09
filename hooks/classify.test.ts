import { expect, test } from 'claude-code/testing'
import { classify, fromHistory, stabilize } from './register'
import { CASES } from './dataset'

test('dataset: regole deterministiche', () => {
  const decided = CASES.filter(c => classify(c.prompt) !== null)
  const ok = decided.filter(c => classify(c.prompt)!.model === c.model && classify(c.prompt)!.effort === c.effort)
  const pct = Math.round((ok.length / decided.length) * 100)
  expect(pct).toBeGreaterThanOrEqual(70)
})

test('classifica', () => {
  expect(classify('[opus:max] ciao')).toEqual({ model: 'opus', effort: 'max', why: 'manuale' })
  expect(classify('x'.repeat(200) + ' qualcosa')).toBeNull()
})

test('stabilità', () => {
  const sonnet = { model: 'sonnet', effort: 'medium' as const }
  expect(stabilize(undefined, { model: 'haiku', effort: 'low', why: 'x' }).model).toBe('haiku')
  expect(stabilize(sonnet, { model: 'haiku', effort: 'low', why: 'semplice' }).model).toBe('sonnet')
  expect(stabilize(sonnet, { model: 'sonnet', effort: 'high', why: 'x' }).effort).toBe('medium')
  expect(stabilize(sonnet, { model: 'sonnet', effort: 'max', why: 'x' }).effort).toBe('max')
  expect(stabilize(sonnet, { model: 'opus', effort: 'high', why: 'x' }).model).toBe('opus')
  expect(stabilize(sonnet, { model: 'haiku', effort: 'low', why: 'manuale' }).model).toBe('haiku')
})

test('storico', () => {
  const mk = (text: string, model: string, effort: any) => ({ words: [...new Set(text.toLowerCase().match(/[a-zàèéìòù]{4,}/g) ?? [])], model, effort, text })
  const h = [mk('analizza il report vendite mensile', 'opus', 'high'), mk('analizza il report vendite trimestre', 'opus', 'high')]
  expect(fromHistory(h, 'analizza il report vendite annuale')).toEqual({ model: 'opus', effort: 'high', why: 'storico' })
  expect(fromHistory(h.slice(0, 1), 'analizza il report vendite annuale')).toBeNull()
  expect(fromHistory(h, 'ciao come stai')).toBeNull()
})
