export type Level = { model: string; effort: 'low' | 'medium' | 'high' | 'xhigh' | 'max' }
export type Pick = Level & { why: string }

declare module 'claude-code' {
  interface PluginState {
    'auto-model-effort': {
      last: { text: string; pick: Pick } | null
      next: Level | null
      used: { model: string; effort?: string } | null
    }
  }
}
