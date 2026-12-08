// Edge CDP audit driver for the LiquidGov dashboard (2026-12-07).
// Usage: node scripts/cdp-audit.mjs <targetId> <baseUrl> <stepsJsonFile>
// stepsJsonFile: [{ "name": "...", "expr": "js...", "waitMs": 1000 }]
// Enables Runtime/Log/Network/Page, navigates to baseUrl, runs each step's
// expression in order, and reports every console error/warning, uncaught
// exception, and failed/blocked network request observed during the run.
const [targetId, baseUrl, stepsFile] = process.argv.slice(2);
if (!targetId || !baseUrl || !stepsFile) {
  console.error('usage: node scripts/cdp-audit.mjs <targetId> <baseUrl> <stepsJsonFile>');
  process.exit(2);
}
const { readFileSync } = await import('node:fs');
const steps = JSON.parse(readFileSync(stepsFile, 'utf8'));

const list = await (await fetch('http://127.0.0.1:9222/json/list')).json();
const target = list.find(t => t.id === targetId);
if (!target) { console.error('target not found:', targetId); process.exit(1); }

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

let seq = 0;
const pending = new Map();
const findings = { console: [], exceptions: [], network: [], navigations: [] };

ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); return; }
  const { method, params } = msg;
  if (method === 'Runtime.consoleAPICalled' && ['error', 'warning', 'assert'].includes(params.type)) {
    findings.console.push({ type: params.type, text: (params.args || []).map(a => a.value ?? a.description ?? '').join(' ') });
  } else if (method === 'Runtime.exceptionThrown') {
    findings.exceptions.push(params.exceptionDetails?.exception?.description || params.exceptionDetails?.text || 'unknown');
  } else if (method === 'Network.loadingFailed') {
    findings.network.push({ kind: 'loadingFailed', url: params.requestId, reason: params.errorText, blocked: params.blockedReason });
  } else if (method === 'Network.responseReceived') {
    const s = params.response.status;
    if (s >= 400) findings.network.push({ kind: 'http', status: s, url: params.response.url, type: params.type });
  } else if (method === 'Log.entryAdded' && ['error', 'warning'].includes(params.entry.level)) {
    findings.console.push({ type: 'log.' + params.entry.level, text: `${params.entry.source}: ${params.entry.text}` });
  } else if (method === 'Page.frameNavigated') {
    findings.navigations.push(params.frame.url);
  } else if (method === 'Page.javascriptDialogOpening') {
    // The app surfaces errors via alert()/confirm() — record the exact text as
    // a functional finding and auto-dismiss, otherwise the dialog blocks the
    // renderer and stalls every later Runtime.evaluate.
    findings.console.push({ type: 'dialog.' + params.type, text: params.message });
    send('Page.handleJavaScriptDialog', { accept: false }).catch(() => {});
  }
};

const send = (method, params = {}) => new Promise((res) => {
  const id = ++seq;
  pending.set(id, res);
  ws.send(JSON.stringify({ id, method, params }));
});

await send('Runtime.enable');
await send('Log.enable');
await send('Network.enable');
await send('Page.enable');

await send('Page.navigate', { url: baseUrl });
await new Promise(r => setTimeout(r, 6000)); // hydration + dashboard Promise.all

const stepResults = [];
for (const step of steps) {
  const before = { c: findings.console.length, e: findings.exceptions.length, n: findings.network.length };
  let result = null;
  try {
    const r = await send('Runtime.evaluate', { expression: step.expr, awaitPromise: true, returnByValue: true });
    result = r.result?.result?.value ?? r.result?.exceptionDetails?.text ?? null;
  } catch (e) { result = 'eval error: ' + e.message; }
  await new Promise(r => setTimeout(r, step.waitMs ?? 1200));
  stepResults.push({
    name: step.name,
    result: typeof result === 'string' ? result.slice(0, 300) : result,
    newFindings: {
      console: findings.console.slice(before.c),
      exceptions: findings.exceptions.slice(before.e),
      network: findings.network.slice(before.n)
    }
  });
}

ws.close();
console.log(JSON.stringify({ stepResults, totals: { console: findings.console, exceptions: findings.exceptions, network: findings.network, navigations: findings.navigations } }, null, 2));
