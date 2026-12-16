// usage-bar — band above the prompt, modeled on:
// [⏱ 5h ▰▰│▱▱ 20% | ↻ 2h 40m] [📅 7d ▰▰▰│▱ 58% | ↻ 1d 7h]  [↑ 15.6k] [↓ 3.0k] [🗂 954.2k]  [💲 4.32]
//
// - % used comes from $.session.usage().rateLimits
// - the │ marker is "pace": how far through the window we are in time.
//   Fill left of │ = you're under pace, fill past │ = burning faster than the window allows.
// - ↑ / ↓ / 🗂 are this session's token totals (input+cache-write / output / cache-read),
//   summed from every model request, subagents included.

const WINDOW_MS = { five_hour: 5 * 3600e3, seven_day: 7 * 86400e3 }
const BAR = 8

// Session token totals, filled by turn.step
let tok = { in: 0, out: 0, cache: 0 }

// ---------- helpers ----------
const k = (n) => (n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'k' : String(n))

const toMs = (t) => {
  if (t == null) return null
  if (typeof t === 'number') return t < 1e12 ? t * 1000 : t // seconds or ms
  const v = Date.parse(t)
  return Number.isNaN(v) ? null : v
}

const left = (ms) => {
  if (ms == null || ms <= 0) return '—'
  const m = Math.floor(ms / 60e3)
  const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60
  return d ? `${d}d ${h}h` : h ? `${h}h ${mm}m` : `${mm}m`
}

// Classify a rateLimits entry into 5h / 7d whatever the exact kind string is
const windowOf = (kind = '') => {
  const s = String(kind).toLowerCase()
  if (/5|five|session|hour/.test(s) && !/7|seven|week/.test(s)) return 'five_hour'
  if (/7|seven|week/.test(s)) return 'seven_day'
  return null
}

// Theme keys, not raw colors: they follow the user's light/dark theme
const colorFor = (pct) => (pct >= 90 ? 'error' : pct >= 70 ? 'warning' : 'success')
const PILL_BG = 'userMessageBackground'

export function register(on) {
  on('session.start', async ($, e, next) => {
    // countdowns tick even when nothing else changes
    $.clock.every(30e3, () => $.ui.invalidate('ui.render'))
    return next(e)
  })

  // Reset token totals when the conversation resets
  on('session.end', async ($, e, next) => {
    tok = { in: 0, out: 0, cache: 0 }
    return next(e)
  })

  // Sum token usage of every request
  on('turn.step', async function* ($, e, next) {
    const result = yield* next(e)
    const u = result && result.usage
    if (u) {
      tok.in += (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0)
      tok.out += u.output_tokens || 0
      tok.cache += u.cache_read_input_tokens || 0
      $.ui.invalidate('ui.render')
    }
    return result
  })

  // Plan-limit % or cost changed
  on('session.measure', async ($, e, next) => {
    $.ui.invalidate('ui.render')
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const { Box, Text } = $.ui.resolve(e)
    let usage = {}
    try { usage = (await $.session.usage()) || {} } catch {}
    const now = Date.now()

    const pill = (key, children) =>
      Box({ key, flexDirection: 'row', columnGap: 1, paddingX: 1, backgroundColor: PILL_BG, children })

    // ---- limit pills ----
    const limitPill = (label, icon, lim, accent) => {
      if (!lim) return null
      const pct = Math.max(0, Math.min(100, Math.round(lim.percentUsed ?? 0)))
      const resetMs = toMs(lim.resetsAt)
      const win = WINDOW_MS[label === '5h' ? 'five_hour' : 'seven_day']
      // pace = fraction of the window already elapsed
      const pace = resetMs ? Math.max(0, Math.min(1, 1 - (resetMs - now) / win)) : null
      const filled = Math.round((pct / 100) * BAR)
      const mark = pace == null ? -1 : Math.min(BAR - 1, Math.floor(pace * BAR))
      let filledStr = '', emptyStr = ''
      for (let i = 0; i < BAR; i++) {
        const ch = i === mark ? '│' : i < filled ? '▰' : '▱'
        if (i < filled) filledStr += ch
        else emptyStr += ch
      }
      return pill('lim-' + label, [
        Text({ color: accent, children: [icon + ' ' + label] }),
        Box({
          flexDirection: 'row',
          children: [
            Text({ color: colorFor(pct), children: [filledStr] }),
            Text({ color: 'inactive', children: [emptyStr] }),
          ],
        }),
        Text({ bold: true, color: colorFor(pct), children: [pct + '%'] }),
        Text({ color: 'inactive', children: ['│ ↻ ' + left(resetMs ? resetMs - now : null)] }),
      ])
    }

    const limits = { five_hour: null, seven_day: null }
    for (const r of usage.rateLimits || []) {
      const w = windowOf(r.kind)
      if (w && !limits[w]) limits[w] = r
    }

    // ---- cost ----
    const c = usage.cost
    const costNum = typeof c === 'number' ? c : c && (c.usd ?? c.totalUsd ?? c.total ?? c.amount)
    const cost = typeof costNum === 'number' ? '$' + costNum.toFixed(2) : null

    const children = [
      limitPill('5h', '⏱', limits.five_hour, 'suggestion'),
      limitPill('7d', '📅', limits.seven_day, 'permission'),
      pill('in', [Text({ color: 'claude', children: ['↑'] }), Text({ children: [k(tok.in)] })]),
      pill('out', [Text({ color: 'success', children: ['↓'] }), Text({ children: [k(tok.out)] })]),
      pill('cache', [Text({ color: 'suggestion', children: ['🗂'] }), Text({ children: [k(tok.cache)] })]),
      cost && pill('cost', [Text({ color: 'warning', children: ['$'] }), Text({ bold: true, children: [cost.slice(1)] })]),
    ].filter(Boolean)

    const band = Box({ key: 'usage-bar', flexDirection: 'row', flexWrap: 'wrap', columnGap: 2, children })

    // Keep whatever other mods draw in the band, below ours
    const rest = await next(e)
    return rest ? Box({ flexDirection: 'column', children: [band, rest] }) : band
  })
}
