/**
 * LiquidGov Cross-Platform System Tray and Daemon Controller
 * Provides operational hooks for starting, stopping, checking status,
 * viewing live logs, and shutting down background service instances.
 */

import { spawn, execSync, execFileSync } from 'child_process';
import * as os from 'os';
import * as fs from 'fs';
import * as path from 'path';
import * as readline from 'readline';

const PID_FILE = path.resolve(__dirname, '../.daemon.pid');
const LOG_FILE = path.resolve(__dirname, '../daemon.log');

export class DaemonController {
  // Windows reports a dead daemon as alive: process.kill(pid, 0) succeeds for any
  // PID that still exists, and on shared workstations node.exe PIDs churn fast
  // (recycling is routine), so a detached child that exited after a bind failure
  // still looked RUNNING (observed 2026-12-08: [FATAL] port-in-use daemon stayed
  // "RUNNING" in status). Verify the PID actually belongs to this daemon by
  // inspecting its command line before trusting the probe.
  static isDaemonProcess(pid: number): boolean | 'unknown' {
    const probes = process.platform === 'win32'
      ? [
          // PowerShell CIM first: WMIC is removed from current Windows 11
          // builds, so the original wmic probe threw on this machine and the
          // catch path wrongly reported a live daemon as stale (observed
          // 2026-12-08: health OK on :3137 while status said STOPPED). Keep wmic
          // as fallback for older Windows where CIM cmdlets may be restricted.
          `powershell -NoProfile -Command "(Get-CimInstance Win32_Process -Filter 'ProcessId=${pid}').CommandLine"`,
          `wmic process where processid=${pid} get commandline /format:list`
        ]
      : [`ps -p ${pid} -o args=`];
    for (const probe of probes) {
      try {
        const out = execSync(probe, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
          .toLowerCase()
          .replace(/\\/g, '/')
          .trim();
        if (!out) return false; // kill(0) passed but no command line: exited/recycled
        return out.includes('api/server');
      } catch {
        continue; // probe tool missing or unusable — try the next one
      }
    }
    // No probe tooling available at all: fall back to trusting process.kill so
    // an exotic environment can't make a live daemon look dead.
    return 'unknown';
  }

  static getStatus(): { running: boolean; pid?: number } {
    if (!fs.existsSync(PID_FILE)) {
      return { running: false };
    }
    const pidStr = fs.readFileSync(PID_FILE, 'utf-8').trim();
    const pid = parseInt(pidStr, 10);
    if (isNaN(pid)) {
      return { running: false };
    }

    try {
      // Process probe across platforms
      process.kill(pid, 0);
      const identity = this.isDaemonProcess(pid);
      if (identity === false) {
        // PID exists but is not our daemon (recycled PID or exited child).
        fs.unlinkSync(PID_FILE);
        return { running: false };
      }
      return { running: true, pid };
    } catch {
      // Stale pid file
      fs.unlinkSync(PID_FILE);
      return { running: false };
    }
  }

  /**
   * Reclaim OUR OWN orphaned daemon from the port before starting a new one.
   *
   * WHY: the orphan scenario hit THREE times on 2026-12-08 — the pidfile was
   * git-tracked, so `git checkout -- .daemon.pid` kept restoring a STALE pid;
   * stopDaemon then targeted a dead PID ("not currently active") while the
   * real daemon held the port and start died with [FATAL] EADDRINUSE.
   * (The pidfile is now untracked — this reclaim is the belt-and-braces for
   * any future desync like a crashed stop or a reboot mid-flight.)
   *
   * SAFETY: only kills a process whose command line is OUR server entry
   * (dist/api/server.js or src/api/server.ts). A foreign owner of the port
   * (e.g. the other project on :3000) is reported and left untouched.
   */
  private static reclaimPortIfOurs(): void {
    const port = process.env.PORT || '3000';
    try {
      // PowerShell: resolve the port's owner PID, then inspect its command
      // line (the WMIC-free identity probe documented in the runbook).
      const script = `$c = Get-NetTCPConnection -LocalPort ${port} -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1; if ($c) { $p = Get-CimInstance Win32_Process -Filter "ProcessId=$($c.OwningProcess)"; Write-Output ($c.OwningProcess.ToString() + '|' + $p.CommandLine) }`;
      const out = execSync(`powershell -NoProfile -Command "${script.replace(/"/g, '\"')}"`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
      if (!out) return; // port free — nothing to reclaim
      const [pid, cmdline = ''] = out.split('|');
      const isOurs = /dist[\\/]api[\\/]server\.js|src[\\/]api[\\/]server\.ts/.test(cmdline);
      if (!isOurs) {
        console.warn(`[DaemonController] Port ${port} is held by PID ${pid} which is NOT the LiquidGov daemon — leaving it untouched.`);
        console.warn(`[DaemonController] Owner command line: ${cmdline.slice(0, 120)}`);
        return;
      }
      console.log(`[DaemonController] Reclaiming port ${port} from orphaned daemon PID ${pid}...`);
      process.kill(Number(pid), 'SIGTERM');
      // Give the OS a beat to release the socket (synchronous — same CLI-exit
      // constraint as the bind check below).
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1500);
      console.log('[DaemonController] Port reclaimed.');
    } catch {
      // Reclaim is best-effort: if the probe fails we still try to start and
      // the bind check below reports the truth.
    }
  }

  static startDaemon() {
    const status = this.getStatus();
    if (status.running) {
      console.log(`[DaemonController] Daemon is already running with PID ${status.pid}`);
      return;
    }

    // Self-heal the orphan case before spawning (see reclaimPortIfOurs).
    this.reclaimPortIfOurs();

    // Bound log growth (Phase 11 pass 2): daemon.log is opened in append mode
    // and has grown without limit since v1.1.101 — it was over 300KB of mixed
    // boot/shutdown history with no operator in sight. Rotate at boot (keep
    // one generation) so the file stays grep-able and the disk stays honest.
    DaemonController.rotateLogIfOversized(LOG_FILE, 5 * 1024 * 1024);

    console.log('[DaemonController] Launching LiquidGov backend daemon...');
    const outStream = fs.openSync(LOG_FILE, 'a');
    // logStart is captured BEFORE the spawn — the child can write its first
    // line before the parent reaches any post-spawn bookkeeping (caught live:
    // the compiled daemon logged 'listening at' within ~180ms while the parent
    // was still writing the pidfile, so the bind-check window STARTED after
    // the listening line and the poll saw only the later oracle/zkp lines →
    // "no verdict after 20s" on a perfectly healthy daemon). Capturing the
    // offset here is race-proof: every child byte lands at >= logStart.
    const logStart = fs.statSync(LOG_FILE).size;
    // Why the API server, not src/cli/simulate.ts (the original target): simulate
    // is a one-shot simulation that exits; the daemon users actually want in the
    // tray is the long-lived API server the dashboard talks to (src/api/server.ts
    // listens when run as main). Prefer the compiled output when present.
    const root = path.resolve(__dirname, '..');
    const compiled = path.join(root, 'dist', 'api', 'server.js');
    const useCompiled = fs.existsSync(compiled);
    const child = useCompiled
      ? spawn(process.execPath, [compiled], { detached: true, stdio: ['ignore', outStream, outStream], cwd: root, windowsHide: true })
      : spawn('npx', ['ts-node', 'src/api/server.ts'], { detached: true, stdio: ['ignore', outStream, outStream], cwd: root, windowsHide: true, shell: true });

    if (child.pid) {
      // BelowNormal priority: a background daemon must never starve the desktop.
      try {
        (os as any).setPriority(child.pid, (os as any).constants.priority.PRIORITY_BELOW_NORMAL);
      } catch { /* priority is best-effort; the daemon still runs without it */ }
      fs.writeFileSync(PID_FILE, child.pid.toString());
      child.unref();
      console.log(`[DaemonController] Started daemon process with PID ${child.pid}`);
      console.log(`[DaemonController] Log file: ${LOG_FILE}`);

      // Verify the BIND, not just the spawn (added 2026-12-08 after two
      // stale-daemon incidents): the spawn succeeding proves nothing — if the
      // port is held by an orphan, the server prints [FATAL] EADDRINUSE and
      // exits while this method used to still say "Started successfully".
      // NOTE: this must be a SYNCHRONOUS wait — the tray CLI exits right after
      // startDaemon() returns, so a setTimeout-based check silently never runs
      // (caught live). Atomics.wait keeps the process alive without deps.
      // Second lesson (same day): a single 4.5s wait is NOT enough — the
      // server's import graph (ZKP stack) boots slower than that under load,
      // so the FATAL landed after the check. Poll up to ~20s and stop at the
      // first verdict instead.
      // Third lesson (same day, later): even 20s has NO margin — a loaded
      // machine reached 'listening at' at ~t+17s and the last read just missed
      // it (caught live: healthy daemon, "no verdict"). 45s costs nothing on
      // the happy path (verdict ends the loop early) and survives slow boots.
      let verdict = '';
      for (let i = 0; i < 45 && !verdict; i++) {
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1000);
        try {
          const fd = fs.openSync(LOG_FILE, 'r');
          const buf = Buffer.alloc(Math.max(0, fs.fstatSync(fd).size - logStart));
          if (buf.length > 0) fs.readSync(fd, buf, 0, buf.length, logStart);
          fs.closeSync(fd);
          const fresh = buf.toString('utf-8');
          const fatal = fresh.match(/\[FATAL\][^\n]*/);
          if (fatal) verdict = `FAILED: ${fatal[0]}`;
          else if (fresh.includes('listening at')) verdict = 'OK: Server bound and listening.';
        } catch { /* log inspection is best-effort; keep polling */ }
      }
      if (verdict.startsWith('FAILED')) {
        console.error(`[DaemonController] ✗ START ${verdict}`);
        if (fs.existsSync(PID_FILE)) fs.unlinkSync(PID_FILE);
      } else if (verdict.startsWith('OK')) {
        console.log(`[DaemonController] ✓ ${verdict}`);
      } else {
        console.log(`[DaemonController] (no verdict after 45s — ${fs.existsSync(LOG_FILE) ? 'log quiet; ' : 'no log; '}check daemon.log if health probes fail)`);
      }
    }
  }

  /**
   * Rotate a log file when it exceeds maxBytes: current content moves to
   * `<file>.1` (one generation — the log is a debugging aid, not an archive;
   * real retention belongs to logrotate/journald in a managed deployment).
   * Exported for tests; safe to call when the file doesn't exist yet.
   */
  static rotateLogIfOversized(filePath: string, maxBytes: number): void {
    try {
      if (!fs.existsSync(filePath) || fs.statSync(filePath).size < maxBytes) return;
      const rotated = `${filePath}.1`;
      if (fs.existsSync(rotated)) fs.unlinkSync(rotated);
      fs.renameSync(filePath, rotated);
      console.log(`[DaemonController] Rotated ${path.basename(filePath)} → ${path.basename(rotated)} (exceeded ${Math.round(maxBytes / 1024)}KB).`);
    } catch {
      // Rotation is best-effort: a locked/unrenamable log must never block a
      // daemon start (Windows can hold the file handle if a watcher is open).
    }
  }

  static stopDaemon() {
    const status = this.getStatus();
    if (!status.running || !status.pid) {
      console.log('[DaemonController] Daemon is not currently active.');
      if (fs.existsSync(PID_FILE)) fs.unlinkSync(PID_FILE);
      return;
    }

    console.log(`[DaemonController] Terminating daemon process PID ${status.pid}...`);
    // GRACEFUL FIRST (Phase 11): on Windows, process.kill(SIGTERM) is an
    // unconditional TerminateProcess — the daemon's SIGTERM handler never
    // fires and in-flight requests die mid-frame. Ask the daemon to drain via
    // its loopback-only /admin/shutdown route, then fall back to the hard
    // kill if it doesn't exit on its own.
    let graceful = false;
    try {
      const port = process.env.PORT || '3000';
      // Synchronous (the CLI must not exit before the stop completes — the
      // repo's known setTimeout trap). TWO plain calls, NO SHELL PARSING:
      // execSync runs via cmd.exe on Windows where `$(...)` is not expanded
      // and `\"` does not escape quotes (two live-debug rounds proved both —
      // first the literal '$(curl …)' bearer, then invalid JSON from cmd's
      // naive quote handling). execFileSync passes exact argv to curl.exe.
      let token = '';
      try {
        // Login as the seeded demo ADMIN user (alice): /auth/login 404s for
        // unknown users ("User not found" — caught live: the first draft used
        // a synthetic 'tray-admin' id and the drain silently fell back to the
        // hard kill). The shutdown route only checks valid-token + loopback,
        // so any real user works; alice is the documented PoC admin.
        const login = execFileSync('curl', [
          '-s', '-m', '2', '-X', 'POST', `http://127.0.0.1:${port}/auth/login`,
          '-H', 'Content-Type: application/json',
          '-d', '{"userId":"alice"}'
        ], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 4000 }).trim();
        token = JSON.parse(login).token ?? '';
      } catch { /* login unavailable — hard kill below */ }

      if (token) {
        const resp = execFileSync('curl', [
          '-s', '-m', '3', '-X', 'POST', `http://127.0.0.1:${port}/admin/shutdown`,
          '-H', `Authorization: Bearer ${token}`
        ], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 6000 }).trim();
        graceful = resp.includes('draining');
      }
      if (graceful) {
        // Drain in progress — give the close() callback time to run.
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 3000);
        console.log('[DaemonController] Graceful drain requested (admin-shutdown).');
      }
    } catch {
      // Graceful path unavailable (older daemon, endpoint down) — hard kill below.
    }

    try {
      process.kill(status.pid, 'SIGTERM');
      console.log(graceful
        ? '[DaemonController] Drained and terminated.'
        : '[DaemonController] Terminated (hard kill — no graceful endpoint response).');
    } catch (e: any) {
      if (graceful && e.code === 'ESRCH') {
        // Already exited via the drain — that is the SUCCESS case.
        console.log('[DaemonController] Drained and exited cleanly.');
      } else {
        console.error(`[DaemonController] Error terminating process: ${e.message}`);
      }
    } finally {
      if (fs.existsSync(PID_FILE)) {
        fs.unlinkSync(PID_FILE);
      }
    }
  }

  static restartDaemon() {
    console.log('[DaemonController] Restarting daemon...');
    this.stopDaemon();
    // SYNCHRONOUS delay — the old `setTimeout(() => this.startDaemon(), 1000)`
    // silently never ran: the tray CLI exits before the timer fires (the exact
    // trap documented in startDaemon's bind check). So `restart` used to only
    // STOP. Atomics.wait keeps the process alive without dependencies.
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1500);
    this.startDaemon();
  }

  static showLogs(lines: number = 20) {
    if (!fs.existsSync(LOG_FILE)) {
      console.log('[DaemonController] No log file exists yet.');
      return;
    }
    const content = fs.readFileSync(LOG_FILE, 'utf-8');
    const allLines = content.split('\n');
    const slice = allLines.slice(-lines);
    console.log(`--- LAST ${lines} LINES OF DAEMON LOG ---`);
    console.log(slice.join('\n'));
    console.log('-----------------------------------------');
  }

  static interactiveMenu() {
    console.log('\n=== LiquidGov System Tray Controller ===');
    const status = this.getStatus();
    console.log(`Status: ${status.running ? `RUNNING (PID ${status.pid})` : 'STOPPED'}`);
    console.log('1. Start Daemon');
    console.log('2. Stop Daemon');
    console.log('3. Restart Daemon');
    console.log('4. Show Status');
    console.log('5. View Recent Logs');
    console.log('6. Quit Servers & Exit');

    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    rl.question('\nSelect an option (1-6): ', (answer) => {
      rl.close();
      switch (answer.trim()) {
        case '1':
          DaemonController.startDaemon();
          break;
        case '2':
          DaemonController.stopDaemon();
          break;
        case '3':
          DaemonController.restartDaemon();
          break;
        case '4':
          const current = DaemonController.getStatus();
          console.log(`Daemon status: ${current.running ? `ACTIVE (PID ${current.pid})` : 'INACTIVE'}`);
          break;
        case '5':
          DaemonController.showLogs(30);
          break;
        case '6':
          // Quit means quit: stop the servers we started, then exit (the old
          // menu only exited the controller and silently left the daemon running).
          DaemonController.stopDaemon();
          console.log('Exiting controller.');
          process.exit(0);
        default:
          console.log('Invalid option.');
      }
    });
  }
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command || command === 'menu') {
    DaemonController.interactiveMenu();
  } else if (command === 'start') {
    DaemonController.startDaemon();
  } else if (command === 'stop' || command === 'quit') {
    DaemonController.stopDaemon();
  } else if (command === 'restart') {
    DaemonController.restartDaemon();
  } else if (command === 'status') {
    const s = DaemonController.getStatus();
    console.log(`Status: ${s.running ? `RUNNING (PID ${s.pid})` : 'STOPPED'}`);
  } else if (command === 'logs') {
    const lines = args[1] ? parseInt(args[1], 10) : 25;
    DaemonController.showLogs(lines);
  } else {
    console.log(`Unknown command: ${command}`);
    console.log('Usage: npx ts-node scripts/tray.ts [start|stop|quit|restart|status|logs|menu]');
  }
}
