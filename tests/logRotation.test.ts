/**
 * Log-rotation tests (Phase 11 pass 2) for DaemonController.rotateLogIfOversized.
 *
 * WHY: daemon.log is append-mode and unbounded. Rotation runs at daemon boot;
 * a bug here could silently delete the only debugging trail we have — hence
 * the edge coverage (missing file, under limit, existing generation, error).
 */
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { DaemonController } from '../scripts/tray';

describe('DaemonController.rotateLogIfOversized', () => {
  let dir: string;
  let logFile: string;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'liquidgov-rot-'));
    logFile = path.join(dir, 'daemon.log');
  });

  afterEach(() => {
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* temp dir best-effort */ }
  });

  it('leaves a small (or missing) log untouched', () => {
    DaemonController.rotateLogIfOversized(logFile, 1024);
    expect(fs.existsSync(logFile)).toBe(false);
    fs.writeFileSync(logFile, 'tiny');
    DaemonController.rotateLogIfOversized(logFile, 1024);
    expect(fs.readFileSync(logFile, 'utf8')).toBe('tiny');
    expect(fs.existsSync(`${logFile}.1`)).toBe(false);
  });

  it('rotates an oversized log to .1 and starts a fresh file slot', () => {
    fs.writeFileSync(logFile, 'x'.repeat(2048));
    DaemonController.rotateLogIfOversized(logFile, 1024);
    expect(fs.existsSync(logFile)).toBe(false); // caller (startDaemon) reopens append
    expect(fs.readFileSync(`${logFile}.1`, 'utf8')).toHaveLength(2048);
  });

  it('replaces a stale .1 generation instead of failing', () => {
    fs.writeFileSync(logFile, 'new-old');
    fs.writeFileSync(`${logFile}.1`, 'ancient');
    DaemonController.rotateLogIfOversized(logFile, 4);
    expect(fs.readFileSync(`${logFile}.1`, 'utf8')).toBe('new-old');
  });

  it('never throws when rotation fails (start must not be blocked)', () => {
    fs.writeFileSync(logFile, 'content');
    // A directory at the rotated path makes rename fail on all platforms.
    fs.mkdirSync(`${logFile}.1`);
    expect(() => DaemonController.rotateLogIfOversized(logFile, 4)).not.toThrow();
  });
});
