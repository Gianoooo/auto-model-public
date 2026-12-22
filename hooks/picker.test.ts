import type { TurnStepInput } from 'claude-code'
import type { TestBody } from 'claude-code/testing'
import { expect, test } from 'claude-code/testing'

type Engine = Parameters<TestBody>[0]
type On = Parameters<TestBody>[1]
const STEP: TurnStepInput = { turnId: 't1', index: 0, model: 'claude-sonnet-5-5', effort: 'medium', messageCount: 1 }

async function step($: Engine, input: TurnStepInput) {
  const s = $.turn.step(input)
  for await (const chunk of s) void chunk
  return s.result
}

function engine(on: On, sent: string[], saved: { text: string }[] = []) {
  on('command.register', () => ({ value: { command: 'x' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('store.get', (_, e) => ({ value: e.key === 'mode' ? 'auto' : undefined }))
  on('store.set', (_, e) => {
    if (e.key === 'history') saved.push(...(e.value as { text: string }[]))
    return { value: undefined }
  })
  on('ui.status', () => ({ value: undefined }))
  on('prompt.submit', (_, e) => e)
  on('turn.step', async function* (_, e) {
    sent.push(`${e.model}|${e.effort}`)
    return { turnId: e.turnId, index: e.index, answer: '', toolUses: [], stopReason: 'end_turn' as const, usage: null }
  })
}

test('il menu manuale vince e resta vinto', async ($, on) => {
  const sent: string[] = []
  engine(on, sent)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.prompt.submit({ text: 'debug the race condition in the scheduler', origin: { kind: 'composer' }, wait: false })
  await step($, STEP)
  expect(sent[0]).toBe('opus|high')
  await step($, { ...STEP, index: 1, model: 'claude-haiku-5-5', effort: 'low' })
  expect(sent[1]).toBe('claude-haiku-5-5|low')
  await $.prompt.submit({ text: 'debug the race condition again', origin: { kind: 'composer' }, wait: false })
  await step($, { ...STEP, turnId: 't2', model: 'claude-haiku-5-5', effort: 'low' })
  expect(sent[2]).toBe('claude-haiku-5-5|low')
})

test('"sì" segue la domanda in fondo a una risposta lunga; lo storico salva solo il messaggio', async ($, on) => {
  const sent: string[] = []
  const saved: { text: string }[] = []
  on('session.messages', () => ({ value: [{ role: 'assistant', text: 'Riepilogo iniziale. '.repeat(60) + 'Procedo con la revisione di sicurezza?' }] }) as any)
  engine(on, sent, saved)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.prompt.submit({ text: '<wake reason="mention"><message trigger="true" from="human">sì</message></wake>', origin: { kind: 'composer' }, wait: false })
  await step($, STEP)
  expect(sent[0]).toBe('opus|high')
  await $.command.run({ command: 'retry', args: 'model' } as any)
  await new Promise(r => setTimeout(r, 50))
  expect(saved[0]?.text).toBe('sì')
})
