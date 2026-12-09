// Minimal CDP evaluate helper for the Edge audit work (2026-12-07).
// Usage: CDP_PORT=9223 node scripts/cdp-eval.mjs <targetId> <js-expression-file|->
// The port is configurable because the standing user instance on :9222 is
// often absent — audits self-launch a headless Edge on :9223 (fresh
// user-data-dir) and attach there. Default stays :9222 for the real browser.
// Reads a JS expression from a file or stdin, evaluates it in the page via
// Runtime.evaluate (awaitPromise), prints the JSON result. Read-only by design;
// the caller decides what expression to run.
import { readFileSync } from 'node:fs';

const [targetId, exprFile] = process.argv.slice(2);
if (!targetId || !exprFile) {
  console.error('usage: node scripts/cdp-eval.mjs <targetId> <js-expression-file|->');
  process.exit(2);
}

const cdpPort = process.env.CDP_PORT ?? '9222';
const list = await (await fetch(`http://127.0.0.1:${cdpPort}/json/list`)).json();
const target = list.find(t => t.id === targetId);
if (!target) { console.error('target not found:', targetId); process.exit(1); }

const expr = exprFile === '-' ? readFileSync(0, 'utf8') : readFileSync(exprFile, 'utf8');

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

// DIALOG GUARD: window.confirm/alert in headless Edge BLOCKS the page's JS
// thread forever (no human to click OK) — which hangs Runtime.evaluate and,
// by extension, any audit sweep that clicks buttons (caught live twice).
// Enable the Page domain and auto-DISMISS every dialog; the dialog text is
// printed to stderr so the audit still records what would have been asked.
ws.send(JSON.stringify({ id: 30, method: 'Page.enable' }));
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.method === 'Page.javascriptDialogOpening') {
    console.error('[dialog dismissed]', msg.params.type, JSON.stringify(msg.params.message));
    ws.send(JSON.stringify({
      id: 31,
      method: 'Page.handleJavaScriptDialog',
      params: { accept: false }
    }));
  }
};

ws.send(JSON.stringify({
  id: 1,
  method: 'Runtime.evaluate',
  params: { expression: expr, awaitPromise: true, returnByValue: true }
}));

const result = await new Promise((res) => {
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id === 1) res(msg);
  };
});
ws.close();
console.log(JSON.stringify(result.result ?? result, null, 2));
