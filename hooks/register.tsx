import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Limit } from '../types'

const limits = atom({ plugin: 'usage-band', key: 'limits' } as const, [] as Limit[])

const LABELS: Record<string, string> = { five_hour: '5h', seven_day: 'Week' }

function resetLabel(iso: string | undefined, now: number): string {
  if (!iso) return ''
  const mins = Math.max(0, Math.round((Date.parse(iso) - now) / 60000))
  if (mins >= 1440) return `${Math.round(mins / 1440)}d`
  if (mins >= 60) return `${Math.floor(mins / 60)}h${String(mins % 60).padStart(2, '0')}`
  return `${mins}m`
}

function hairline(pct: number, color: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 2" preserveAspectRatio="none"><rect width="100" height="2" rx="1" fill="rgba(128,128,128,0.3)"/><rect width="${pct}" height="2" rx="1" fill="${color}"/></svg>`
}

// Shared across sessions: the newest reading any session has seen.
type Shared = { at: number; limits: Limit[] }
let localAt = 0

async function publish($: any, list: Limit[]) {
  if (list.length === 0) return
  const at = await $.clock.now()
  localAt = at
  await update($, limits, () => list)
  await $.store.set('latest', { at, limits: list } satisfies Shared)
}

async function pull($: any) {
  const shared = (await $.store.get('latest')) as Shared | undefined
  if (shared && shared.at > localAt) {
    localAt = shared.at
    await update($, limits, () => shared.limits)
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const r = await next(e)
    await pull($)
    const u = await $.session.usage()
    if (u.rateLimits.length > 0) await publish($, u.rateLimits)
    $.clock.every(5_000, () => pull($))
    return r
  })

  on('session.measure', async ($, e, next) => {
    await publish($, e.rateLimits)
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const list = await read($, limits)
    if (list.length === 0) return next(e)
    const now = await $.clock.now()
    const ui = $.ui.resolve(e)
    const { Box, Text } = ui
    const Svg = 'Svg' in ui ? ui.Svg : null
    return (
      <Box flexDirection="row" gap={4} alignItems="flex-start">
        {list.map(l => {
          const pct = Math.min(100, Math.max(0, l.percentUsed))
          const color = pct >= 90 ? '#D9534F' : pct >= 70 ? '#E5A33A' : '#D97757'
          const reset = resetLabel(l.resetsAt, now)
          const label = `${LABELS[l.kind] ?? l.kind} ${Math.round(pct)}%${reset ? ` · ${reset}` : ''}`
          return (
            <Box key={l.kind} flexDirection="column" alignSelf="flex-start" gap={1}>
              <Box flexDirection="row">
                <Text size="body" tabular color="inactive">{LABELS[l.kind] ?? l.kind} </Text>
                <Text size="body" tabular color={pct >= 90 ? '#D9534F' : 'inactive'}>{Math.round(pct)}%</Text>
                <Text size="body" tabular color="inactive">{reset ? ` · ${reset}` : ''}</Text>
              </Box>
              {Svg ? <Svg source={hairline(pct, color)} alt={`${Math.round(pct)}% used`} width={Math.round(label.length * 8.4)} height={2} /> : null}
            </Box>
          )
        })}
      </Box>
    )
  })
}
