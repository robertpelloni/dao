/**
 * ExecutionPayloadFold — "show details" for the execution calldata
 * (PARITY.md §3.3 informed-consent).
 *
 * WHY: every proposal stores an `executionPayload` — the thing that RUNS if it
 * passes — and until now no surface showed it to voters. Competitors (Tally /
 * Boardroom) put calldata behind exactly this kind of fold: prose first, code
 * for those who want proof.
 *
 * HONESTY: parsing is conservative (utils/executionPayload.ts) — recognized
 * call fields get a readable breakdown, unknown shapes fall through to a raw
 * view, empty payloads say so plainly. Execution itself is SIMULATED until
 * chain contracts deploy; the note under the fold says exactly that.
 */
import { parseExecutionPayload, calldataSelector } from '../utils/executionPayload.js';

export function ExecutionPayloadFold({ payload }: { payload?: string }) {
  const parsed = parseExecutionPayload(payload);
  const calldataField = parsed.fields.find(f => f.key === 'calldata' || f.key === 'data');
  const selector = calldataSelector(calldataField?.value);

  return (
    <details className="mt-6 group">
      <summary
        className="cursor-pointer text-xs font-black uppercase tracking-widest text-blue-600 hover:text-blue-500"
        title="The exact payload that executes if this proposal passes — shown raw, never summarized away"
      >
        Show execution details (calldata)
      </summary>

      <div className="mt-4">
        {parsed.kind === 'empty' && (
          <p className="text-sm text-slate-500 font-medium">
            No execution payload is attached to this proposal — passing it moves funds
            through the treasury milestone workflow only.
          </p>
        )}

        {parsed.kind === 'json' && (
          <dl className="space-y-2">
            {parsed.fields.map(field => (
              <div key={field.key} className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3">
                <dt className="text-xs font-black uppercase tracking-widest text-slate-400 sm:w-40 shrink-0">
                  {field.key}
                </dt>
                <dd className="text-sm font-mono text-slate-700 break-all">{field.value}</dd>
              </div>
            ))}
          </dl>
        )}

        {parsed.kind !== 'json' && parsed.kind !== 'empty' && (
          <pre className="text-xs font-mono text-slate-700 bg-slate-50 border rounded-xl p-3 overflow-x-auto break-all whitespace-pre-wrap">
            {parsed.raw}
          </pre>
        )}

        {selector && (
          <p className="text-xs text-slate-500 mt-3">
            Function selector <span className="font-mono font-bold text-slate-700">{selector}</span>{' '}
            — first 4 bytes of the calldata.
          </p>
        )}

        <p className="text-[10px] text-slate-400 mt-3">
          Honest status: payload execution is SIMULATED until chain contracts deploy —
          the payload above is the real stored artifact, the on-chain effect is not yet real.
        </p>
      </div>
    </details>
  );
}

export default ExecutionPayloadFold;