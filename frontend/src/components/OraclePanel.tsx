import { useState, useEffect, useCallback } from 'react'
import { RefreshCw, TrendingUp, AlertTriangle, Radio } from 'lucide-react'
// Shared authenticated client — bare fetch() skips the JWT flow and gets 401
// from the global auth middleware (found live on the first CDP pass).
import api from '../api/client'

/**
 * Phase 10: external oracle panel.
 *
 * WHY: treasury conversions price off token pairs; the legacy rate table was
 * hardcoded with no freshness signal. This panel surfaces the aggregated
 * oracle — median rate across feeds, feed count, agreement confidence, and age
 * — so a user can SEE when a price is trustworthy and when it has gone stale.
 * Stale rates get an explicit warning: never silently trade on old data.
 */

// Type-only import: erased at build time, so oracle.ts's transitive imports
// (treasury → Store → better-sqlite3) never reach the browser bundle.
// Path is one level deeper than App.tsx's '../../src/models/types.js' because
// this file lives in components/.
import type { RateReport } from '../../../src/core/oracle.js'

interface SchedulerStatus {
  running: boolean
  intervalMs: number
  lastRefresh: number | null
  ageMs: number | null
}

const fmtAge = (ms: number) => {
  const s = Math.round(ms / 1000)
  if (s < 60) return `${s}s ago`
  return `${Math.round(s / 60)}m ago`
}

export function OraclePanel() {
  const [rates, setRates] = useState<RateReport[]>([])
  const [sched, setSched] = useState<SchedulerStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const res = await api.get('/oracle/rates')
      // axios parses JSON into res.data (fetch-style res.json() is a type error here)
      const data = res.data
      setRates(data.rates ?? [])
      // Pipeline health alongside the data: a stale rate + a dead scheduler
      // means "nobody is refreshing", an operational problem the user must see
      // — not a price problem. Status fetch is optional decoration.
      try {
        const s = await api.get('/oracle/status')
        setSched(s.data)
      } catch { /* scheduler status is optional decoration */ }
      setError(null)
    } catch {
      setError('Cannot reach the oracle API.')
    } finally {
      setLoading(false)
    }
  }, [])

  // Refresh feeds on mount too, so the panel is never an empty shell on first
  // look — the PoC feeds are simulated and cheap to pull.
  const refresh = useCallback(async () => {
    setRefreshing(true)
    try {
      await api.post('/oracle/refresh', {})
      await load()
    } catch {
      setError('Oracle refresh failed.')
    } finally {
      setRefreshing(false)
    }
  }, [load])

  useEffect(() => { refresh() }, [refresh])

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold text-slate-800 flex items-center gap-2">
          <Radio className="w-5 h-5 text-purple-500" />
          Price Oracle
          <span title="Rates are the MEDIAN across independent feeds, so one bad feed cannot move the price. Confidence shows how much the feeds agree; stale means the data is older than 15 minutes." className="text-slate-400 cursor-help">ⓘ</span>
        </h3>
        <button
          onClick={refresh}
          disabled={refreshing}
          title="Pull the latest prices from all configured feeds"
          className="flex items-center gap-1 text-xs font-bold text-purple-600 border border-purple-200 rounded-lg px-3 py-1 hover:bg-purple-50 disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Refreshing…' : 'Refresh feeds'}
        </button>
      </div>

      {loading && <p className="text-xs text-slate-500">Loading oracle data…</p>}
      {error && <p className="text-xs text-red-600">{error}</p>}

      {!loading && rates.length === 0 && !error && (
        <p className="text-xs text-slate-500">No oracle data yet — hit <b>Refresh feeds</b>.</p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
        {rates.map(r => (
          <div key={r.pair} className={`rounded-xl border p-3 flex items-center justify-between ${r.stale ? 'border-amber-300 bg-amber-50' : 'border-slate-200 bg-slate-50'}`}>
            <div>
              <div className="text-xs font-mono text-slate-500">{r.pair}</div>
              <div className="font-bold text-slate-800 flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
                ${r.rate.toLocaleString(undefined, { maximumFractionDigits: 2 })}
              </div>
            </div>
            <div className="text-right text-[11px] text-slate-500">
              <div title={`Median of ${r.feedCount} feed(s): ${r.sources.join(', ')}`}>{r.feedCount} feeds</div>
              <div title="1.0 = all feeds agree exactly">{(r.confidence * 100).toFixed(1)}% agree</div>
              <div className="flex items-center gap-1 justify-end">
                {r.stale && <AlertTriangle className="w-3 h-3 text-amber-500" />}
                <span className={r.stale ? 'text-amber-600 font-bold' : ''} title={`Last update ${new Date(r.timestamp).toLocaleTimeString()}`}>{fmtAge(r.ageMs)}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {rates.length > 0 && (
        <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-2">
          <span>
            {sched?.running
              ? `Auto-refresh every ${Math.round((sched.intervalMs ?? 0) / 60000)} min — last ran ${sched.ageMs === null ? 'never' : fmtAge(sched.ageMs)}`
              : 'Auto-refresh is off — use the button above'}
          </span>
          <span>•</span>
          <span>Simulated feeds for the PoC — a production deployment swaps in Chainlink/Uniswap feeds behind the same interface.</span>
        </div>
      )}
    </div>
  )
}
