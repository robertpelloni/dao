// Minimal CDP evaluate helper for the Edge :9222 audit work (2026-12-07).
// Usage: node scripts/cdp-eval.mjs <targetId> <js-expression-file|->
// Reads a JS expression from a file or stdin, evaluates it in the page via
// Runtime.evaluate (awaitPromise), prints the JSON result. Read-only by design;
// the caller decides what expression to run.
import { readFileSync } from 'node:fs';

const [targetId, exprFile] = process.argv.slice(2);
if (!targetId || !exprFile) {
  console.error('usage: node scripts/cdp-eval.mjs <targetId> <exprFile|->');
  process.exit(2);
}

const list = await (await fetch('http://127.0.0.1:9222/json/list')).json();
const target = list.find(t => t.id === targetId);
if (!target) { console.error('target not found:', targetId); process.exit(1); }

const expr = exprFile === '-' ? readFileSync(0, 'utf8') : readFileSync(exprFile, 'utf8');

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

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
